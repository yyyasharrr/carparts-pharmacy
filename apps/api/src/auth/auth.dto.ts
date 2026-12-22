import { IsNotEmpty, IsString, MaxLength } from "class-validator";
import { StaffStatus, StaffRole } from "../generated/prisma/enums.js";

export class LoginDto {
  /** شماره موبایل کارمند */
  @IsString() @IsNotEmpty() @MaxLength(30)
  phone: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  password: string;
}

export class StaffProfileDto {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  status: StaffStatus;
  totpEnabled: boolean;
  lastLoginAt: Date | null;
  hasPassword: boolean;
}

export class LoginResponseDto {
  staff: StaffProfileDto;
}

export class StaffSessionDto {
  id: string;
  ip: string;
  device: string;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  current: boolean;
}
