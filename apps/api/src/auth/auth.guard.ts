import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { readCookie } from "../common/http.js";
import { AuthService, STAFF_COOKIE, type AuthenticatedStaff } from "./auth.service.js";

export type StaffRequest = Request & { staff?: AuthenticatedStaff };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<StaffRequest>();
    req.staff = await this.auth.authenticate(readCookie(req, STAFF_COOKIE));
    return true;
  }
}
