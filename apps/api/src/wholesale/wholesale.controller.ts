import { BadRequestException, Body, Controller, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { normalizePhone } from "../common/persian.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { WholesaleApplicationInputDto, WholesaleReceiptDto } from "./wholesale.dto.js";

@Controller("v1/wholesale-applications")
export class WholesaleController {
  constructor(private readonly prisma: PrismaService) {}

  /** ثبت درخواست همکاری عمده از سایت؛ در پنل بخش «همکاری عمده» بررسی می‌شود. */
  @Post()
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  async create(@Body() body: WholesaleApplicationInputDto): Promise<WholesaleReceiptDto> {
    const phone = normalizePhone(body.phone);
    if (!phone) throw new BadRequestException(["شماره تماس باید ۱۱ رقم باشد و با ۰ شروع شود"]);

    const open = await this.prisma.wholesaleApplication.findFirst({
      where: { phone, status: { in: ["NEW", "IN_REVIEW"] } },
    });
    if (!open) {
      await this.prisma.wholesaleApplication.create({
        data: {
          businessName: body.businessName.trim(),
          ownerName: body.ownerName.trim(),
          phone,
          city: body.city.trim(),
          documents: [],
        },
      });
    }
    return { received: true };
  }
}
