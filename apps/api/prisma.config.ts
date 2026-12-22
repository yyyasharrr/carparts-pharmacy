import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile(new URL(".env", import.meta.url).pathname);
} catch {
  /* روی سرور، متغیرها از محیط خوانده می‌شوند */
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed/seed.ts" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
