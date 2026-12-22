import { Transform, Type } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export const PRODUCT_SORTS = ["bestselling", "newest", "price-asc", "price-desc"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export class ProductQueryDto {
  /** نامک دسته؛ زیر‌دسته‌ها هم شامل می‌شوند */
  @IsOptional() @IsString() @MaxLength(80)
  category?: string;

  @IsOptional() @IsString() @MaxLength(80)
  brand?: string;

  /** نامک خودرو؛ فقط قطعه‌های سازگار */
  @IsOptional() @IsString() @MaxLength(80)
  vehicle?: string;

  /** نام قطعه، برند، خودرو، SKU، شماره فنی، OEM یا بارکد */
  @IsOptional() @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @Transform(({ value }) => value === "true" || value === true) @IsBoolean()
  inStock?: boolean;

  @IsOptional() @IsIn(PRODUCT_SORTS)
  sort?: ProductSort;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500)
  page?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48)
  pageSize?: number;
}

export class SearchQueryDto {
  @IsString() @MaxLength(100)
  q: string;

  /** نامک خودروی کاربر؛ قطعه‌های سازگار بالاتر می‌آیند */
  @IsOptional() @IsString() @MaxLength(80)
  vehicle?: string;
}

export class NamedRefDto {
  slug: string;
  name: string;
}

export class CategoryDto {
  slug: string;
  name: string;
  imageUrl: string;
  /** تعداد قطعه‌های فعال این دسته و زیر‌دسته‌هایش */
  productCount: number;
  children: CategoryDto[];
}

export class BrandDto {
  slug: string;
  name: string;
  productCount: number;
}

export class VehicleDto {
  slug: string;
  make: string;
  model: string;
  trim: string;
  years: string;
  engine: string;
  productCount: number;
}

export class VehicleRefDto {
  slug: string;
  /** سازنده و مدل، مثل «پژو ۲۰۶» */
  title: string;
}

export class SaleUnitDto {
  id: string;
  name: string;
  perUnit: number;
  /** قیمت خرده هر واحد، ریال */
  price: number;
  availability: "in" | "low" | "out";
  /** فقط وقتی موجودی رو به پایان است پر می‌شود */
  remaining: number | null;
}

export class ProductDto {
  slug: string;
  name: string;
  brand: NamedRefDto;
  category: NamedRefDto;
  sku: string;
  partNumber: string;
  condition: "NEW" | "USED";
  warranty: string;
  images: string[];
  vehicles: VehicleRefDto[];
  /** واحد پایه همیشه اول است */
  units: SaleUnitDto[];
}

export class ProductDetailDto extends ProductDto {
  oemCodes: string[];
  barcode: string;
  videos: string[];
}

export class ProductPageDto {
  items: ProductDto[];
  total: number;
  page: number;
  pageSize: number;
}

export class SearchResultDto {
  products: ProductDto[];
  /** تعداد کل قطعه‌های پیداشده */
  total: number;
  categories: NamedRefDto[];
  vehicles: VehicleRefDto[];
}
