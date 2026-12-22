import "reflect-metadata";
import { writeFile } from "node:fs/promises";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false });
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("داروخانه خودرو — API")
      .setDescription("API فروشگاه و پنل مدیریت داروخانه خودرو")
      .setVersion("0.1.0")
      .addCookieAuth("dk_staff")
      .build(),
  );
  await writeFile(new URL("../openapi.json", import.meta.url), JSON.stringify(document, null, 2));
  await app.close();
  console.log("openapi.json ساخته شد");
}

void main();
