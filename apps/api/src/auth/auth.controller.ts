import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { cookieOptions, readCookie } from "../common/http.js";
import { AuthService, STAFF_COOKIE } from "./auth.service.js";
import { AuthGuard, type StaffRequest } from "./auth.guard.js";
import { LoginDto, LoginResponseDto, StaffSessionDto } from "./auth.dto.js";

function clientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0];
  return (first ?? req.socket.remoteAddress ?? "").trim().slice(0, 80);
}

function deviceLabel(req: Request): string {
  const ua = req.headers["user-agent"] ?? "";
  if (/Mobi|Android|iPhone/i.test(ua)) return "موبایل";
  if (/Windows/i.test(ua)) return "دسکتاپ — ویندوز";
  if (/Macintosh|Mac OS/i.test(ua)) return "دسکتاپ — مک";
  if (/Linux/i.test(ua)) return "دسکتاپ — لینوکس";
  return ua ? ua.slice(0, 120) : "نامشخص";
}

@Controller("v1/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginResponseDto> {
    const { token, staff } = await this.auth.login(body.phone, body.password, clientIp(req), deviceLabel(req));
    res.cookie(STAFF_COOKIE, token, cookieOptions(7 * 24 * 60 * 60 * 1000));
    const { sessionId: _s, tokenHash: _t, ...profile } = staff;
    return { staff: profile };
  }

  @Get("me")
  @UseGuards(AuthGuard)
  me(@Req() req: StaffRequest): LoginResponseDto {
    const { sessionId: _s, tokenHash: _t, ...profile } = req.staff!;
    return { staff: profile };
  }

  @Get("sessions")
  @UseGuards(AuthGuard)
  sessions(@Req() req: StaffRequest): Promise<StaffSessionDto[]> {
    return this.auth.sessions(req.staff!);
  }

  @Post("logout")
  @UseGuards(AuthGuard)
  async logout(@Req() req: StaffRequest, @Res({ passthrough: true }) res: Response): Promise<{ ok: true }> {
    await this.auth.logout(req.staff!.tokenHash);
    res.cookie(STAFF_COOKIE, "", cookieOptions(0));
    return { ok: true };
  }
}
