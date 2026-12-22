import type { Type } from "@nestjs/common";
import type { PanelSection } from "../../generated/prisma/enums.js";
import type { MediaService } from "../../media/media.service.js";
import type { Db } from "../../prisma/prisma.service.js";

export interface WriteContext {
  db: Db;
  media: MediaService;
}

/**
 * یک مجموعه‌ی پنل. خواندن و نوشتن هرکدام فقط برای بخش‌های نوشته‌شده باز است.
 * update فقط فیلدهای فرستاده‌شده را می‌گیرد.
 */
export interface Resource<Row extends { id: string } = { id: string }, Create = never, Patch = never> {
  /** نام فارسی مورد برای لاگ خودکار، مثل «محصول» */
  label: string;
  readableBy: readonly PanelSection[];
  writableBy: readonly PanelSection[];
  /** تغییر این مجموعه روی صفحه‌ی اصلی سایت دیده می‌شود */
  affectsStorefront?: boolean;
  list(db: Db, id?: string): Promise<Row[]>;
  /** فیلدهای حساسی که مقدار قبل و بعدشان در لاگ ممیزی می‌ماند */
  audit?(row: Row): Record<string, string | number>;
  create?: { input: Type<Create>; run(ctx: WriteContext, data: Create): Promise<unknown> };
  update?: { input: Type<Patch>; run(ctx: WriteContext, id: string, patch: Partial<Patch>): Promise<unknown> };
  archive?(ctx: WriteContext, id: string): Promise<unknown>;
}

/** نوع‌های هر مجموعه را از روی تعریفش استنتاج می‌کند. */
export function resource<Row extends { id: string }, Create = never, Patch = never>(
  definition: Resource<Row, Create, Patch>,
): Resource<Row, Create, Patch> {
  return definition;
}
