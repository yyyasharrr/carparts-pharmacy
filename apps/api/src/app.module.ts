import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AdminController } from "./admin/admin.controller.js";
import { AdminService } from "./admin/admin.service.js";
import { AuthController } from "./auth/auth.controller.js";
import { AuthGuard } from "./auth/auth.guard.js";
import { AuthService } from "./auth/auth.service.js";
import { CartController } from "./cart/cart.controller.js";
import { CartService } from "./cart/cart.service.js";
import { CatalogController } from "./catalog/catalog.controller.js";
import { CatalogService } from "./catalog/catalog.service.js";
import { ErrorFilter, SameOriginGuard } from "./common/http.js";
import { ContentService } from "./content/content.service.js";
import { MediaController } from "./media/media.controller.js";
import { MediaService } from "./media/media.service.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { StorefrontController } from "./storefront/storefront.controller.js";
import { WholesaleController } from "./wholesale/wholesale.controller.js";

@Module({
  imports: [PrismaModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 180 }])],
  controllers: [
    CatalogController,
    StorefrontController,
    CartController,
    WholesaleController,
    MediaController,
    AuthController,
    AdminController,
  ],
  providers: [
    CatalogService,
    CartService,
    ContentService,
    MediaService,
    AuthService,
    AuthGuard,
    AdminService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: SameOriginGuard },
    { provide: APP_FILTER, useClass: ErrorFilter },
  ],
})
export class AppModule {}
