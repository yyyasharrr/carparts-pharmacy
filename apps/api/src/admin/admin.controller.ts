import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { AuthGuard, type StaffRequest } from "../auth/auth.guard.js";
import { SiteContentDto } from "../content/content.dto.js";
import { AdminService, type RequestMeta } from "./admin.service.js";
import { CreateVersionDto, RolesPatchDto, StoreSettingsPatchDto } from "./admin.dto.js";

function meta(req: Request): RequestMeta {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0]) ?? req.socket.remoteAddress ?? "";
  const ua = req.headers["user-agent"] ?? "";
  const device = /Mobi|Android|iPhone/i.test(ua) ? "موبایل" : /Windows/i.test(ua) ? "دسکتاپ — ویندوز" : ua.slice(0, 120) || "نامشخص";
  return { ip: String(ip).trim().slice(0, 80), device };
}

@ApiTags("admin")
@ApiCookieAuth("dk_staff")
@UseGuards(AuthGuard)
@Controller("v1/admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("bootstrap")
  bootstrap(@Req() req: StaffRequest) {
    return this.admin.bootstrap(req.staff!);
  }

  @Get("cms")
  cms(@Req() req: StaffRequest) {
    return this.admin.cmsWorkspace(req.staff!);
  }

  @Patch("cms/draft")
  updateCmsDraft(@Body() body: SiteContentDto, @Req() req: StaffRequest) {
    return this.admin.updateCmsDraft(body, req.staff!, meta(req));
  }

  @Post("cms/versions")
  createCmsVersion(@Body() body: CreateVersionDto, @Req() req: StaffRequest) {
    return this.admin.createCmsVersion(body, req.staff!, meta(req));
  }

  @Post("cms/versions/:id/publish")
  publishCmsVersion(@Param("id") id: string, @Req() req: StaffRequest) {
    return this.admin.publishCmsVersion(id, req.staff!, meta(req));
  }

  @Post("cms/versions/:id/restore")
  restoreCmsVersion(@Param("id") id: string, @Req() req: StaffRequest) {
    return this.admin.restoreCmsVersion(id, req.staff!, meta(req));
  }

  @Get("settings")
  settings() {
    return this.admin.getSettings();
  }

  @Patch("settings")
  patchSettings(@Body() body: StoreSettingsPatchDto, @Req() req: StaffRequest) {
    return this.admin.patchSettings(body, req.staff!, meta(req));
  }

  @Get("roles")
  roles(@Req() req: StaffRequest) {
    return this.admin.getRoles(req.staff!);
  }

  @Patch("roles")
  patchRoles(@Body() body: RolesPatchDto, @Req() req: StaffRequest) {
    return this.admin.patchRoles(body, req.staff!, meta(req));
  }

  @Get(":resource")
  list(@Param("resource") resource: string, @Req() req: StaffRequest) {
    return this.admin.list(resource, req.staff!);
  }

  @Get(":resource/:id")
  getOne(@Param("resource") resource: string, @Param("id") id: string, @Req() req: StaffRequest) {
    return this.admin.getOne(resource, id, req.staff!);
  }

  @Post(":resource")
  create(@Param("resource") resource: string, @Body() body: unknown, @Req() req: StaffRequest) {
    return this.admin.create(resource, body, req.staff!, meta(req));
  }

  @Patch(":resource/:id")
  update(
    @Param("resource") resource: string,
    @Param("id") id: string,
    @Body() body: unknown,
    @Req() req: StaffRequest,
  ) {
    return this.admin.update(resource, id, body, req.staff!, meta(req));
  }

  @Delete(":resource/:id")
  archive(@Param("resource") resource: string, @Param("id") id: string, @Req() req: StaffRequest) {
    return this.admin.archive(resource, id, req.staff!, meta(req));
  }
}
