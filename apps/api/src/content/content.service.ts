import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { isDeepStrictEqual } from "node:util";
import { config } from "../config.js";
import type { Prisma } from "../generated/prisma/client.js";
import { MediaService } from "../media/media.service.js";
import { type Db, PrismaService } from "../prisma/prisma.service.js";
import type { SiteContentDto } from "./content.dto.js";

/** ستون‌های JSON محتوا فقط از مسیر SiteContentDto پر می‌شوند، پس شکلشان همین است. */
const asContent = (value: Prisma.JsonValue) => value as unknown as SiteContentDto;
const asJson = (value: SiteContentDto) => value as unknown as Prisma.InputJsonValue;

@Injectable()
export class ContentService {
  private readonly logger = new Logger(ContentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  private latestPublished(db: Db = this.prisma) {
    return db.siteVersion.findFirst({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
  }

  /** محتوایی که همین حالا روی سایت است */
  async live(): Promise<SiteContentDto> {
    const version = await this.latestPublished();
    if (!version) throw new ServiceUnavailableException("هنوز نسخه‌ای از محتوای سایت منتشر نشده است.");
    return asContent(version.content);
  }

  /** پیش‌نویس، فهرست نسخه‌ها و این‌که پیش‌نویس با سایت فرق دارد یا نه */
  async workspace() {
    const [draft, live, versions] = await Promise.all([
      this.prisma.siteDraft.findUniqueOrThrow({ where: { id: 1 } }),
      this.latestPublished(),
      this.prisma.siteVersion.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, label: true, status: true, authorName: true, createdAt: true, publishedAt: true },
      }),
    ]);
    return {
      draft: asContent(draft.content),
      versions,
      liveVersionId: live?.id ?? null,
      hasUnpublishedChanges: !live || !isDeepStrictEqual(draft.content, live.content),
    };
  }

  async updateDraft(db: Db, patch: Partial<SiteContentDto>): Promise<void> {
    const draft = await db.siteDraft.findUniqueOrThrow({ where: { id: 1 } });
    const content = { ...asContent(draft.content), ...patch };
    for (const slide of content.heroSlides) slide.mediaUrl = await this.media.store(db, slide.mediaUrl);
    // رفت‌وبرگشت JSON نمونه‌های کلاس را به شیء ساده تبدیل می‌کند
    await db.siteDraft.update({ where: { id: 1 }, data: { content: JSON.parse(JSON.stringify(content)) } });
  }

  /** از پیش‌نویس فعلی یک نسخه می‌سازد؛ با publish همان لحظه روی سایت می‌رود. */
  async createVersion(label: string, authorName: string, publish: boolean) {
    const draft = await this.prisma.siteDraft.findUniqueOrThrow({ where: { id: 1 } });
    await this.prisma.siteVersion.create({
      data: {
        label,
        authorName,
        content: asJson(asContent(draft.content)),
        ...(publish && { status: "PUBLISHED", publishedAt: new Date() }),
      },
    });
    if (publish) await this.refreshStorefront();
  }

  async publishVersion(id: string) {
    await this.prisma.siteVersion.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    await this.refreshStorefront();
  }

  /** محتوای یک نسخه‌ی قدیمی را به‌عنوان نسخه‌ی تازه منتشر می‌کند و پیش‌نویس را هم به همان برمی‌گرداند. */
  async restoreVersion(id: string, authorName: string): Promise<string> {
    const source = await this.prisma.siteVersion.findUnique({ where: { id } });
    if (!source) throw new NotFoundException("این نسخه پیدا نشد.");
    const content = asJson(asContent(source.content));
    await this.prisma.$transaction([
      this.prisma.siteVersion.create({
        data: { label: `بازگردانی به «${source.label}»`, authorName, content, status: "PUBLISHED", publishedAt: new Date() },
      }),
      this.prisma.siteDraft.update({ where: { id: 1 }, data: { content } }),
    ]);
    await this.refreshStorefront();
    return source.label;
  }

  /** کش صفحه‌ی اصلی را در فروشگاه پاک می‌کند. در دسترس نبودن فروشگاه نباید ذخیره در پنل را خراب کند. */
  async refreshStorefront(): Promise<void> {
    if (!config.storefrontUrl || !config.revalidateSecret) return;
    try {
      const res = await fetch(new URL("/internal/revalidate", config.storefrontUrl), {
        method: "POST",
        headers: { authorization: `Bearer ${config.revalidateSecret}` },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) this.logger.warn(`پاک کردن کش فروشگاه ناموفق بود: ${res.status}`);
    } catch (error) {
      this.logger.warn(`فروشگاه برای پاک کردن کش در دسترس نبود: ${String(error)}`);
    }
  }
}
