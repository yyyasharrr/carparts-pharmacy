import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { type Db, PrismaService } from "../prisma/prisma.service.js";

// SVG عمداً نیست: می‌تواند اسکریپت داشته باشد.
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
const MAX_BYTES = 12 * 1024 * 1024;

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * آپلود پنل به شکل data URL می‌رسد؛ فایل ذخیره و نشانی /media/<hash> برگردانده می‌شود.
   * نشانی‌های آماده (https یا /media) دست‌نخورده می‌مانند.
   */
  async store(db: Db, url: string): Promise<string> {
    if (!url || /^https:\/\/\S+$/.test(url) || /^\/(?!\/)\S+$/.test(url)) return url;
    const match = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(url);
    const mimeType = match?.[1] ?? "";
    if (!match?.[2] || !EXTENSIONS[mimeType]) {
      throw new BadRequestException("فایل باید تصویر JPG، PNG، WebP، AVIF یا GIF، یا ویدیوی MP4 یا WebM باشد.");
    }
    return this.save(db, mimeType, Buffer.from(match[2], "base64"));
  }

  async save(db: Db, mimeType: string, bytes: Buffer): Promise<string> {
    if (bytes.length > MAX_BYTES) throw new BadRequestException("حجم هر فایل باید کمتر از ۱۲ مگابایت باشد.");
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    await db.mediaAsset.upsert({
      where: { sha256 },
      create: { sha256, mimeType, bytes: new Uint8Array(bytes) },
      update: {},
    });
    return `/media/${sha256}.${EXTENSIONS[mimeType]}`;
  }

  async read(file: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { sha256: file.split(".")[0] ?? "" } });
    if (!asset) throw new NotFoundException("این فایل پیدا نشد.");
    return asset;
  }
}
