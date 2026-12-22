import { BrandDto, CategoryDto, VehicleDto } from "../catalog/catalog.dto.js";
import {
  AnnouncementDto,
  BannerDto,
  FaqDto,
  HeroSlideDto,
  HomeSectionDto,
  SiteTextsDto,
  SiteThemeDto,
} from "../content/content.dto.js";

/** هرچه صفحه‌ی اصلی جز قطعه‌ها لازم دارد؛ فقط موردهای روشن و بنرهای داخل بازه‌ی زمانی */
export class HomeDto {
  texts: SiteTextsDto;
  theme: SiteThemeDto;
  /** بخش‌های روشن، به ترتیبی که در پنل چیده شده */
  sections: HomeSectionDto[];
  heroSlides: HeroSlideDto[];
  announcements: AnnouncementDto[];
  banners: BannerDto[];
  faqs: FaqDto[];
  categories: CategoryDto[];
  brands: BrandDto[];
  vehicles: VehicleDto[];
  /** ریال؛ صفر یعنی ارسال رایگان نداریم */
  freeShippingThreshold: number;
}
