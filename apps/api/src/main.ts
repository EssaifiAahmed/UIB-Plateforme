import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { join } from "path";

import { PrismaService } from "./prisma/prisma.service";
import { AuditInterceptor } from "./common/interceptors/audit.interceptor";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // Enable CORS with configured allowed origin
  const frontendUrl = configService.get<string>("FRONTEND_URL") || "http://localhost:5173";
  const origins = frontendUrl.split(",").map((o) => o.trim());

  app.enableCors({
    origin: origins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
    credentials: true,
  });

  // Set global prefix
  app.setGlobalPrefix("api");
  app.useStaticAssets(join(process.cwd(), "uploads"), { prefix: "/uploads/" });
  // Enable global validation pipe for DTO validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strips away non-whitelisted properties
      transform: true, // Automatically transform payloads to DTO instances
    }),
  );

  // Enable global audit log interceptor
  const prismaService = app.get(PrismaService);
  app.useGlobalInterceptors(new AuditInterceptor(prismaService));

  // Configure Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle("ERP Suptech Santé API")
    .setDescription("The core API documentation for the University ERP system")
    .setVersion("1.0")
    .addBearerAuth() // Allows adding a JWT token in the Swagger UI
    .build();

  const document = SwaggerModule.createDocument(app, config);
  // Serve Swagger at the root landing page
  SwaggerModule.setup("", app, document);

  const port = configService.get<number>("PORT") || 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/api`);
}
bootstrap().catch(console.error);
