import { jest } from "@jest/globals";
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import request from "supertest";
import type { App } from "supertest/types";
import { AuthModule } from "../src/auth/auth.module";
import { MailModule } from "../src/infra/mail/mail.module";
import { MailService } from "../src/infra/mail/mail.service";
import { PrismaModule } from "../src/prisma/prisma.module";
import { PrismaService } from "../src/prisma/prisma.service";
import { UsersService } from "../src/users/users.service";
import * as bcrypt from "bcryptjs";

describe("Authentication Flow (e2e)", () => {
  let app: INestApplication<App>;

  const testPassword = "Password123!";
  let hashedPassword = "";

  beforeAll(async () => {
    hashedPassword = await bcrypt.hash(testPassword, 10);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), PrismaModule, MailModule, AuthModule],
    })
      .overrideProvider(ConfigService)
      .useValue({ get: (key: string) => key === "JWT_SECRET" ? "test-jwt-secret" : undefined })
      .overrideProvider(PrismaService)
      .useValue({ compteUtilisateur: { update: jest.fn() } })
      .overrideProvider(MailService)
      .useValue({})
      .overrideProvider(UsersService)
      .useValue({
        trouverParEmail: jest.fn().mockImplementation((email: string) => {
          if (email === "test@example.com") {
            return Promise.resolve({
              id_compte: 1,
              personne_id: 1,
              email_connexion: "test@example.com",
              mot_de_passe_hash: hashedPassword,
              role_principal: "SUPER_ADMIN",
              status: "ACTIF",
              personne: {
                nom: "Doe",
                prenom: "John",
                // We simulate that this person is a SuperAdmin
                super_admin: { id_superadmin: 1 },
              },
            });
          }
          return Promise.resolve(null);
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api");

    // Enable ValidationPipe in tests to ensure DTO validation works
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe("/api/auth/login (POST)", () => {
    it("should return 401 for invalid credentials", () => {
      return request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "test@example.com", password: "wrongpassword" })
        .expect(401);
    });

    it("should return 400 for invalid email format", () => {
      return request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "notanemail", password: testPassword })
        .expect(400);
    });

    it("should return JWT token on successful login", async () => {
      const response = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "test@example.com", password: testPassword })
        .expect(200);

      expect(response.body).toHaveProperty("access_token");
      expect(response.body).toHaveProperty("user");
    });
  });

  describe("/api/auth/profile (GET)", () => {
    it("should return 401 if no token is provided", () => {
      return request(app.getHttpServer()).get("/api/auth/profile").expect(401);
    });

    it("should return 200 and user data if valid token is provided", async () => {
      const login = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "test@example.com", password: testPassword })
        .expect(200);
      return request(app.getHttpServer())
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${login.body.access_token}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.email).toEqual("test@example.com");
          expect(res.body.nom).toEqual("Doe");
        });
    });
  });
});
