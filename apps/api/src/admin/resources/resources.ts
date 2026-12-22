import { BadRequestException, NotFoundException } from "@nestjs/common";
import { rial } from "../../common/money.js";
import { normalizePhone, toSearchText, toSlug } from "../../common/persian.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { Db } from "../../prisma/prisma.service.js";
import {
  ApplicationPatch,
  ApplicationRecord,
  ArticleRecord,
  AuditRecord,
  CategoryRecord,
  CustomerInput,
  CustomerRecord,
  DiagnosticRecord,
  ExpenseRecord,
  IntegrationPatch,
  IntegrationRecord,
  MessageInput,
  MovementInput,
  MovementRecord,
  OrderPatch,
  OrderRecord,
  PackRecord,
  ProductRecord,
  ReturnPatch,
  ReturnRecord,
  StaffInput,
  StaffRecord,
  TicketPatch,
  TicketRecord,
  TransactionInput,
  TransactionRecord,
  VehicleRecord,
} from "../records.dto.js";
import { resource, type WriteContext } from "./resource.js";

const now = () => new Date();

async function slugFor(
  find: (slug: string) => Promise<unknown>,
  baseRaw: string,
  fallback: string,
): Promise<string> {
  const base = (toSlug(baseRaw) || fallback).slice(0, 80);
  let slug = base;
  let n = 1;
  while (await find(slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

async function ensureBrand(db: Db, name: string) {
  const trimmed = name.trim();
  const existing = await db.brand.findFirst({ where: { name: trimmed } });
  if (existing) return existing;
  const slug = await slugFor(
    async (s) => db.brand.findUnique({ where: { slug: s }, select: { id: true } }),
    trimmed,
    "brand",
  );
  return db.brand.create({ data: { slug, name: trimmed } });
}

async function storeDataUrl(ctx: WriteContext, url: string): Promise<string> {
  if (!url) return url;
  if (url.startsWith("data:")) return ctx.media.store(ctx.db, url);
  return url;
}

async function searchTextFor(
  db: Db,
  parts: {
    name: string;
    brandName: string;
    categoryName: string;
    parentCategoryName?: string | null;
    vehicleIds: string[];
    sku: string;
    partNumber: string;
    oemCodes: string[];
    barcode: string;
  },
): Promise<string> {
  const vehicles = parts.vehicleIds.length
    ? await db.vehicle.findMany({ where: { id: { in: parts.vehicleIds } } })
    : [];
  return toSearchText(
    [
      parts.name,
      parts.brandName,
      parts.categoryName,
      parts.parentCategoryName ?? "",
      ...vehicles.map((v) => `${v.make} ${v.model} ${v.trim}`),
      parts.sku,
      parts.partNumber,
      ...parts.oemCodes,
      parts.barcode,
    ].join(" "),
  );
}

const productInclude = {
  brand: true,
  category: true,
  units: { where: { archivedAt: null }, orderBy: [{ isBase: "desc" as const }, { sortOrder: "asc" as const }] },
  media: { orderBy: { sortOrder: "asc" as const } },
  fitments: { include: { vehicle: true } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toProductRecord(row: ProductRow): ProductRecord {
  const base = row.units.find((u) => u.isBase) ?? row.units[0];
  const saleUnits = row.units.filter((u) => !u.isBase);
  return {
    id: row.id,
    name: row.name,
    brand: row.brand.name,
    categoryId: row.categoryId,
    sku: row.sku,
    partNumber: row.partNumber,
    oemCodes: row.oemCodes,
    barcode: row.barcode,
    retailPrice: base ? rial(base.retailPrice) : 0,
    wholesalePrice: base ? rial(base.wholesalePrice) : 0,
    purchasePrice: rial(row.purchasePrice),
    retailStock: base?.retailStock ?? 0,
    wholesaleStock: base?.wholesaleStock ?? 0,
    saleUnits: saleUnits.map((u) => ({
      id: u.id,
      name: u.name,
      perUnit: u.perUnit,
      retailPrice: rial(u.retailPrice),
      wholesalePrice: rial(u.wholesalePrice),
      retailStock: u.retailStock,
      wholesaleStock: u.wholesaleStock,
    })),
    lowStockThreshold: row.lowStockThreshold,
    status: row.status,
    condition: row.condition,
    warranty: row.warranty,
    vehicleIds: row.fitments.map((f) => f.vehicleId),
    images: row.media.filter((m) => m.kind === "IMAGE").map((m) => m.url),
    videos: row.media.filter((m) => m.kind === "VIDEO").map((m) => m.url),
    hue: row.hue,
  } as ProductRecord;
}

async function productMedia(ctx: WriteContext, images: string[], videos: string[]) {
  const cleanImages = [...new Set(images.map((x) => x.trim()).filter(Boolean))];
  const cleanVideos = [...new Set(videos.map((x) => x.trim()).filter(Boolean))];
  const storedImages: string[] = [];
  for (const url of cleanImages) storedImages.push(await ctx.media.store(ctx.db, url));
  const storedVideos: string[] = [];
  for (const url of cleanVideos) storedVideos.push(await ctx.media.store(ctx.db, url));
  return { storedImages, storedVideos };
}

async function upsertBaseUnit(db: Db, productId: string, data: ProductRecord) {
  const base = await db.productUnit.findFirst({
    where: { productId, isBase: true, archivedAt: null },
  });
  const fields = {
    retailPrice: BigInt(data.retailPrice),
    wholesalePrice: BigInt(data.wholesalePrice),
    retailStock: data.retailStock,
    wholesaleStock: data.wholesaleStock,
  };
  if (base) return db.productUnit.update({ where: { id: base.id }, data: fields });
  return db.productUnit.create({
    data: { productId, name: "عدد", perUnit: 1, isBase: true, ...fields },
  });
}

async function replaceSaleUnits(db: Db, productId: string, data: ProductRecord) {
  const existing = await db.productUnit.findMany({
    where: { productId, isBase: false, archivedAt: null },
  });
  const byId = new Map(existing.map((u) => [u.id, u]));
  const kept = new Set<string>();
  let order = 0;
  for (const unit of data.saleUnits) {
    order += 1;
    const fields = {
      name: unit.name,
      perUnit: unit.perUnit,
      retailPrice: BigInt(unit.retailPrice),
      wholesalePrice: BigInt(unit.wholesalePrice),
      retailStock: unit.retailStock,
      wholesaleStock: unit.wholesaleStock,
      sortOrder: order,
    };
    const current = byId.get(unit.id);
    if (current) {
      kept.add(current.id);
      await db.productUnit.update({ where: { id: current.id }, data: fields });
    } else {
      const clash = await db.productUnit.findUnique({ where: { id: unit.id }, select: { id: true } });
      await db.productUnit.create({
        data: { productId, ...(clash ? {} : { id: unit.id }), ...fields },
      });
    }
  }
  const stale = existing.filter((u) => !kept.has(u.id)).map((u) => u.id);
  if (stale.length) {
    await db.productUnit.updateMany({ where: { id: { in: stale } }, data: { archivedAt: now() } });
  }
}

export const productsResource = resource<ProductRecord, ProductRecord, ProductRecord>({
  label: "محصول",
  readableBy: ["PRODUCTS"],
  writableBy: ["PRODUCTS"],
  affectsStorefront: true,
  audit: (row) => ({
    "قیمت خرده (ریال)": row.retailPrice,
    "قیمت عمده (ریال)": row.wholesalePrice,
    "قیمت خرید (ریال)": row.purchasePrice,
    "موجودی خرده": row.retailStock,
    "موجودی عمده": row.wholesaleStock,
    وضعیت: row.status,
  }),
  async list(db, id) {
    const rows = await db.product.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      include: productInclude,
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toProductRecord);
  },
  create: {
    input: ProductRecord,
    async run(ctx, data) {
      const { db } = ctx;
      const category = await db.category.findUnique({ where: { id: data.categoryId } });
      if (!category) throw new BadRequestException("دسته‌بندی انتخاب‌شده پیدا نشد.");
      const brand = await ensureBrand(db, data.brand);
      const parent = category.parentId
        ? await db.category.findUnique({ where: { id: category.parentId } })
        : null;
      const { storedImages, storedVideos } = await productMedia(ctx, data.images, data.videos);
      const slug = await slugFor(
        async (s) => db.product.findUnique({ where: { slug: s }, select: { id: true } }),
        data.name,
        data.sku || data.id.slice(0, 8),
      );
      const searchText = await searchTextFor(db, {
        name: data.name,
        brandName: brand.name,
        categoryName: category.name,
        parentCategoryName: parent?.name,
        vehicleIds: data.vehicleIds,
        sku: data.sku,
        partNumber: data.partNumber,
        oemCodes: data.oemCodes,
        barcode: data.barcode,
      });
      await db.product.create({
        data: {
          id: data.id,
          slug,
          name: data.name,
          brandId: brand.id,
          categoryId: data.categoryId,
          sku: data.sku,
          partNumber: data.partNumber,
          oemCodes: data.oemCodes,
          barcode: data.barcode,
          condition: data.condition,
          warranty: data.warranty,
          status: data.status,
          lowStockThreshold: data.lowStockThreshold,
          purchasePrice: BigInt(data.purchasePrice),
          hue: data.hue,
          searchText,
          units: {
            create: [
              {
                name: "عدد",
                perUnit: 1,
                isBase: true,
                retailPrice: BigInt(data.retailPrice),
                wholesalePrice: BigInt(data.wholesalePrice),
                retailStock: data.retailStock,
                wholesaleStock: data.wholesaleStock,
                sortOrder: 0,
              },
              ...data.saleUnits.map((u, i) => ({
                name: u.name,
                perUnit: u.perUnit,
                retailPrice: BigInt(u.retailPrice),
                wholesalePrice: BigInt(u.wholesalePrice),
                retailStock: u.retailStock,
                wholesaleStock: u.wholesaleStock,
                sortOrder: i + 1,
              })),
            ],
          },
          fitments: {
            create: [...new Set(data.vehicleIds)].map((vehicleId) => ({ vehicleId })),
          },
          media: {
            create: [
              ...storedImages.map((url, i) => ({ kind: "IMAGE" as const, url, sortOrder: i })),
              ...storedVideos.map((url, i) => ({ kind: "VIDEO" as const, url, sortOrder: i })),
            ],
          },
        },
      });
      return data.id;
    },
  },
  update: {
    input: ProductRecord,
    async run(ctx, id, patch) {
      const { db } = ctx;
      const existing = await db.product.findUnique({
        where: { id },
        include: { ...productInclude, category: { include: { parent: true } } },
      });
      if (!existing || existing.archivedAt) throw new NotFoundException("این محصول پیدا نشد.");
      const brand = patch.brand ? await ensureBrand(db, patch.brand) : null;
      const categoryId = patch.categoryId ?? existing.categoryId;
      const category = await db.category.findUnique({
        where: { id: categoryId },
        include: { parent: true },
      });
      if (!category) throw new BadRequestException("دسته‌بندی انتخاب‌شده پیدا نشد.");
      const vehicleIds = patch.vehicleIds ?? existing.fitments.map((f) => f.vehicleId);
      const media =
        patch.images !== undefined || patch.videos !== undefined
          ? await productMedia(ctx, patch.images ?? [], patch.videos ?? [])
          : null;
      const searchText = await searchTextFor(db, {
        name: patch.name ?? existing.name,
        brandName: brand?.name ?? existing.brand.name,
        categoryName: category.name,
        parentCategoryName: category.parent?.name,
        vehicleIds,
        sku: patch.sku ?? existing.sku,
        partNumber: patch.partNumber ?? existing.partNumber,
        oemCodes: patch.oemCodes ?? existing.oemCodes,
        barcode: patch.barcode ?? existing.barcode,
      });
      await db.product.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name }),
          ...(brand && { brandId: brand.id }),
          categoryId,
          ...(patch.sku !== undefined && { sku: patch.sku }),
          ...(patch.partNumber !== undefined && { partNumber: patch.partNumber }),
          ...(patch.oemCodes !== undefined && { oemCodes: patch.oemCodes }),
          ...(patch.barcode !== undefined && { barcode: patch.barcode }),
          ...(patch.condition !== undefined && { condition: patch.condition }),
          ...(patch.warranty !== undefined && { warranty: patch.warranty }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.lowStockThreshold !== undefined && { lowStockThreshold: patch.lowStockThreshold }),
          ...(patch.purchasePrice !== undefined && { purchasePrice: BigInt(patch.purchasePrice) }),
          ...(patch.hue !== undefined && { hue: patch.hue }),
          searchText,
        },
      });
      if (patch.retailPrice !== undefined || patch.wholesalePrice !== undefined || patch.retailStock !== undefined || patch.wholesaleStock !== undefined) {
        const baseRecord = {
          retailPrice: patch.retailPrice ?? rial(existing.units.find((u) => u.isBase)?.retailPrice ?? 0n),
          wholesalePrice: patch.wholesalePrice ?? rial(existing.units.find((u) => u.isBase)?.wholesalePrice ?? 0n),
          retailStock: patch.retailStock ?? existing.units.find((u) => u.isBase)?.retailStock ?? 0,
          wholesaleStock: patch.wholesaleStock ?? existing.units.find((u) => u.isBase)?.wholesaleStock ?? 0,
        } as ProductRecord;
        await upsertBaseUnit(db, id, baseRecord);
      }
      if (patch.saleUnits !== undefined) {
        await replaceSaleUnits(db, id, patch as ProductRecord);
      }
      if (patch.vehicleIds !== undefined) {
        await db.productFitment.deleteMany({ where: { productId: id } });
        if (vehicleIds.length) {
          await db.productFitment.createMany({
            data: [...new Set(vehicleIds)].map((vehicleId) => ({ productId: id, vehicleId })),
            skipDuplicates: true,
          });
        }
      }
      if (media) {
        await db.productMedia.deleteMany({ where: { productId: id } });
        if (media.storedImages.length || media.storedVideos.length) {
          await db.productMedia.createMany({
            data: [
              ...media.storedImages.map((url, i) => ({ productId: id, kind: "IMAGE" as const, url, sortOrder: i })),
              ...media.storedVideos.map((url, i) => ({ productId: id, kind: "VIDEO" as const, url, sortOrder: i })),
            ],
          });
        }
      }
      return id;
    },
  },
  async archive(ctx, id) {
    const row = await ctx.db.product.update({
      where: { id },
      data: { archivedAt: now(), status: "INACTIVE" },
    });
    return row.id;
  },
});

export const vehiclesResource = resource<VehicleRecord, VehicleRecord, VehicleRecord>({
  label: "خودرو",
  readableBy: ["PRODUCTS"],
  writableBy: ["PRODUCTS"],
  affectsStorefront: true,
  async list(db, id) {
    const rows = await db.vehicle.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((v) => ({
      id: v.id,
      make: v.make,
      model: v.model,
      trim: v.trim,
      years: v.years,
      engine: v.engine,
      gearbox: v.gearbox,
      specs: (v.specs ?? {}) as Record<string, string>,
    }));
  },
  create: {
    input: VehicleRecord,
    async run(ctx, data) {
      const slug = await slugFor(
        async (s) => ctx.db.vehicle.findUnique({ where: { slug: s }, select: { id: true } }),
        `${data.make} ${data.model} ${data.trim}`,
        data.id.slice(0, 8),
      );
      await ctx.db.vehicle.create({
        data: {
          id: data.id,
          slug,
          make: data.make,
          model: data.model,
          trim: data.trim,
          years: data.years,
          engine: data.engine,
          gearbox: data.gearbox,
          specs: data.specs as Prisma.InputJsonValue,
        },
      });
      return data.id;
    },
  },
  update: {
    input: VehicleRecord,
    async run(ctx, id, patch) {
      await ctx.db.vehicle.update({
        where: { id },
        data: {
          ...(patch.make !== undefined && { make: patch.make }),
          ...(patch.model !== undefined && { model: patch.model }),
          ...(patch.trim !== undefined && { trim: patch.trim }),
          ...(patch.years !== undefined && { years: patch.years }),
          ...(patch.engine !== undefined && { engine: patch.engine }),
          ...(patch.gearbox !== undefined && { gearbox: patch.gearbox }),
          ...(patch.specs !== undefined && { specs: patch.specs as Prisma.InputJsonValue }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.vehicle.update({ where: { id }, data: { archivedAt: now() } });
    return id;
  },
});

export const categoriesResource = resource<CategoryRecord, CategoryRecord, CategoryRecord>({
  label: "دسته‌بندی",
  readableBy: ["PRODUCTS"],
  writableBy: ["PRODUCTS"],
  affectsStorefront: true,
  async list(db, id) {
    const rows = await db.category.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      parentId: c.parentId,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
      hue: c.hue,
    }));
  },
  create: {
    input: CategoryRecord,
    async run(ctx, data) {
      if (data.parentId === data.id) throw new BadRequestException("دسته نمی‌تواند فرزند خودش باشد.");
      const slug = await slugFor(
        async (s) => ctx.db.category.findUnique({ where: { slug: s }, select: { id: true } }),
        data.name,
        data.id.slice(0, 8),
      );
      await ctx.db.category.create({
        data: {
          id: data.id,
          slug,
          name: data.name,
          parentId: data.parentId ?? null,
          sortOrder: data.sortOrder,
          isActive: data.isActive,
          hue: data.hue,
        },
      });
      return data.id;
    },
  },
  update: {
    input: CategoryRecord,
    async run(ctx, id, patch) {
      if (patch.parentId === id) throw new BadRequestException("دسته نمی‌تواند فرزند خودش باشد.");
      await ctx.db.category.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.parentId !== undefined && { parentId: patch.parentId }),
          ...(patch.sortOrder !== undefined && { sortOrder: patch.sortOrder }),
          ...(patch.isActive !== undefined && { isActive: patch.isActive }),
          ...(patch.hue !== undefined && { hue: patch.hue }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    const count = await ctx.db.product.count({ where: { categoryId: id, archivedAt: null } });
    if (count > 0) throw new BadRequestException("این دسته‌بندی محصول دارد و حذف نمی‌شود؛ اول محصولاتش را جابه‌جا کنید.");
    await ctx.db.category.update({ where: { id }, data: { archivedAt: now(), isActive: false } });
    return id;
  },
});

export const packsResource = resource<PackRecord, PackRecord, PackRecord>({
  label: "پک",
  readableBy: ["PRODUCTS"],
  writableBy: ["PRODUCTS"],
  async list(db, id) {
    const rows = await db.pack.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      items: p.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      price: rial(p.price),
      wholesalePrice: rial(p.wholesalePrice),
      isActive: p.isActive,
    }));
  },
  create: {
    input: PackRecord,
    async run(ctx, data) {
      await ctx.db.pack.create({
        data: {
          id: data.id,
          name: data.name,
          description: data.description,
          price: BigInt(data.price),
          wholesalePrice: BigInt(data.wholesalePrice),
          isActive: data.isActive,
          items: { create: data.items.map((i) => ({ productId: i.productId, quantity: i.quantity })) },
        },
      });
      return data.id;
    },
  },
  update: {
    input: PackRecord,
    async run(ctx, id, patch) {
      await ctx.db.pack.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.description !== undefined && { description: patch.description }),
          ...(patch.price !== undefined && { price: BigInt(patch.price) }),
          ...(patch.wholesalePrice !== undefined && { wholesalePrice: BigInt(patch.wholesalePrice) }),
          ...(patch.isActive !== undefined && { isActive: patch.isActive }),
        },
      });
      if (patch.items !== undefined) {
        await ctx.db.packItem.deleteMany({ where: { packId: id } });
        if (patch.items.length) {
          await ctx.db.packItem.createMany({
            data: patch.items.map((i) => ({ packId: id, productId: i.productId, quantity: i.quantity })),
          });
        }
      }
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.pack.update({ where: { id }, data: { archivedAt: now(), isActive: false } });
    return id;
  },
});

export const movementsResource = resource<MovementRecord, MovementInput, never>({
  label: "گردش موجودی",
  readableBy: ["PRODUCTS"],
  writableBy: ["PRODUCTS"],
  audit: (row) => ({ محصول: row.productLabel, "تغییر موجودی": row.delta }),
  async list(db, id) {
    const rows = await db.stockMovement.findMany({
      where: id ? { id } : {},
      orderBy: { createdAt: "desc" },
      take: id ? 1 : 200,
    });
    return rows.map((m) => ({
      id: m.id,
      title: m.title,
      productLabel: m.productLabel,
      delta: m.delta,
      unitLabel: m.unitLabel,
      warehouse: m.warehouse,
      reference: m.reference,
      createdAt: m.createdAt,
    }));
  },
  create: {
    input: MovementInput,
    async run(ctx, data) {
      await ctx.db.stockMovement.create({
        data: {
          id: data.id,
          title: data.title,
          productLabel: data.productLabel,
          delta: data.delta,
          unitLabel: data.unitLabel,
          warehouse: data.warehouse,
          reference: data.reference,
        },
      });
      return data.id;
    },
  },
});

export const ordersResource = resource<OrderRecord, never, OrderPatch>({
  label: "سفارش",
  readableBy: ["ORDERS"],
  writableBy: ["ORDERS"],
  audit: (row) => ({ وضعیت: row.status, حامل: row.carrier, "کد رهگیری": row.trackingCode }),
  async list(db, id) {
    const rows = await db.order.findMany({
      where: id ? { id } : {},
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        events: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: id ? 1 : 200,
    });
    return rows.map((o) => ({
      id: o.id,
      number: o.number,
      customerId: o.customerId,
      customerName: o.customerName,
      customerType: o.customerType,
      phone: o.phone,
      city: o.city,
      address: o.address,
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      itemsTotal: rial(o.itemsTotal),
      shippingCost: rial(o.shippingCost),
      carrier: o.carrier,
      trackingCode: o.trackingCode,
      createdAt: o.createdAt,
      items: o.items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        unitPrice: rial(i.unitPrice),
        unitLabel: i.unitLabel,
      })),
      events: o.events.map((e) => ({ label: e.label, createdAt: e.createdAt })),
    }));
  },
  update: {
    input: OrderPatch,
    async run(ctx, id, patch) {
      await ctx.db.order.update({
        where: { id },
        data: { status: patch.status, carrier: patch.carrier, trackingCode: patch.trackingCode },
      });
      if ((patch.appendEvents ?? []).length) {
        await ctx.db.orderEvent.createMany({
          data: (patch.appendEvents ?? []).map((label) => ({ orderId: id, label })),
        });
      }
      return id;
    },
  },
});

export const customersResource = resource<CustomerRecord, CustomerInput, CustomerInput>({
  label: "مشتری",
  readableBy: ["CUSTOMERS"],
  writableBy: ["CUSTOMERS", "WHOLESALE"],
  audit: (row) => ({ وضعیت: row.status, "تخفیف (درصد)": row.discountPercent }),
  async list(db, id) {
    const rows = await db.customer.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: { joinedAt: "desc" },
    });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      phone: c.phone,
      email: c.email,
      city: c.city,
      address: c.address,
      status: c.status,
      businessName: c.businessName,
      discountPercent: c.discountPercent,
      vehicles: c.vehicles,
      joinedAt: c.joinedAt,
    }));
  },
  create: {
    input: CustomerInput,
    async run(ctx, data) {
      await ctx.db.customer.create({
        data: {
          id: data.id,
          name: data.name,
          type: data.type,
          phone: normalizePhone(data.phone) ?? data.phone,
          email: data.email,
          city: data.city,
          address: data.address,
          status: data.status,
          businessName: data.businessName,
          discountPercent: data.discountPercent,
          vehicles: data.vehicles,
        },
      });
      return data.id;
    },
  },
  update: {
    input: CustomerInput,
    async run(ctx, id, patch) {
      await ctx.db.customer.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.type !== undefined && { type: patch.type }),
          ...(patch.phone !== undefined && { phone: normalizePhone(patch.phone) ?? patch.phone }),
          ...(patch.email !== undefined && { email: patch.email }),
          ...(patch.city !== undefined && { city: patch.city }),
          ...(patch.address !== undefined && { address: patch.address }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.businessName !== undefined && { businessName: patch.businessName }),
          ...(patch.discountPercent !== undefined && { discountPercent: patch.discountPercent }),
          ...(patch.vehicles !== undefined && { vehicles: patch.vehicles }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.customer.update({ where: { id }, data: { archivedAt: now(), status: "BLOCKED" } });
    return id;
  },
});

export const applicationsResource = resource<ApplicationRecord, never, ApplicationPatch>({
  label: "درخواست همکاری عمده",
  readableBy: ["WHOLESALE"],
  writableBy: ["WHOLESALE"],
  audit: (row) => ({ وضعیت: row.status }),
  async list(db, id) {
    const rows = await db.wholesaleApplication.findMany({
      where: id ? { id } : {},
      orderBy: { createdAt: "desc" },
    });
    return rows.map((a) => ({
      id: a.id,
      businessName: a.businessName,
      ownerName: a.ownerName,
      phone: a.phone,
      city: a.city,
      address: a.address,
      status: a.status,
      documents: a.documents,
      note: a.note,
      createdAt: a.createdAt,
    }));
  },
  update: {
    input: ApplicationPatch,
    async run(ctx, id, patch) {
      await ctx.db.wholesaleApplication.update({
        where: { id },
        data: { status: patch.status, note: patch.note },
      });
      return id;
    },
  },
});

export const transactionsResource = resource<TransactionRecord, TransactionInput, never>({
  label: "تراکنش",
  readableBy: ["FINANCE"],
  writableBy: ["FINANCE", "RETURNS"],
  audit: (row) => ({ مبلغ: row.amount, وضعیت: row.status, مرجع: row.reference }),
  async list(db, id) {
    const rows = await db.transaction.findMany({
      where: id ? { id } : {},
      orderBy: { createdAt: "desc" },
      take: id ? 1 : 200,
    });
    return rows.map((t) => ({
      id: t.id,
      kind: t.kind,
      gateway: t.gateway,
      orderNumber: t.orderNumber,
      customerName: t.customerName,
      amount: rial(t.amount),
      status: t.status,
      reference: t.reference,
      createdAt: t.createdAt,
    }));
  },
  create: {
    input: TransactionInput,
    async run(ctx, data) {
      await ctx.db.transaction.create({
        data: {
          id: data.id,
          kind: data.kind,
          gateway: data.gateway,
          orderNumber: data.orderNumber,
          customerName: data.customerName,
          amount: BigInt(data.amount),
          status: data.status,
          reference: data.reference,
        },
      });
      return data.id;
    },
  },
});

export const expensesResource = resource<ExpenseRecord, ExpenseRecord, ExpenseRecord>({
  label: "هزینه",
  readableBy: ["FINANCE"],
  writableBy: ["FINANCE"],
  audit: (row) => ({ مبلغ: row.amount, دسته: row.category }),
  async list(db, id) {
    const rows = await db.expense.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
    });
    return rows.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      amount: rial(e.amount),
      spentOn: e.spentOn.toISOString().slice(0, 10),
      note: e.note,
    }));
  },
  create: {
    input: ExpenseRecord,
    async run(ctx, data) {
      await ctx.db.expense.create({
        data: {
          id: data.id,
          title: data.title,
          category: data.category,
          amount: BigInt(data.amount),
          spentOn: new Date(`${data.spentOn}T12:00:00.000Z`),
          note: data.note,
        },
      });
      return data.id;
    },
  },
  update: {
    input: ExpenseRecord,
    async run(ctx, id, patch) {
      await ctx.db.expense.update({
        where: { id },
        data: {
          ...(patch.title !== undefined && { title: patch.title }),
          ...(patch.category !== undefined && { category: patch.category }),
          ...(patch.amount !== undefined && { amount: BigInt(patch.amount) }),
          ...(patch.spentOn !== undefined && { spentOn: new Date(`${patch.spentOn}T12:00:00.000Z`) }),
          ...(patch.note !== undefined && { note: patch.note }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.expense.update({ where: { id }, data: { archivedAt: now() } });
    return id;
  },
});

async function createMessages(
  ctx: WriteContext,
  kind: "ticket" | "return",
  parentId: string,
  messages: MessageInput[],
) {
  for (const m of messages) {
    const images: string[] = [];
    for (const url of m.images ?? []) images.push(await storeDataUrl(ctx, url));
    const data = { sender: m.sender, text: m.text, images };
    if (kind === "ticket") {
      await ctx.db.ticketMessage.create({ data: { ticketId: parentId, ...data } });
    } else {
      await ctx.db.returnMessage.create({ data: { returnId: parentId, ...data } });
    }
  }
}

export const ticketsResource = resource<TicketRecord, never, TicketPatch>({
  label: "تیکت",
  readableBy: ["SUPPORT"],
  writableBy: ["SUPPORT"],
  audit: (row) => ({ وضعیت: row.status, اولویت: row.priority }),
  async list(db, id) {
    const rows = await db.ticket.findMany({
      where: id ? { id } : {},
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((t) => ({
      id: t.id,
      subject: t.subject,
      customerName: t.customerName,
      phone: t.phone,
      priority: t.priority,
      status: t.status,
      orderNumber: t.orderNumber,
      attachments: t.attachments,
      createdAt: t.createdAt,
      messages: t.messages.map((m) => ({
        sender: m.sender,
        text: m.text,
        images: m.images,
        createdAt: m.createdAt,
      })),
    }));
  },
  update: {
    input: TicketPatch,
    async run(ctx, id, patch) {
      await ctx.db.ticket.update({
        where: { id },
        data: { priority: patch.priority, status: patch.status },
      });
      await createMessages(ctx, "ticket", id, patch.appendMessages ?? []);
      return id;
    },
  },
});

export const returnsResource = resource<ReturnRecord, never, ReturnPatch>({
  label: "درخواست مرجوعی",
  readableBy: ["RETURNS"],
  writableBy: ["RETURNS"],
  audit: (row) => ({ وضعیت: row.status, نتیجه: row.result, تعیین‌تکلیف: row.disposition }),
  async list(db, id) {
    const rows = await db.returnRequest.findMany({
      where: id ? { id } : {},
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      customerName: r.customerName,
      productName: r.productName,
      type: r.type,
      reason: r.reason,
      description: r.description,
      status: r.status,
      documents: r.documents,
      inspection: r.inspection,
      managerNote: r.managerNote,
      result: r.result,
      disposition: r.disposition,
      amount: rial(r.amount),
      createdAt: r.createdAt,
      messages: r.messages.map((m) => ({
        sender: m.sender,
        text: m.text,
        images: m.images,
        createdAt: m.createdAt,
      })),
    }));
  },
  update: {
    input: ReturnPatch,
    async run(ctx, id, patch) {
      const documents: string[] = [];
      for (const url of patch.documents ?? []) documents.push(await storeDataUrl(ctx, url));
      await ctx.db.returnRequest.update({
        where: { id },
        data: {
          status: patch.status,
          managerNote: patch.managerNote,
          result: patch.result,
          disposition: patch.disposition,
          inspection: patch.inspection,
          documents,
        },
      });
      await createMessages(ctx, "return", id, patch.appendMessages ?? []);
      return id;
    },
  },
});

export const articlesResource = resource<ArticleRecord, ArticleRecord, ArticleRecord>({
  label: "مقاله",
  readableBy: ["CONTENT"],
  writableBy: ["CONTENT"],
  audit: (row) => ({ وضعیت: row.status }),
  async list(db, id) {
    const rows = await db.article.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: { publishedOn: "desc" },
    });
    return rows.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      excerpt: a.excerpt,
      body: a.body,
      imageUrl: a.imageUrl,
      author: a.author,
      status: a.status,
      isFeatured: a.isFeatured,
      readMinutes: a.readMinutes,
      publishedOn: a.publishedOn.toISOString().slice(0, 10),
    }));
  },
  create: {
    input: ArticleRecord,
    async run(ctx, data) {
      await ctx.db.article.create({
        data: {
          id: data.id,
          title: data.title,
          category: data.category,
          excerpt: data.excerpt,
          body: data.body,
          imageUrl: await storeDataUrl(ctx, data.imageUrl),
          author: data.author,
          status: data.status,
          isFeatured: data.isFeatured,
          readMinutes: data.readMinutes,
          publishedOn: new Date(`${data.publishedOn}T12:00:00.000Z`),
        },
      });
      return data.id;
    },
  },
  update: {
    input: ArticleRecord,
    async run(ctx, id, patch) {
      await ctx.db.article.update({
        where: { id },
        data: {
          ...(patch.title !== undefined && { title: patch.title }),
          ...(patch.category !== undefined && { category: patch.category }),
          ...(patch.excerpt !== undefined && { excerpt: patch.excerpt }),
          ...(patch.body !== undefined && { body: patch.body }),
          ...(patch.imageUrl !== undefined && { imageUrl: await storeDataUrl(ctx, patch.imageUrl) }),
          ...(patch.author !== undefined && { author: patch.author }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.isFeatured !== undefined && { isFeatured: patch.isFeatured }),
          ...(patch.readMinutes !== undefined && { readMinutes: patch.readMinutes }),
          ...(patch.publishedOn !== undefined && { publishedOn: new Date(`${patch.publishedOn}T12:00:00.000Z`) }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.article.update({ where: { id }, data: { archivedAt: now() } });
    return id;
  },
});

export const diagnosticsResource = resource<DiagnosticRecord, DiagnosticRecord, DiagnosticRecord>({
  label: "راهنمای عیب‌یابی",
  readableBy: ["CONTENT"],
  writableBy: ["CONTENT"],
  async list(db, id) {
    const rows = await db.diagnosticGuide.findMany({
      where: { archivedAt: null, ...(id ? { id } : {}) },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((d) => ({
      id: d.id,
      symptom: d.symptom,
      description: d.description,
      isActive: d.isActive,
      startId: d.startId,
      questions: d.questions as unknown as Record<string, unknown>[],
      diagnoses: d.diagnoses as unknown as Record<string, unknown>[],
    }));
  },
  create: {
    input: DiagnosticRecord,
    async run(ctx, data) {
      assertDiagnosticShape(data);
      await ctx.db.diagnosticGuide.create({
        data: {
          id: data.id,
          symptom: data.symptom,
          description: data.description,
          isActive: data.isActive,
          startId: data.startId,
          questions: data.questions as Prisma.InputJsonValue,
          diagnoses: data.diagnoses as Prisma.InputJsonValue,
        },
      });
      return data.id;
    },
  },
  update: {
    input: DiagnosticRecord,
    async run(ctx, id, patch) {
      if (patch.questions !== undefined || patch.diagnoses !== undefined || patch.startId !== undefined) {
        assertDiagnosticShape(patch as DiagnosticRecord);
      }
      await ctx.db.diagnosticGuide.update({
        where: { id },
        data: {
          ...(patch.symptom !== undefined && { symptom: patch.symptom }),
          ...(patch.description !== undefined && { description: patch.description }),
          ...(patch.isActive !== undefined && { isActive: patch.isActive }),
          ...(patch.startId !== undefined && { startId: patch.startId }),
          ...(patch.questions !== undefined && { questions: patch.questions as Prisma.InputJsonValue }),
          ...(patch.diagnoses !== undefined && { diagnoses: patch.diagnoses as Prisma.InputJsonValue }),
        },
      });
      return id;
    },
  },
  async archive(ctx, id) {
    await ctx.db.diagnosticGuide.update({ where: { id }, data: { archivedAt: now() } });
    return id;
  },
});

function assertDiagnosticShape(data: Partial<DiagnosticRecord>) {
  const questions = data.questions ?? [];
  const diagnoses = data.diagnoses ?? [];
  const qIds = new Set(questions.map((q) => String(q.id ?? "")));
  if (data.startId && !qIds.has(data.startId)) {
    throw new BadRequestException("سؤال شروع راهنما در ساختار راهنما وجود ندارد.");
  }
  const dIds = new Set(diagnoses.map((d) => String(d.id ?? "")));
  for (const q of questions) {
    const options = Array.isArray(q.options) ? q.options : [];
    for (const opt of options as Record<string, unknown>[]) {
      const next = opt.next ? String(opt.next) : "";
      const diagnosisId = opt.diagnosisId ? String(opt.diagnosisId) : "";
      if (next && !qIds.has(next)) throw new BadRequestException("یکی از گزینه‌ها به سؤال ناموجود وصل است.");
      if (diagnosisId && !dIds.has(diagnosisId)) {
        throw new BadRequestException("یکی از گزینه‌ها به تشخیص ناموجود وصل است.");
      }
    }
  }
}

export const staffResource = resource<StaffRecord, StaffInput, StaffInput>({
  label: "کارمند",
  readableBy: ["SETTINGS"],
  writableBy: ["SETTINGS"],
  audit: (row) => ({ نقش: row.role, وضعیت: row.status, "ورود دومرحله‌ای": row.totpEnabled ? "فعال" : "غیرفعال" }),
  async list(db, id) {
    const rows = await db.staffUser.findMany({
      where: id ? { id } : {},
      orderBy: { createdAt: "asc" },
    });
    return rows.map((s) => ({
      id: s.id,
      name: s.name,
      role: s.role,
      phone: s.phone,
      status: s.status,
      totpEnabled: s.totpEnabled,
      lastLoginAt: s.lastLoginAt,
      hasPassword: Boolean(s.passwordHash),
    }));
  },
  create: {
    input: StaffInput,
    async run(ctx, data) {
      const phone = normalizePhone(data.phone) ?? data.phone;
      const existing = await ctx.db.staffUser.findUnique({ where: { phone } });
      if (existing) {
        // شماره یکتا است؛ اگر از قبل بود همان رکورد را برمی‌گردانیم تا پنل دچار خطای تکراری نشود.
        return existing.id;
      }
      await ctx.db.staffUser.create({
        data: {
          id: data.id,
          name: data.name,
          role: data.role,
          phone,
          status: data.status,
          totpEnabled: data.totpEnabled,
        },
      });
      return data.id;
    },
  },
  update: {
    input: StaffInput,
    async run(ctx, id, patch) {
      await ctx.db.staffUser.update({
        where: { id },
        data: {
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.role !== undefined && { role: patch.role }),
          ...(patch.phone !== undefined && { phone: normalizePhone(patch.phone) ?? patch.phone }),
          ...(patch.status !== undefined && { status: patch.status }),
          ...(patch.totpEnabled !== undefined && { totpEnabled: patch.totpEnabled }),
        },
      });
      return id;
    },
  },
});

export const integrationsResource = resource<IntegrationRecord, never, IntegrationPatch>({
  label: "یکپارچه‌سازی",
  readableBy: ["SETTINGS"],
  writableBy: ["SETTINGS"],
  audit: (row) => ({ وضعیت: row.status, جزئیات: row.detail }),
  async list(db, id) {
    const rows = await db.integration.findMany({
      where: id ? { id } : {},
      orderBy: { sortOrder: "asc" },
    });
    return rows.map((i) => ({
      id: i.id,
      name: i.name,
      description: i.description,
      status: i.status,
      detail: i.detail,
    }));
  },
  update: {
    input: IntegrationPatch,
    async run(ctx, id, patch) {
      await ctx.db.integration.update({ where: { id }, data: { status: patch.status, detail: patch.detail } });
      return id;
    },
  },
});

export const auditResource = resource<AuditRecord, never, never>({
  label: "رکورد ممیزی",
  readableBy: ["SETTINGS"],
  writableBy: [],
  async list(db, id) {
    const rows = await db.auditLog.findMany({
      where: id ? { id } : {},
      orderBy: { createdAt: "desc" },
      take: id ? 1 : 300,
    });
    return rows.map((a) => ({
      id: a.id,
      actor: a.actor,
      action: a.action,
      entity: a.entity,
      level: a.level,
      details: a.details,
      changes: Array.isArray(a.diff) ? (a.diff as unknown as AuditRecord["changes"]) : [],
      ip: a.ip,
      device: a.device,
      createdAt: a.createdAt,
    }));
  },
});

export const RESOURCES = {
  products: productsResource,
  vehicles: vehiclesResource,
  categories: categoriesResource,
  packs: packsResource,
  movements: movementsResource,
  orders: ordersResource,
  customers: customersResource,
  wholesaleApps: applicationsResource,
  transactions: transactionsResource,
  expenses: expensesResource,
  tickets: ticketsResource,
  returns: returnsResource,
  articles: articlesResource,
  diagnostics: diagnosticsResource,
  staff: staffResource,
  integrations: integrationsResource,
  audit: auditResource,
} as const;

export type ResourceKey = keyof typeof RESOURCES;
