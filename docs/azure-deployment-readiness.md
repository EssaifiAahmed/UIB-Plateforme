# Azure Deployment Readiness

This repository is prepared so the production GitHub mirror can deploy the core ERP scope:

- `apps/api`: NestJS backend and Prisma access to PostgreSQL.
- `apps/UIB`: public UIB pre-inscription portal.
- `apps/app-interne`: internal dashboard used by the pedagogical director to process candidates.
- `apps/api/prisma`: database schema and SQL migrations.

## Recommended Azure Resources

- Azure Database for PostgreSQL Flexible Server.
- Azure App Service for `apps/api`.
- Azure Static Web Apps for `apps/UIB`.
- Azure Static Web Apps for `apps/app-interne`.
- Azure Cache for Redis if queues/cache are enabled in production.

## API App Service

Use Node.js 22 LTS.

Build command:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @erp-uib/api build
```

Startup command:

```bash
cd apps/api && node dist/main
```

Health check path:

```text
/api/health
```

Required application settings:

```text
NODE_ENV=production
PORT=8080
DATABASE_URL=postgresql://<app-user>:<password>@<server>.postgres.database.azure.com:5432/<db>?sslmode=require
JWT_SECRET=<strong-secret>
JWT_EXPIRATION=24h
FRONTEND_URL=https://<uib-static-app>,https://<app-interne-static-app>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=contacter.uib@gmail.com
SMTP_PASS=<gmail-app-password>
SMTP_FROM=UIB <contacter.uib@gmail.com>
REDIS_HOST=<redis-name>.redis.cache.windows.net
REDIS_PORT=6380
REDIS_PASSWORD=<redis-access-key>
REDIS_TLS=true
```

## Database

Run migrations with a database owner/admin identity, not the restricted app user:

```bash
cd apps/api
pnpm exec prisma migrate deploy --schema=prisma/schema.prisma
```

If Prisma migrations are not used by the pipeline yet, apply SQL files in `apps/api/prisma/migrations/*/migration.sql` in order.

After schema deployment, configure the runtime `DATABASE_URL` with a restricted application user that can read/write application tables but cannot alter schemas.

## UIB Static Web App

App location:

```text
apps/UIB
```

Build command:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @erp-uib/uib build
```

Output location:

```text
apps/UIB/dist
```

Required build variables:

```text
VITE_ERP_API_URL=https://<api-app-service>/api
VITE_PAYLOAD_URL=https://<payload-cms-url>
```

`apps/UIB/staticwebapp.config.json` provides the SPA fallback for routes such as `/inscription` and `/suivi-candidature`.

## App Interne Static Web App

App location:

```text
apps/app-interne
```

Build command:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @erp-uib/app-interne build
```

Output location:

```text
apps/app-interne/dist
```

Required build variables:

```text
VITE_ERP_API_URL=https://<api-app-service>/api
VITE_ERP_API_ORIGIN=https://<api-app-service>
```

`apps/app-interne/staticwebapp.config.json` provides the SPA fallback for internal dashboard routes.

## Security Checklist

- Do not commit `.env.development`, `.env`, production connection strings, SMTP passwords, or JWT secrets.
- Keep API CORS restricted to the final Static Web App domains through `FRONTEND_URL`.
- Enable HTTPS-only on App Service and Static Web Apps.
- Use PostgreSQL SSL mode in `DATABASE_URL`.
- Use a strong `JWT_SECRET`.
- Keep `/api/health` enabled for Azure health checks.
