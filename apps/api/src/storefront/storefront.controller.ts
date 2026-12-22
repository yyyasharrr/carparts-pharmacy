import { Controller, Get } from "@nestjs/common";
import { CatalogService } from "../catalog/catalog.service.js";
import { rial } from "../common/money.js";
import { toJalali } from "../common/persian.js";
import { ContentService } from "../content/content.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { HomeDto } from "./storefront.dto.js";

@Controller("v1/storefront")
export class StorefrontController {
  constructor(
    private readonly content: ContentService,
    private readonly catalog: CatalogService,
    private readonly prisma: PrismaService,
  ) {}

  /** محتوای منتشرشده‌ی صفحه‌ی اصلی همراه با دسته‌ها، برندها و خودروها */
  @Get("home")
  async home(): Promise<HomeDto> {
    const [content, categories, brands, vehicles, settings] = await Promise.all([
      this.content.live(),
      this.catalog.listCategories(),
      this.catalog.listBrands(),
      this.catalog.listVehicles(),
      this.prisma.storeSettings.findUniqueOrThrow({ where: { id: 1 } }),
    ]);
    const today = toJalali(new Date());
    return {
      texts: content.texts,
      theme: content.theme,
      sections: content.sections.filter((s) => s.isEnabled),
      heroSlides: content.heroSlides.filter((s) => s.isActive),
      announcements: content.announcements.filter((a) => a.isActive),
      banners: content.banners.filter((b) => b.isActive && b.from <= today && today <= b.to),
      faqs: content.faqs.filter((f) => f.isActive),
      categories,
      brands,
      vehicles,
      freeShippingThreshold: rial(settings.freeShippingThreshold),
    };
  }
}
