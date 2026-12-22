import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class WholesaleApplicationInputDto {
  /** نام تعمیرگاه یا فروشگاه */
  @IsString() @IsNotEmpty({ message: "نام تعمیرگاه یا فروشگاه را بنویسید" }) @MaxLength(120)
  businessName: string;

  @IsString() @IsNotEmpty({ message: "نام و نام خانوادگی را بنویسید" }) @MaxLength(120)
  ownerName: string;

  /** موبایل یا تلفن ثابت؛ ارقام فارسی هم پذیرفته می‌شود */
  @IsString() @IsNotEmpty({ message: "شماره تماس را بنویسید" }) @MaxLength(30)
  phone: string;

  @IsString() @IsNotEmpty({ message: "شهر را بنویسید" }) @MaxLength(80)
  city: string;
}

export class WholesaleReceiptDto {
  /** همیشه true؛ درخواست تکراری یک شماره دوباره ثبت نمی‌شود ولی پاسخ یکسان است */
  received: boolean;
}
