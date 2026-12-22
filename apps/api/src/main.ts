import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { config } from "./config.js";
import { ErrorFilter } from "./common/http.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "20mb" });
  app.useBodyParser("urlencoded", { extended: true, limit: "1mb" });
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalFilters(new ErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: { target: false },
    }),
  );

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("داروخانه خودرو — API")
      .setDescription("API فروشگاه و پنل مدیریت داروخانه خودرو")
      .setVersion("0.1.0")
      .addCookieAuth("dk_staff")
      .build(),
  );
  SwaggerModule.setup("docs", app, document);

  await app.listen(config.port, "0.0.0.0");
  console.log(`API روی http://0.0.0.0:${config.port} آماده است`);
}

void bootstrap();
