import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { UsersService } from './../src/users/users.service';
import * as bcrypt from 'bcryptjs';

describe('Authentication Flow (e2e)', () => {
  let app: INestApplication<App>;

  const testPassword = 'Password123!';
  let hashedPassword = '';

  beforeAll(async () => {
    hashedPassword = await bcrypt.hash(testPassword, 10);
  });

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(UsersService)
      .useValue({
        trouverParEmail: jest.fn().mockImplementation((email: string) => {
          if (email === 'test@example.com') {
            return Promise.resolve({
              compte_id: 1,
              personne_id: 1,
              email: 'test@example.com',
              mot_de_passe_hash: hashedPassword,
              role: 'ADMIN',
              personne: {
                nom: 'Doe',
                prenom: 'John',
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

    // Enable ValidationPipe in tests to ensure DTO validation works
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    // Gracefully close the app and any database connections
    await app.close();
  });

  let jwtToken: string;

  describe('/auth/login (POST)', () => {
    it('should return 401 for invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(401);
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'notanemail', password: testPassword })
        .expect(400);
    });

    it('should return JWT token on successful login', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@example.com', password: testPassword })
        .expect(200);

      expect(response.body).toHaveProperty('access_token');
      expect(response.body).toHaveProperty('user');
      jwtToken = response.body.access_token;
    });
  });

  describe('/auth/profile (GET)', () => {
    it('should return 401 if no token is provided', () => {
      return request(app.getHttpServer()).get('/auth/profile').expect(401);
    });

    it('should return 200 and user data if valid token is provided', () => {
      return request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.email).toEqual('test@example.com');
          expect(res.body.nom).toEqual('Doe');
        });
    });
  });
});
