import { BadRequestException, ForbiddenException, Injectable, NotFoundException, type Type } from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import type { AuthenticatedStaff } from "../auth/auth.service.js";
import { rial } from "../common/money.js";
import { ContentService } from "../content/content.service.js";
import type { SiteContentDto } from "../content/content.dto.js";
import { PanelSection, StaffRole } from "../generated/prisma/enums.js";
import { MediaService } from "../media/media.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { RESOURCES, type ResourceKey } from "./resources/resources.js";
import type { WriteContext } from "./resources/resource.js";
import type { CreateVersionDto, RolesPatchDto, StoreSettingsPatchDto, StoreSettingsRecordDto } from "./admin.dto.js";

export interface RequestMeta {
  ip: string;
  device: string;
}

const ALL_SECTIONS = Object.values(PanelSection);
const ALL_ROLES = Object.values(StaffRole);

type AnyRecord = { id: string } & Record<string, unknown>;

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly content: ContentService,
  ) {}

  private ctx(db: WriteContext["db"]): WriteContext {
    return { db, media: this.media };
  }

  async validate<T>(cls: Type<T>, body: unknown): Promise<T> {
    const instance = plainToInstance(cls, body ?? {}, { enableImplicitConversion: false });
    const errors = await validate(instance as object, {
      whitelist: true,
      forbidNonWhitelisted: true,
      validationError: { target: false },
    });
    if (errors.length) {
      throw new BadRequestException(errors.flatMap((e) => Object.values(e.constraints ?? {})));
    }
    return instance;
  }

  async sectionsFor(staff: AuthenticatedStaff): Promise<PanelSection[]> {
    if (staff.role === StaffRole.OWNER) return [...ALL_SECTIONS];
    const rows = await this.prisma.rolePermission.findMany({ where: { role: staff.role } });
    return rows.map((r) => r.section);
  }

  private async can(staff: AuthenticatedStaff, sections: readonly PanelSection[]): Promise<boolean> {
    if (staff.role === StaffRole.OWNER) return true;
    if (!sections.length) return false;
    const count = await this.prisma.rolePermission.count({
      where: { role: staff.role, section: { in: [...sections] } },
    });
    return count > 0;
  }

  private async assertCan(staff: AuthenticatedStaff, sections: readonly PanelSection[]) {
    if (!(await this.can(staff, sections))) {
      throw new ForbiddenException("دسترسی شما به این بخش اجازه داده نشده است.");
    }
  }

  private resource(key: string) {
    if (!(key in RESOURCES)) throw new BadRequestException("این مجموعه وجود ندارد.");
    return RESOURCES[key as ResourceKey];
  }

  private diff(
    res: (typeof RESOURCES)[ResourceKey],
    before: AnyRecord | undefined,
    after: AnyRecord | undefined,
  ) {
    if (!res.audit) return [];
    const b = before ? res.audit(before as never) : {};
    const a = after ? res.audit(after as never) : {};
    const labels = [...new Set([...Object.keys(b), ...Object.keys(a)])];
    const out: Array<{ label: string; from: string; to: string }> = [];
    for (const label of labels) {
      const from = b[label] === undefined ? "" : String(b[label]);
      const to = a[label] === undefined ? "" : String(a[label]);
      if (from !== to) out.push({ label, from, to });
    }
    return out;
  }

  private async writeAudit(
    db: WriteContext["db"],
    staff: AuthenticatedStaff,
    action: string,
    entity: string,
    meta: RequestMeta,
    diff: Array<{ label: string; from: string; to: string }> = [],
    level: "INFO" | "WARN" | "ERROR" = "INFO",
    details = "",
  ) {
    await db.auditLog.create({
      data: {
        actor: staff.name,
        action,
        entity,
        level,
        details,
        diff: diff.length ? (diff as never) : undefined,
        ip: meta.ip,
        device: meta.device,
      },
    });
  }

  async list(key: string, staff: AuthenticatedStaff) {
    const res = this.resource(key);
    await this.assertCan(staff, res.readableBy);
    return res.list(this.prisma);
  }

  async getOne(key: string, id: string, staff: AuthenticatedStaff) {
    const res = this.resource(key);
    await this.assertCan(staff, res.readableBy);
    const rows = await res.list(this.prisma, id);
    const row = rows[0];
    if (!row) throw new NotFoundException("این مورد پیدا نشد.");
    return row;
  }

  async create(key: string, body: unknown, staff: AuthenticatedStaff, meta: RequestMeta) {
    const res = this.resource(key);
    await this.assertCan(staff, res.writableBy);
    if (!res.create) throw new BadRequestException("برای این مجموعه ایجاد رکورد پشتیبانی نمی‌شود.");
    const data = await this.validate(res.create.input as Type<any>, body);
    const after = await this.prisma.$transaction(async (tx) => {
      const ctx = this.ctx(tx);
      const id = (await res.create!.run(ctx, data as never)) as string;
      const rows = await res.list(tx, id);
      const created = rows[0] as AnyRecord | undefined;
      if (!created) throw new NotFoundException("رکورد ساخته‌شده پیدا نشد.");
      await this.writeAudit(tx, staff, `ایجاد ${res.label}`, res.label, meta, this.diff(res, undefined, created));
      return created;
    });
    if (res.affectsStorefront) await this.content.refreshStorefront();
    return after;
  }

  async update(key: string, id: string, body: unknown, staff: AuthenticatedStaff, meta: RequestMeta) {
    const res = this.resource(key);
    await this.assertCan(staff, res.writableBy);
    if (!res.update) throw new BadRequestException("برای این مجموعه ویرایش پشتیبانی نمی‌شود.");
    const data = await this.validate(res.update.input as Type<any>, body);
    const beforeRows = await res.list(this.prisma, id);
    const before = beforeRows[0] as AnyRecord | undefined;
    if (!before) throw new NotFoundException("این مورد پیدا نشد.");
    const after = await this.prisma.$transaction(async (tx) => {
      const ctx = this.ctx(tx);
      const updatedId = (await res.update!.run(ctx, id, data as Partial<never>)) as string;
      const rows = await res.list(tx, updatedId);
      const updated = rows[0] as AnyRecord | undefined;
      if (!updated) throw new NotFoundException("این مورد پیدا نشد.");
      await this.writeAudit(tx, staff, `ویرایش ${res.label}`, res.label, meta, this.diff(res, before, updated));
      return updated;
    });
    if (res.affectsStorefront) await this.content.refreshStorefront();
    return after;
  }

  async archive(key: string, id: string, staff: AuthenticatedStaff, meta: RequestMeta) {
    const res = this.resource(key);
    await this.assertCan(staff, res.writableBy);
    if (!res.archive) throw new BadRequestException("برای این مجموعه حذف پشتیبانی نمی‌شود.");
    const beforeRows = await res.list(this.prisma, id);
    const before = beforeRows[0] as AnyRecord | undefined;
    if (!before) throw new NotFoundException("این مورد پیدا نشد.");
    const archived = await this.prisma.$transaction(async (tx) => {
      const ctx = this.ctx(tx);
      await res.archive!(ctx, id);
      const rows = await res.list(tx, id);
      const after = rows[0] as AnyRecord | undefined;
      await this.writeAudit(tx, staff, `حذف ${res.label}`, res.label, meta, this.diff(res, before, after));
      return after ?? { ...before, archived: true };
    });
    if (res.affectsStorefront) await this.content.refreshStorefront();
    return archived;
  }

  async bootstrap(staff: AuthenticatedStaff) {
    const collections: Record<string, unknown[]> = {};
    for (const [key, res] of Object.entries(RESOURCES)) {
      collections[key] = (await this.can(staff, res.readableBy)) ? await res.list(this.prisma) : [];
    }
    const [cms, store, permissions] = await Promise.all([
      this.can(staff, ["CONTENT"]).then((ok) => (ok ? this.content.workspace() : null)),
      this.can(staff, ["SETTINGS"]).then((ok) => (ok ? this.getSettings() : null)),
      this.sectionsFor(staff),
    ]);
    const { sessionId: _s, tokenHash: _t, ...me } = staff;
    return { collections, cms, store, me, permissions };
  }

  async getSettings(): Promise<StoreSettingsRecordDto> {
    const s = await this.prisma.storeSettings.findUniqueOrThrow({ where: { id: 1 } });
    return {
      name: s.name,
      phone: s.phone,
      address: s.address,
      email: s.email,
      currency: s.currency,
      timezone: s.timezone,
      freeShippingThreshold: rial(s.freeShippingThreshold),
    };
  }

  async patchSettings(body: StoreSettingsPatchDto, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["SETTINGS"]);
    const before = await this.getSettings();
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.storeSettings.update({
        where: { id: 1 },
        data: {
          ...(body.name !== undefined && { name: body.name }),
          ...(body.phone !== undefined && { phone: body.phone }),
          ...(body.address !== undefined && { address: body.address }),
          ...(body.email !== undefined && { email: body.email }),
          ...(body.currency !== undefined && { currency: body.currency }),
          ...(body.timezone !== undefined && { timezone: body.timezone }),
          ...(body.freeShippingThreshold !== undefined && { freeShippingThreshold: BigInt(body.freeShippingThreshold) }),
        },
      });
      const diff = Object.keys(body).flatMap((k) => {
        const key = k as keyof StoreSettingsRecordDto;
        const from = String(before[key] ?? "");
        const to = String(body[key] ?? before[key] ?? "");
        return from !== to && body[key] !== undefined ? [{ label: key, from, to }] : [];
      });
      await this.writeAudit(tx, staff, "ویرایش تنظیمات فروشگاه", "تنظیمات", meta, diff);
      return undefined;
    });
    void updated;
    await this.content.refreshStorefront();
    return this.getSettings();
  }

  async cmsWorkspace(staff: AuthenticatedStaff) {
    await this.assertCan(staff, ["CONTENT"]);
    return this.content.workspace();
  }

  async updateCmsDraft(body: SiteContentDto, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["CONTENT"]);
    await this.prisma.$transaction(async (tx) => {
      await this.content.updateDraft(tx, body);
      await this.writeAudit(tx, staff, "ذخیره پیش‌نویس محتوای سایت", "محتوای سایت", meta);
    });
    return this.content.workspace();
  }

  async createCmsVersion(body: CreateVersionDto, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["CONTENT"]);
    await this.content.createVersion(body.label, staff.name, body.publish ?? false);
    await this.auditStandalone(staff, body.publish ? "انتشار نسخه جدید محتوای سایت" : "ساخت نسخه پیش‌نویس", meta, body.label);
    return this.content.workspace();
  }

  async publishCmsVersion(id: string, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["CONTENT"]);
    await this.content.publishVersion(id);
    await this.auditStandalone(staff, "انتشار نسخه محتوای سایت", meta);
    return this.content.workspace();
  }

  async restoreCmsVersion(id: string, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["CONTENT"]);
    const label = await this.content.restoreVersion(id, staff.name);
    await this.auditStandalone(staff, "بازگردانی نسخه محتوای سایت", meta, label);
    return this.content.workspace();
  }

  private async auditStandalone(staff: AuthenticatedStaff, action: string, meta: RequestMeta, details = "") {
    await this.prisma.auditLog.create({
      data: { actor: staff.name, action, entity: "محتوای سایت", level: "INFO", details, ip: meta.ip, device: meta.device },
    });
  }

  async getRoles(staff: AuthenticatedStaff) {
    await this.assertCan(staff, ["SETTINGS"]);
    const rows = await this.prisma.rolePermission.findMany();
    const permissions: Record<string, PanelSection[]> = {};
    for (const role of ALL_ROLES) {
      permissions[role] = role === StaffRole.OWNER ? [...ALL_SECTIONS] : rows.filter((r) => r.role === role).map((r) => r.section);
    }
    return { permissions };
  }

  async patchRoles(body: RolesPatchDto, staff: AuthenticatedStaff, meta: RequestMeta) {
    await this.assertCan(staff, ["SETTINGS"]);
    const permissions = body.permissions ?? {};
    for (const [role, sections] of Object.entries(permissions)) {
      if (!ALL_ROLES.includes(role as StaffRole)) throw new BadRequestException("نقش ناشناخته است.");
      if (!Array.isArray(sections) || sections.some((s) => !ALL_SECTIONS.includes(s as PanelSection))) {
        throw new BadRequestException("بخش دسترسی ناشناخته است.");
      }
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { role: { not: StaffRole.OWNER } } });
      const rows = Object.entries(permissions).flatMap(([role, sections]) =>
        role === StaffRole.OWNER ? [] : [...new Set(sections)].map((section) => ({ role: role as StaffRole, section: section as PanelSection })),
      );
      if (rows.length) await tx.rolePermission.createMany({ data: rows });
      await this.writeAudit(tx, staff, "به‌روزرسانی ماتریس دسترسی نقش‌ها", "تنظیمات", meta);
    });
    return this.getRoles(staff);
  }
}
