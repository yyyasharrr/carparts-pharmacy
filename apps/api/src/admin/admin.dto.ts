import { IsBoolean, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class StoreSettingsRecordDto {
  name: string;
  phone: string;
  address: string;
  email: string;
  currency: string;
  timezone: string;
  /** ریال؛ صفر یعنی ارسال رایگان نداریم */
  freeShippingThreshold: number;
}

export class StoreSettingsPatchDto {
  @IsOptional() @IsString() @MaxLength(120)
  name?: string;

  @IsOptional() @IsString() @MaxLength(40)
  phone?: string;

  @IsOptional() @IsString() @MaxLength(500)
  address?: string;

  @IsOptional() @IsString() @MaxLength(120)
  email?: string;

  @IsOptional() @IsString() @MaxLength(80)
  currency?: string;

  @IsOptional() @IsString() @MaxLength(60)
  timezone?: string;

  @IsOptional() @IsInt() @Min(0) @Max(1e13)
  freeShippingThreshold?: number;
}

export class CreateVersionDto {
  @IsString() @MaxLength(160)
  label: string;

  @IsOptional() @IsBoolean()
  publish?: boolean;
}

export class RolesPatchDto {
  /** نقش → فهرست بخش‌های مجاز */
  @IsObject()
  permissions: Record<string, string[]>;
}
