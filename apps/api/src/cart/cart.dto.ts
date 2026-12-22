import { Type } from "class-transformer";
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsUUID, Max, Min, ValidateNested } from "class-validator";

/** سقف تعداد هر ردیف؛ خرید بیشتر با واحد کارتن یا از مسیر عمده انجام می‌شود */
export const MAX_PER_LINE = 50;

export class CartItemInputDto {
  @IsUUID()
  unitId: string;

  @IsInt() @Min(1) @Max(MAX_PER_LINE)
  quantity: number;
}

export class AddToCartDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => CartItemInputDto)
  items: CartItemInputDto[];
}

export class SetQuantityDto {
  @IsInt() @Min(1) @Max(MAX_PER_LINE)
  quantity: number;
}

export class CartLineDto {
  id: string;
  unitId: string;
  productSlug: string;
  productName: string;
  brandName: string;
  imageUrl: string;
  unitName: string;
  perUnit: number;
  quantity: number;
  /** بیشترین تعدادی که همین حالا می‌شود سفارش داد */
  maxQuantity: number;
  /** ریال */
  unitPrice: number;
  lineTotal: number;
  /** OUT_OF_STOCK در جمع سبد حساب نمی‌شود */
  issue: "OUT_OF_STOCK" | "NOT_ENOUGH_STOCK" | null;
}

export class CartDto {
  lines: CartLineDto[];
  itemCount: number;
  /** ریال، بدون هزینه ارسال */
  subtotal: number;
  freeShippingThreshold: number;
}
