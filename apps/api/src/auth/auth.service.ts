import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { StaffUser } from "../generated/prisma/client.js";
import { normalizePhone } from "../common/persian.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { StaffProfileDto } from "./auth.dto.js";

function scryptKey(password: string, salt: Buffer, keylen: number, N: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, { N, r, p }, (err, key) => (err ? reject(err) : resolve(key as Buffer)));
  });
}
export const STAFF_COOKIE = "dk_staff";
const SESSION_DAYS = 7;

export interface AuthenticatedStaff extends StaffProfileDto {
  sessionId: string;
  tokenHash: string;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptKey(password, salt, 64, 16384, 8, 1);
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  try {
    const expected = Buffer.from(hashB64 ?? "", "base64");
    const key = await scryptKey(password, Buffer.from(saltB64 ?? "", "base64"), expected.length, Number(n), Number(r), Number(p));
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

export function toStaffProfile(staff: StaffUser): StaffProfileDto {
  return {
    id: staff.id,
    name: staff.name,
    role: staff.role,
    phone: staff.phone,
    status: staff.status,
    totpEnabled: staff.totpEnabled,
    lastLoginAt: staff.lastLoginAt,
    hasPassword: Boolean(staff.passwordHash),
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(phoneRaw: string, password: string, ip: string, device: string) {
    const phone = normalizePhone(phoneRaw) ?? phoneRaw.trim();
    const staff = await this.prisma.staffUser.findUnique({ where: { phone } });
    const ok =
      staff?.status === "ACTIVE" &&
      Boolean(staff.passwordHash) &&
      (await verifyPassword(password, staff!.passwordHash!));

    if (!staff || !ok) {
      await this.prisma.auditLog.create({
        data: {
          actor: "سیستم",
          action: "تلاش ورود ناموفق به پنل مدیریت",
          entity: "امنیت",
          level: "WARN",
          details: `شماره: ${phone}`,
          ip,
          device,
        },
      });
      throw new UnauthorizedException("شماره موبایل یا گذرواژه درست نیست.");
    }

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    const session = await this.prisma.$transaction(async (tx) => {
      const created = await tx.staffSession.create({
        data: { tokenHash: hashToken(token), staffId: staff.id, ip, device, expiresAt },
      });
      await tx.staffUser.update({ where: { id: staff.id }, data: { lastLoginAt: new Date() } });
      await tx.auditLog.create({
        data: {
          actor: staff.name,
          action: "ورود به پنل مدیریت",
          entity: "امنیت",
          level: "INFO",
          ip,
          device,
        },
      });
      return created;
    });

    return {
      token,
      staff: { ...toStaffProfile({ ...staff, lastLoginAt: new Date() }), sessionId: session.id, tokenHash: session.tokenHash },
    };
  }

  async authenticate(token: string | undefined): Promise<AuthenticatedStaff> {
    if (!token) throw new UnauthorizedException("برای ورود به پنل ابتدا وارد شوید.");
    const tokenHash = hashToken(token);
    const session = await this.prisma.staffSession.findUnique({
      where: { tokenHash },
      include: { staff: true },
    });
    if (!session || session.expiresAt <= new Date() || session.staff.status !== "ACTIVE") {
      throw new UnauthorizedException("نشست شما منقضی شده است؛ دوباره وارد شوید.");
    }
    // فعالیت اخیر را ثبت می‌کنیم؛ ارزان است و فقط یک ستون را لمس می‌کند.
    await this.prisma.staffSession.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    }).catch(() => undefined);
    return { ...toStaffProfile(session.staff), sessionId: session.id, tokenHash };
  }

  async logout(tokenHash: string): Promise<void> {
    await this.prisma.staffSession.deleteMany({ where: { tokenHash } });
  }

  async sessions(staff: AuthenticatedStaff) {
    const rows = await this.prisma.staffSession.findMany({
      where: { staffId: staff.id, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: "desc" },
      take: 20,
    });
    return rows.map((s) => ({
      id: s.id,
      ip: s.ip,
      device: s.device,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      expiresAt: s.expiresAt,
      current: s.id === staff.sessionId,
    }));
  }
}
