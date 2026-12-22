// یک PostgreSQL واقعی بدون نیاز به Docker بالا می‌آورد؛ فقط برای توسعه.
// کاربر، رمز، پورت و نام دیتابیس از DATABASE_URL خوانده می‌شود.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = new URL(process.env.DATABASE_URL ?? "");
const database = url.pathname.slice(1);
const databaseDir = fileURLToPath(new URL("../.local/postgres", import.meta.url));
const isNew = !existsSync(`${databaseDir}/PG_VERSION`);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  port: Number(url.port || 5432),
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {},
});

if (isNew) await pg.initialise();
await pg.start();
if (isNew) await pg.createDatabase(database);
console.log(`PostgreSQL آماده است: ${url.hostname}:${url.port}/${database}`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
