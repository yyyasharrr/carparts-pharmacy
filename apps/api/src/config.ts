import { fileURLToPath } from "node:url";

try {
  process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch {
  /* روی سرور، متغیرها از محیط خوانده می‌شوند */
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`متغیر محیطی ${name} تنظیم نشده است (نمونه: apps/api/.env.example)`);
  return value;
}

export const config = {
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  port: Number(process.env.PORT ?? 4000),
  storefrontUrl: process.env.STOREFRONT_URL ?? "",
  revalidateSecret: process.env.REVALIDATE_SECRET ?? "",
  production: process.env.NODE_ENV === "production",
  /** وقتی سایت داخل iframe یک دامنه دیگر باز می‌شود (پیش‌نمایش)، کوکی باید SameSite=None و Partitioned باشد. */
  embeddedCookies: process.env.EMBEDDED_COOKIES === "1",
};
