import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsHexColor,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";

/** مسیر داخلی، لنگر، https، تلفن یا ایمیل؛ بقیه (مثل javascript:) رد می‌شوند */
const SAFE_HREF = /^(\/(?!\/)|#|https:\/\/|tel:|mailto:)\S*$/;
const JALALI_DATE = /^1[34]\d\d\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/;
const LINK_MESSAGE = "پیوند باید با / یا # یا https:// شروع شود";

export const HERO_VISUALS = ["CAR_SCAN", "CARTON_SCAN", "IMAGE", "VIDEO"] as const;
export const BANNER_PLACEMENTS = ["BELOW_HERO", "BETWEEN_PRODUCTS", "BESIDE_CATEGORIES", "ABOVE_FOOTER", "CATEGORY_PAGE"] as const;
export const HOME_SECTIONS = [
  "hero", "announcement", "categories", "garage", "bestsellers", "banner1", "wholesaleCta", "brands", "faq",
] as const;

export class HeroSlideDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  title: string;

  @IsString() @MaxLength(300)
  description: string;

  @IsString() @MaxLength(60)
  buttonText: string;

  @Matches(SAFE_HREF, { message: LINK_MESSAGE }) @MaxLength(300)
  buttonHref: string;

  /** اسکن آماده‌ی خودرو یا کارتن، یا تصویر/ویدیوی دلخواه در mediaUrl */
  @IsIn(HERO_VISUALS)
  visual: (typeof HERO_VISUALS)[number];

  @IsString()
  mediaUrl: string;

  @IsString() @MaxLength(200)
  imageAlt: string;

  @IsBoolean()
  isActive: boolean;
}

export class BannerDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(160)
  title: string;

  @IsIn(BANNER_PLACEMENTS)
  placement: (typeof BANNER_PLACEMENTS)[number];

  @IsString() @MaxLength(60)
  buttonText: string;

  @Matches(SAFE_HREF, { message: LINK_MESSAGE }) @MaxLength(300)
  href: string;

  /** تاریخ شمسی با ارقام لاتین، مثل 1405/03/01 */
  @Matches(JALALI_DATE, { message: "تاریخ شروع بنر باید مثل 1405/03/01 باشد" })
  from: string;

  @Matches(JALALI_DATE, { message: "تاریخ پایان بنر باید مثل 1405/03/31 باشد" })
  to: string;

  @IsBoolean()
  isActive: boolean;

  @IsInt() @Min(0) @Max(360)
  hue: number;
}

export class AnnouncementDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  text: string;

  @Matches(SAFE_HREF, { message: LINK_MESSAGE }) @MaxLength(300)
  href: string;

  @IsBoolean()
  isActive: boolean;
}

export class HomeSectionDto {
  @IsIn(HOME_SECTIONS)
  key: (typeof HOME_SECTIONS)[number];

  @IsString() @MaxLength(80)
  label: string;

  @IsBoolean()
  isEnabled: boolean;
}

export class FaqDto {
  @IsString() @IsNotEmpty() @MaxLength(60)
  id: string;

  @IsString() @IsNotEmpty() @MaxLength(300)
  question: string;

  @IsString() @IsNotEmpty() @MaxLength(2000)
  answer: string;

  @IsBoolean()
  isActive: boolean;
}

export class SiteTextsDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  storeName: string;

  @IsString() @MaxLength(40)
  phone: string;

  @IsString() @MaxLength(300)
  address: string;

  @IsString() @MaxLength(120)
  email: string;

  @IsString() @MaxLength(1000)
  about: string;

  @IsString() @MaxLength(500)
  footer: string;

  @IsString() @MaxLength(500)
  contactText: string;
}

export class SiteThemeDto {
  @IsHexColor()
  primary: string;

  @IsHexColor()
  accent: string;

  @IsHexColor()
  button: string;

  @IsHexColor()
  background: string;
}

/** محتوای کامل قابل ویرایش سایت؛ هر نسخه‌ی منتشرشده یک کپی از همین است. */
export class SiteContentDto {
  @IsArray() @ArrayMaxSize(12) @ValidateNested({ each: true }) @Type(() => HeroSlideDto)
  heroSlides: HeroSlideDto[];

  @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => BannerDto)
  banners: BannerDto[];

  @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => AnnouncementDto)
  announcements: AnnouncementDto[];

  @IsArray() @ArrayMaxSize(HOME_SECTIONS.length) @ValidateNested({ each: true }) @Type(() => HomeSectionDto)
  sections: HomeSectionDto[];

  @ValidateNested() @Type(() => SiteTextsDto)
  texts: SiteTextsDto;

  @IsArray() @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => FaqDto)
  faqs: FaqDto[];

  @ValidateNested() @Type(() => SiteThemeDto)
  theme: SiteThemeDto;
}
