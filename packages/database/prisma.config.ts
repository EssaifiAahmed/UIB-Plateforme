import { config } from "dotenv";
import * as path from "path";
import { defineConfig, env } from "prisma/config";

config({ path: path.join(__dirname, "../../apps/api/.env.development") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
