import {
  type ArgumentsHost,
  type CanActivate,
  Catch,
  type ExecutionContext,
  type ExceptionFilter,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import { config } from "../config.js";
import { Prisma } from "../generated/prisma/client.js";

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === name) return decodeURIComponent(part.slice(at + 1).trim());
  }
  return undefined;
}

export function cookieOptions(maxAgeMs: number): CookieOptions {
  const base: CookieOptions = { httpOnly: true, path: "/", maxAge: maxAgeMs };
  return config.embeddedCookies
    ? { ...base, sameSite: "none", secure: true, partitioned: true }
    : { ...base, sameSite: "lax", secure: config.production };
}

/**
 * جلوگیری از CSRF: مرورگر روی درخواست‌های تغییردهنده همیشه Origin می‌فرستد و باید با دامنه‌ی خود سایت یا پنل یکی باشد.
 * سایت و پنل درخواست‌ها را پروکسی می‌کنند، پس دامنه‌ی اصلی در x-forwarded-host است.
 */
@Injectable()
export class SameOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
    const origin = req.headers.origin;
    if (!origin) return true;
    const forwarded = req.headers["x-forwarded-host"];
    const host = (Array.isArray(forwarded) ? forwarded[0] : forwarded) ?? req.headers.host;
    if (URL.canParse(origin) && new URL(origin).host === host) return true;
    throw new ForbiddenException("این درخواست از دامنه‌ی دیگری فرستاده شده است.");
  }
}

/** همه‌ی خطاها با یک شکل ثابت { statusCode, message, errors? } برمی‌گردند و جزئیات داخلی بیرون نمی‌رود. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger("HTTP");

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request>();
    if (res.headersSent) return;

    if (error instanceof HttpException) {
      const body = error.getResponse();
      const raw = typeof body === "object" && "message" in body ? body.message : body;
      const errors = Array.isArray(raw) ? raw.map(String) : undefined;
      const message = errors ? "اطلاعات فرستاده‌شده درست نیست." : typeof raw === "string" ? raw : error.message;
      res.status(error.getStatus()).json({ statusCode: error.getStatus(), message, ...(errors && { errors }) });
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2002" || error.code === "P2025")) {
      const [statusCode, message] =
        error.code === "P2002"
          ? [HttpStatus.CONFLICT, "موردی با همین مشخصات از قبل ثبت شده است."]
          : [HttpStatus.NOT_FOUND, "این مورد پیدا نشد."];
      res.status(statusCode).json({ statusCode, message });
      return;
    }
    // خطای body-parser (JSON خراب یا بدنه بزرگ) خودش status دارد
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number" && status >= 400 && status < 500) {
      res.status(status).json({ statusCode: status, message: "درخواست خوانده نشد." });
      return;
    }
    this.logger.error(`${req.method} ${req.path}`, error instanceof Error ? error.stack : String(error));
    res.status(500).json({ statusCode: 500, message: "خطایی در سرور رخ داد. چند لحظه بعد دوباره تلاش کنید." });
  }
}
