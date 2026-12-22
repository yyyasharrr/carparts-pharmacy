import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { cookieOptions, readCookie } from "../common/http.js";
import { AddToCartDto, CartDto, SetQuantityDto } from "./cart.dto.js";
import { CartService } from "./cart.service.js";

const COOKIE = "dk_cart";
const SIXTY_DAYS = 60 * 24 * 60 * 60 * 1000;

@Controller("v1/cart")
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  view(@Req() req: Request): Promise<CartDto> {
    return this.cart.view(readCookie(req, COOKIE));
  }

  /** یک یا چند قطعه را یک‌جا اضافه می‌کند؛ اگر یکی جا نشود هیچ‌کدام اضافه نمی‌شود. */
  @Post("items")
  async add(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() body: AddToCartDto): Promise<CartDto> {
    const token = await this.cart.add(readCookie(req, COOKIE), body.items);
    res.cookie(COOKIE, token, cookieOptions(SIXTY_DAYS));
    return this.cart.view(token);
  }

  @Patch("items/:id")
  async setQuantity(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string, @Body() body: SetQuantityDto): Promise<CartDto> {
    const token = readCookie(req, COOKIE);
    await this.cart.setQuantity(token, id, body.quantity);
    return this.cart.view(token);
  }

  @Delete("items/:id")
  async remove(@Req() req: Request, @Param("id", ParseUUIDPipe) id: string): Promise<CartDto> {
    const token = readCookie(req, COOKIE);
    await this.cart.remove(token, id);
    return this.cart.view(token);
  }
}
