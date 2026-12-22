import { Injectable, NotFoundException } from "@nestjs/common";
import { rial } from "../common/money.js";
import { toSearchText } from "../common/persian.js";
import { Prisma } from "../generated/prisma/client.js";
import { type Db, PrismaService } from "../prisma/prisma.service.js";
import type {
  BrandDto,
  CategoryDto,
  ProductDetailDto,
  ProductDto,
  ProductPageDto,
  ProductQueryDto,
  ProductSort,
  SaleUnitDto,
  SearchResultDto,
  VehicleDto,
} from "./catalog.dto.js";

const productInclude = {
  brand: true,
  category: true,
  units: { where: { archivedAt: null }, orderBy: [{ isBase: "desc" }, { sortOrder: "asc" }] },
  media: { orderBy: { sortOrder: "asc" } },
  fitments: {
    where: { vehicle: { archivedAt: null } },
    include: { vehicle: true },
    orderBy: { vehicle: { createdAt: "asc" } },
  },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** قطعه‌ای که مشتری می‌بیند: فعال، حذف‌نشده و در دسته‌ی فعال */
const visible = Prisma.sql`p."status" = 'ACTIVE' AND p."archivedAt" IS NULL AND c."isActive" AND c."archivedAt" IS NULL`;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(query: ProductQueryDto): Promise<ProductPageDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    const filters: Prisma.Sql[] = [visible];

    if (query.category) {
      filters.push(Prisma.sql`p."categoryId" IN (
        SELECT id FROM "Category" WHERE slug = ${query.category}
        UNION SELECT child.id FROM "Category" child JOIN "Category" parent ON parent.id = child."parentId" WHERE parent.slug = ${query.category}
      )`);
    }
    if (query.brand) filters.push(Prisma.sql`p."brandId" IN (SELECT id FROM "Brand" WHERE slug = ${query.brand})`);
    if (query.vehicle) {
      filters.push(Prisma.sql`EXISTS (
        SELECT 1 FROM "ProductFitment" f JOIN "Vehicle" v ON v.id = f."vehicleId"
        WHERE f."productId" = p.id AND v.slug = ${query.vehicle} AND v."archivedAt" IS NULL
      )`);
    }
    if (query.inStock) filters.push(Prisma.sql`stock.available`);

    const order: Prisma.Sql[] = [Prisma.sql`stock.available DESC`, this.orderBy(query.sort), Prisma.sql`p.id`];
    if (query.q?.trim()) {
      const tokens = toSearchText(query.q).split(" ").filter(Boolean).slice(0, 8);
      if (tokens.length === 0) return { items: [], total: 0, page, pageSize };
      for (const token of tokens) {
        // تا سه حرف فقط تطبیق دقیق؛ از چهار حرف به بالا غلط املایی هم پذیرفته می‌شود
        filters.push(
          token.length > 3
            ? Prisma.sql`(p."searchText" LIKE ${`%${token}%`} OR word_similarity(${token}, p."searchText") >= 0.5)`
            : Prisma.sql`p."searchText" LIKE ${`%${token}%`}`,
        );
      }
      const score = tokens.map(
        (t) => Prisma.sql`(CASE WHEN p."searchText" LIKE ${`%${t}%`} THEN 1 ELSE 0 END + word_similarity(${t}, p."searchText"))`,
      );
      order.unshift(Prisma.sql`(${Prisma.join(score, " + ")}) DESC`);
    }

    const rows = await this.prisma.$queryRaw<{ id: string; total: bigint }[]>`
      SELECT p.id, COUNT(*) OVER () AS total
      FROM "Product" p
      JOIN "Category" c ON c.id = p."categoryId"
      JOIN "ProductUnit" base ON base."productId" = p.id AND base."isBase"
      CROSS JOIN LATERAL (
        SELECT COALESCE(BOOL_OR(u."retailStock" > 0), FALSE) AS available
        FROM "ProductUnit" u WHERE u."productId" = p.id AND u."archivedAt" IS NULL
      ) stock
      LEFT JOIN LATERAL (
        SELECT SUM(oi.quantity) AS units
        FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId"
        WHERE oi."productId" = p.id AND o."status" NOT IN ('CANCELLED', 'EXPIRED')
      ) sold ON TRUE
      WHERE ${Prisma.join(filters, " AND ")}
      ORDER BY ${Prisma.join(order)}
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;

    return {
      items: await this.loadProducts(rows.map((r) => r.id)),
      total: Number(rows[0]?.total ?? 0),
      page,
      pageSize,
    };
  }

  private orderBy(sort: ProductSort = "bestselling"): Prisma.Sql {
    switch (sort) {
      case "newest":
        return Prisma.sql`p."createdAt" DESC`;
      case "price-asc":
        return Prisma.sql`base."retailPrice" ASC`;
      case "price-desc":
        return Prisma.sql`base."retailPrice" DESC`;
      case "bestselling":
        return Prisma.sql`COALESCE(sold.units, 0) DESC, p."createdAt" DESC`;
    }
  }

  private async loadProducts(ids: string[]): Promise<ProductDto[]> {
    const rows = await this.prisma.product.findMany({ where: { id: { in: ids } }, include: productInclude });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [toProductDto(row)] : [];
    });
  }

  async getProduct(slug: string): Promise<ProductDetailDto> {
    const row = await this.prisma.product.findFirst({
      where: { slug, status: "ACTIVE", archivedAt: null, category: { isActive: true, archivedAt: null } },
      include: productInclude,
    });
    if (!row) throw new NotFoundException("این قطعه پیدا نشد.");
    return {
      ...toProductDto(row),
      oemCodes: row.oemCodes,
      barcode: row.barcode,
      videos: row.media.filter((m) => m.kind === "VIDEO").map((m) => m.url),
    };
  }

  async search(q: string, vehicle?: string): Promise<SearchResultDto> {
    const tokens = toSearchText(q).split(" ").filter(Boolean);
    if (tokens.length === 0) return { products: [], total: 0, categories: [], vehicles: [] };
    const matches = (text: string) => tokens.every((t) => toSearchText(text).includes(t));

    const [found, fitting, categories, vehicles] = await Promise.all([
      this.listProducts({ q, pageSize: 6 }),
      vehicle ? this.listProducts({ q, vehicle, pageSize: 6 }) : null,
      this.prisma.category.findMany({ where: { isActive: true, archivedAt: null }, orderBy: { sortOrder: "asc" } }),
      this.prisma.vehicle.findMany({ where: { archivedAt: null }, orderBy: { createdAt: "asc" } }),
    ]);
    const first = fitting?.items ?? [];
    const firstSlugs = new Set(first.map((p) => p.slug));
    return {
      products: [...first, ...found.items.filter((p) => !firstSlugs.has(p.slug))].slice(0, 6),
      total: found.total,
      categories: categories.filter((c) => matches(c.name)).slice(0, 3).map(({ slug, name }) => ({ slug, name })),
      vehicles: vehicles
        .filter((v) => matches(`${v.make} ${v.model} ${v.trim}`))
        .slice(0, 3)
        .map((v) => ({ slug: v.slug, title: vehicleTitle(v) })),
    };
  }

  async listCategories(): Promise<CategoryDto[]> {
    const [categories, counts] = await Promise.all([
      this.prisma.category.findMany({
        where: { isActive: true, archivedAt: null },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      this.prisma.product.groupBy({
        by: ["categoryId"],
        where: { status: "ACTIVE", archivedAt: null },
        _count: true,
      }),
    ]);
    const own = new Map(counts.map((c) => [c.categoryId, c._count]));
    const build = (parentId: string | null): CategoryDto[] =>
      categories
        .filter((c) => c.parentId === parentId)
        .map((c) => {
          const children = build(c.id);
          return {
            slug: c.slug,
            name: c.name,
            imageUrl: c.imageUrl,
            productCount: (own.get(c.id) ?? 0) + children.reduce((sum, child) => sum + child.productCount, 0),
            children,
          };
        });
    return build(null);
  }

  async listBrands(): Promise<BrandDto[]> {
    const brands = await this.prisma.brand.findMany({
      include: {
        _count: {
          select: {
            products: { where: { status: "ACTIVE", archivedAt: null, category: { isActive: true, archivedAt: null } } },
          },
        },
      },
      orderBy: { name: "asc" },
    });
    return brands
      .filter((b) => b._count.products > 0)
      .map((b) => ({ slug: b.slug, name: b.name, productCount: b._count.products }));
  }

  async listVehicles(): Promise<VehicleDto[]> {
    const vehicles = await this.prisma.vehicle.findMany({
      where: { archivedAt: null },
      include: {
        _count: {
          select: {
            fitments: {
              where: { product: { status: "ACTIVE", archivedAt: null, category: { isActive: true, archivedAt: null } } },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    return vehicles.map((v) => ({
      slug: v.slug,
      make: v.make,
      model: v.model,
      trim: v.trim,
      years: v.years,
      engine: v.engine,
      productCount: v._count.fitments,
    }));
  }
}

export function vehicleTitle(v: { make: string; model: string }): string {
  return `${v.make} ${v.model}`;
}

export function unitAvailability(
  unit: { retailStock: number; isBase: boolean },
  lowStockThreshold: number,
): Pick<SaleUnitDto, "availability" | "remaining"> {
  if (unit.retailStock <= 0) return { availability: "out", remaining: null };
  const threshold = unit.isBase ? lowStockThreshold : 3;
  return unit.retailStock <= threshold
    ? { availability: "low", remaining: unit.retailStock }
    : { availability: "in", remaining: null };
}

/** فقط فیلدهای عمومی؛ قیمت عمده، قیمت خرید و موجودی دقیق اینجا نوشته نمی‌شوند. */
export function toProductDto(row: ProductRow): ProductDto {
  return {
    slug: row.slug,
    name: row.name,
    brand: { slug: row.brand.slug, name: row.brand.name },
    category: { slug: row.category.slug, name: row.category.name },
    sku: row.sku,
    partNumber: row.partNumber,
    condition: row.condition,
    warranty: row.warranty,
    images: row.media.filter((m) => m.kind === "IMAGE").map((m) => m.url),
    vehicles: row.fitments.map((f) => ({ slug: f.vehicle.slug, title: vehicleTitle(f.vehicle) })),
    units: row.units.map((u) => ({
      id: u.id,
      name: u.name,
      perUnit: u.perUnit,
      price: rial(u.retailPrice),
      ...unitAvailability(u, row.lowStockThreshold),
    })),
  };
}

/** ستون searchText محصول‌ها را از نو می‌سازد؛ بعد از هر تغییر نام، برند، دسته، کد یا خودرو صدا زده می‌شود. */
export async function rebuildSearchText(db: Db, where: Prisma.ProductWhereInput): Promise<void> {
  const products = await db.product.findMany({
    where,
    include: { brand: true, category: { include: { parent: true } }, fitments: { include: { vehicle: true } } },
  });
  for (const p of products) {
    const text = [
      p.name,
      p.brand.name,
      p.category.name,
      p.category.parent?.name ?? "",
      ...p.fitments.map((f) => `${vehicleTitle(f.vehicle)} ${f.vehicle.trim}`),
      p.sku,
      p.partNumber,
      ...p.oemCodes,
      p.barcode,
    ].join(" ");
    await db.product.update({ where: { id: p.id }, data: { searchText: toSearchText(text) } });
  }
}
