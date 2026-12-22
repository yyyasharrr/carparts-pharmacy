import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { rial } from "../common/money.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { type CartDto, type CartItemInputDto, type CartLineDto, MAX_PER_LINE } from "./cart.dto.js";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  /** قیمت و موجودی همیشه از دیتابیس خوانده می‌شود، نه از چیزی که مرورگر فرستاده. */
  async view(token: string | undefined): Promise<CartDto> {
    const [items, settings] = await Promise.all([
      token
        ? this.prisma.cartItem.findMany({
            where: { cart: { tokenHash: hash(token) } },
            orderBy: { addedAt: "asc" },
            include: {
              unit: {
                include: {
                  product: {
                    include: { brand: true, media: { where: { kind: "IMAGE" }, orderBy: { sortOrder: "asc" }, take: 1 } },
                  },
                },
              },
            },
          })
        : [],
      this.prisma.storeSettings.findUniqueOrThrow({ where: { id: 1 } }),
    ]);

    const lines = items.map(({ id, quantity, unit }): CartLineDto => {
      const { product } = unit;
      const onSale = product.status === "ACTIVE" && !product.archivedAt && !unit.archivedAt;
      const maxQuantity = onSale ? Math.min(unit.retailStock, MAX_PER_LINE) : 0;
      const unitPrice = rial(unit.retailPrice);
      return {
        id,
        unitId: unit.id,
        productSlug: product.slug,
        productName: product.name,
        brandName: product.brand.name,
        imageUrl: product.media[0]?.url ?? "",
        unitName: unit.name,
        perUnit: unit.perUnit,
        quantity,
        maxQuantity,
        unitPrice,
        lineTotal: maxQuantity === 0 ? 0 : unitPrice * quantity,
        issue: maxQuantity === 0 ? "OUT_OF_STOCK" : quantity > maxQuantity ? "NOT_ENOUGH_STOCK" : null,
      };
    });
    return {
      lines,
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal: lines.reduce((sum, l) => sum + l.lineTotal, 0),
      freeShippingThreshold: rial(settings.freeShippingThreshold),
    };
  }

  /** اگر سبدی نباشد می‌سازد؛ توکن تازه یا قبلی را برمی‌گرداند. */
  async add(token: string | undefined, inputs: CartItemInputDto[]): Promise<string> {
    const wanted = new Map<string, number>();
    for (const { unitId, quantity } of inputs) wanted.set(unitId, (wanted.get(unitId) ?? 0) + quantity);

    return this.prisma.$transaction(async (tx) => {
      const existing = token ? await tx.cart.findUnique({ where: { tokenHash: hash(token) }, include: { items: true } }) : null;
      const units = await tx.productUnit.findMany({
        where: { id: { in: [...wanted.keys()] }, archivedAt: null, product: { status: "ACTIVE", archivedAt: null } },
        include: { product: true },
      });
      if (units.length !== wanted.size) throw new NotFoundException("این قطعه دیگر فروخته نمی‌شود.");

      for (const unit of units) {
        const total = (wanted.get(unit.id) ?? 0) + (existing?.items.find((i) => i.unitId === unit.id)?.quantity ?? 0);
        wanted.set(unit.id, total);
        assertInStock(unit.product.name, unit.retailStock, total);
      }

      const cartToken = existing && token ? token : randomBytes(32).toString("base64url");
      const cart = existing ?? (await tx.cart.create({ data: { tokenHash: hash(cartToken) } }));
      for (const [unitId, quantity] of wanted) {
        await tx.cartItem.upsert({
          where: { cartId_unitId: { cartId: cart.id, unitId } },
          create: { cartId: cart.id, unitId, quantity },
          update: { quantity },
        });
      }
      await tx.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } });
      return cartToken;
    });
  }

  async setQuantity(token: string | undefined, itemId: string, quantity: number): Promise<void> {
    const item = await this.findOwn(token, itemId);
    assertInStock(item.unit.product.name, item.unit.retailStock, quantity);
    await this.prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
  }

  async remove(token: string | undefined, itemId: string): Promise<void> {
    const item = await this.findOwn(token, itemId);
    await this.prisma.cartItem.delete({ where: { id: item.id } });
  }

  /** ردیف سبد فقط با توکن همان سبد پیدا می‌شود. */
  private async findOwn(token: string | undefined, itemId: string) {
    const item = token
      ? await this.prisma.cartItem.findFirst({
          where: { id: itemId, cart: { tokenHash: hash(token) } },
          include: { unit: { include: { product: true } } },
        })
      : null;
    if (!item) throw new NotFoundException("این مورد در سبد شما نیست.");
    return item;
  }
}

function assertInStock(name: string, stock: number, quantity: number) {
  if (stock <= 0) throw new ConflictException(`«${name}» ناموجود شده است.`);
  if (quantity > stock) throw new ConflictException(`از «${name}» فقط ${stock.toLocaleString("fa-IR")} عدد مانده است.`);
  if (quantity > MAX_PER_LINE) {
    throw new ConflictException(`از هر قطعه حداکثر ${MAX_PER_LINE.toLocaleString("fa-IR")} عدد در سبد جا می‌شود.`);
  }
}
