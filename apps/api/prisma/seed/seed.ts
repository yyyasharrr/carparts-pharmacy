import { createHash, randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.js";
import { toLatinDigits, toSearchText, toSlug } from "../../src/common/persian.js";
import { seedData, type AdminData } from "../../../admin/src/lib/data.js";

try {
  process.loadEnvFile(new URL("../../.env", import.meta.url).pathname);
} catch {
  /* محیط اجرا */
}

const scryptAsync = promisify(scrypt) as unknown as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number },
  callback: (err: Error | null, key: Buffer) => void,
) => void;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await new Promise<Buffer>((resolve, reject) => {
    scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derived) => (err ? reject(err) : resolve(derived)));
  });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

function deterministicId(seed: string): string {
  const hex = createHash("sha256").update(seed).digest("hex").slice(0, 32).split("");
  hex[12] = "5";
  hex[16] = ["8", "9", "a", "b"][Number.parseInt(hex[16] ?? "8", 16) % 4] ?? "8";
  const h = hex.join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

const jalaliFmt = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function jalaliParts(date: Date): [number, number, number] {
  const parts = Object.fromEntries(jalaliFmt.formatToParts(date).map((p) => [p.type, p.value]));
  return [Number(parts.year), Number(parts.month), Number(parts.day)];
}

function jalaliToDate(jy: number, jm: number, jd: number, hour = 12, minute = 0): Date {
  // جست‌وجوی دودویی روی روزها با Intl؛ ساعت تهران (UTC+03:30) به UTC برمی‌گردد.
  let lo = Math.floor(Date.UTC(jy + 620, 0, 1) / 86_400_000);
  let hi = Math.floor(Date.UTC(jy + 627, 0, 1) / 86_400_000);
  const target: [number, number, number] = [jy, jm, jd];
  const cmp = (a: [number, number, number], b: [number, number, number]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const probe = new Date(mid * 86_400_000 + 12 * 3_600_000);
    if (cmp(jalaliParts(probe), target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return new Date(lo * 86_400_000 + (hour * 60 + minute - 210) * 60_000);
}

function parseRel(value: string | undefined): Date | null {
  if (!value || value === "هنوز وارد نشده" || value === "—") return null;
  const latin = toLatinDigits(value);
  const abs = /^(\d{4})\/(\d{2})\/(\d{2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(latin);
  if (abs) {
    return jalaliToDate(Number(abs[1]), Number(abs[2]), Number(abs[3]), Number(abs[4] ?? 12), Number(abs[5] ?? 0));
  }
  let days = 0;
  if (latin.includes("دیروز")) days = 1;
  const dayMatch = /(\d+)\s+روز/.exec(latin);
  if (dayMatch) days = Number(dayMatch[1]);
  const timeMatch = /(\d{1,2}):(\d{2})/.exec(latin);
  const [ty, tm, td] = jalaliParts(new Date());
  const base = jalaliToDate(ty, tm, td, timeMatch ? Number(timeMatch[1]) : 10, timeMatch ? Number(timeMatch[2]) : 0);
  return new Date(base.getTime() - days * 86_400_000);
}

const CATEGORY_ALIASES: Record<string, string> = {
  موتور: "موتور و تایمینگ",
  تعلیق: "تعلیق و جلوبندی",
};

const PRODUCT_IMAGES: Record<string, string> = {
  p1: "/products/brake-pads.webp",
  p2: "/products/brake-disc.webp",
  p3: "/products/spark-plugs.webp",
  p4: "/products/oil-filter.webp",
  p5: "/products/battery.webp",
};

async function main() {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD تنظیم نشده یا کوتاه‌تر از ۱۰ نویسه است. در apps/api/.env آن را بگذارید.");
  }
  const databaseUrl = process.env.DATABASE_URL ?? "";
  if (!databaseUrl) throw new Error("DATABASE_URL تنظیم نشده است.");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  const data: AdminData = seedData();
  const managerHash = await hashPassword(password);

  const uniqueSlug = async (
    findFirst: (slug: string) => Promise<unknown>,
    baseRaw: string,
    fallback: string,
  ): Promise<string> => {
    const base = (toSlug(baseRaw) || fallback).slice(0, 80);
    let slug = base;
    let n = 1;
    while (await findFirst(slug)) {
      n += 1;
      slug = `${base}-${n}`;
    }
    return slug;
  };

  await prisma.$transaction(
    async (tx) => {
      // دسته‌ها
      const categoryIdByName = new Map<string, string>();
      const categoryIdByPanelId = new Map<string, string>();
      for (const c of data.categories) {
        const id = deterministicId(`category:${c.id}`);
        categoryIdByPanelId.set(c.id, id);
        categoryIdByName.set(c.name, id);
      }
      for (const c of data.categories) {
        const id = categoryIdByPanelId.get(c.id)!;
        const parentId = c.parent === "—" ? null : (categoryIdByName.get(c.parent) ?? null);
        const slug = await uniqueSlug(
          async (s) => {
            const hit = await tx.category.findFirst({ where: { slug: s, NOT: { id } }, select: { id: true } });
            return hit;
          },
          c.name,
          c.id,
        );
        await tx.category.upsert({
          where: { id },
          create: { id, slug, name: c.name, parentId, sortOrder: c.order, isActive: c.active, hue: c.hue },
          update: { slug, name: c.name, parentId, sortOrder: c.order, isActive: c.active, hue: c.hue, archivedAt: null },
        });
      }

      // خودروها
      const vehicleIdByPanelId = new Map<string, string>();
      for (const v of data.vehicles) vehicleIdByPanelId.set(v.id, deterministicId(`vehicle:${v.id}`));
      for (const v of data.vehicles) {
        const id = vehicleIdByPanelId.get(v.id)!;
        const slug = await uniqueSlug(
          async (s) => tx.vehicle.findFirst({ where: { slug: s, NOT: { id } }, select: { id: true } }),
          `${v.brand} ${v.model} ${v.trim}`,
          v.id,
        );
        const specs: Record<string, string> = {};
        for (const [k, val] of Object.entries(v)) {
          if (!["id", "brand", "model", "trim", "year", "engine", "gearbox"].includes(k) && typeof val === "string" && val) {
            specs[k] = val;
          }
        }
        await tx.vehicle.upsert({
          where: { id },
          create: { id, slug, make: v.brand, model: v.model, trim: v.trim, years: v.year, engine: v.engine, gearbox: v.gearbox, specs },
          update: { slug, make: v.brand, model: v.model, trim: v.trim, years: v.year, engine: v.engine, gearbox: v.gearbox, specs, archivedAt: null },
        });
      }

      // محصولات
      const productIdByPanelId = new Map<string, string>();
      const productIdByName = new Map<string, string>();
      for (const p of data.products) {
        const id = deterministicId(`product:${p.id}`);
        productIdByPanelId.set(p.id, id);
        productIdByName.set(p.name, id);
      }
      for (const p of data.products) {
        const id = productIdByPanelId.get(p.id)!;
        let brand = await tx.brand.findFirst({ where: { name: p.brand } });
        if (!brand) {
          const slug = await uniqueSlug(
            async (s) => tx.brand.findFirst({ where: { slug: s }, select: { id: true } }),
            p.brand,
            "brand",
          );
          brand = await tx.brand.create({ data: { id: deterministicId(`brand:${p.brand}`), slug, name: p.brand } });
        }
        const categoryName = CATEGORY_ALIASES[p.category] ?? p.category;
        const categoryId = categoryIdByName.get(categoryName) ?? categoryIdByName.get(p.category);
        if (!categoryId) throw new Error(`دسته محصول ${p.id} پیدا نشد: ${p.category}`);
        const category = await tx.category.findUniqueOrThrow({ where: { id: categoryId }, include: { parent: true } });
        const slug = await uniqueSlug(
          async (s) => tx.product.findFirst({ where: { slug: s, NOT: { id } }, select: { id: true } }),
          p.name,
          p.sku,
        );
        const vehicles = (p.compatibleVehicleIds ?? []).flatMap((vid) => {
          const v = data.vehicles.find((x) => x.id === vid);
          return v ? [`${v.brand} ${v.model} ${v.trim}`] : [];
        });
        const searchText = toSearchText(
          [p.name, p.brand, category.name, category.parent?.name ?? "", ...vehicles, p.sku, p.partNumber, ...p.oem, p.barcode].join(" "),
        );
        const fields = {
          slug,
          name: p.name,
          brandId: brand.id,
          categoryId,
          sku: p.sku,
          partNumber: p.partNumber,
          oemCodes: p.oem,
          barcode: p.barcode,
          condition: p.condition === "استوک" ? ("USED" as const) : ("NEW" as const),
          warranty: p.warranty,
          status: p.status === "فعال" ? ("ACTIVE" as const) : ("INACTIVE" as const),
          lowStockThreshold: p.lowThreshold,
          purchasePrice: BigInt(p.purchasePrice),
          hue: p.hue,
          searchText,
          archivedAt: null,
        };
        await tx.product.upsert({ where: { id }, create: { id, ...fields }, update: fields });
        await tx.productUnit.deleteMany({ where: { productId: id } });
        await tx.productMedia.deleteMany({ where: { productId: id } });
        await tx.productFitment.deleteMany({ where: { productId: id } });
        await tx.productUnit.create({
          data: {
            id: deterministicId(`unit:${p.id}:base`),
            productId: id,
            name: "عدد",
            perUnit: 1,
            isBase: true,
            retailPrice: BigInt(p.retailPrice),
            wholesalePrice: BigInt(p.wholesalePrice),
            retailStock: p.stock,
            wholesaleStock: p.wholesaleStock ?? p.stock,
          },
        });
        for (const [i, u] of (p.saleUnits ?? []).entries()) {
          await tx.productUnit.create({
            data: {
              id: deterministicId(`unit:${u.id || `${p.id}:${i}`}`),
              productId: id,
              name: u.name,
              perUnit: u.perUnit,
              retailPrice: BigInt(u.retailPrice),
              wholesalePrice: BigInt(u.wholesalePrice),
              retailStock: u.stock,
              wholesaleStock: u.wholesaleStock ?? u.stock,
              sortOrder: i + 1,
            },
          });
        }
        const image = PRODUCT_IMAGES[p.id];
        if (image) await tx.productMedia.create({ data: { productId: id, kind: "IMAGE", url: image, sortOrder: 0 } });
        for (const vid of p.compatibleVehicleIds ?? []) {
          const vehicleId = vehicleIdByPanelId.get(vid);
          if (vehicleId) await tx.productFitment.create({ data: { productId: id, vehicleId } });
        }
      }

      // پک‌ها
      for (const pack of data.packs) {
        const id = deterministicId(`pack:${pack.id}`);
        await tx.pack.upsert({
          where: { id },
          create: {
            id,
            name: pack.name,
            description: pack.description,
            price: BigInt(pack.price),
            wholesalePrice: BigInt(pack.wholesalePrice),
            isActive: pack.active,
            items: {
              create: pack.items.flatMap((i) => {
                const productId = productIdByPanelId.get(i.productId);
                return productId ? [{ productId, quantity: i.qty }] : [];
              }),
            },
          },
          update: { name: pack.name, description: pack.description, price: BigInt(pack.price), wholesalePrice: BigInt(pack.wholesalePrice), isActive: pack.active, archivedAt: null },
        });
      }

      // گردش موجودی
      for (const m of data.movements) {
        const id = deterministicId(`movement:${m.id}`);
        const at = parseRel(m.date) ?? new Date();
        await tx.stockMovement.upsert({
          where: { id },
          create: {
            id,
            title: m.title,
            productLabel: m.productName,
            delta: m.delta,
            unitLabel: m.unit ?? "عدد",
            warehouse: m.warehouse,
            reference: m.ref,
            createdAt: at,
          },
          update: { title: m.title, productLabel: m.productName, delta: m.delta, unitLabel: m.unit ?? "عدد", warehouse: m.warehouse, reference: m.ref },
        });
      }

      // مشتری‌ها و سفارش‌ها
      const customerIdByPanelId = new Map<string, string>();
      for (const c of data.customers) {
        const id = deterministicId(`customer:${c.id}`);
        customerIdByPanelId.set(c.id, id);
        const fields = {
          name: c.name,
          type: c.type === "عمده" ? ("WHOLESALE" as const) : ("RETAIL" as const),
          phone: c.phone,
          email: c.email,
          city: c.city,
          address: c.address,
          status: c.status === "مسدود" ? ("BLOCKED" as const) : ("ACTIVE" as const),
          businessName: c.businessName,
          discountPercent: c.discountPercent,
          vehicles: c.vehicles,
          joinedAt: parseRel(c.joinedAt) ?? new Date(),
          archivedAt: null,
        };
        await tx.customer.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }
      const orderStatus = (s: string) =>
        ({
          جدید: "NEW",
          "در انتظار پرداخت": "AWAITING_PAYMENT",
          "آماده پردازش": "READY_TO_PROCESS",
          ارسال‌شده: "SHIPPED",
          تحویل‌شده: "DELIVERED",
          لغوشده: "CANCELLED",
        })[s] ?? "NEW";
      const paymentStatus = (s: string) =>
        s === "پرداخت‌شده" ? "PAID" : s === "بازپرداخت‌شده" ? "REFUNDED" : s.includes("ناموفق") ? "FAILED" : "PENDING";
      for (const o of data.orders) {
        const id = deterministicId(`order:${o.id}`);
        const fields = {
          number: o.number,
          customerId: customerIdByPanelId.get(o.customerId) ?? null,
          customerName: o.customerName,
          customerType: o.customerType === "عمده" ? ("WHOLESALE" as const) : ("RETAIL" as const),
          phone: o.phone,
          city: o.city,
          address: o.address,
          status: orderStatus(o.status) as never,
          paymentStatus: paymentStatus(o.paymentStatus) as never,
          paymentMethod: o.paymentMethod,
          itemsTotal: BigInt(o.total),
          shippingCost: BigInt(o.shippingCost),
          carrier: o.carrier,
          trackingCode: o.tracking,
          createdAt: parseRel(o.createdAt) ?? new Date(),
        };
        await tx.order.upsert({ where: { id }, create: { id, ...fields }, update: fields });
        await tx.orderItem.deleteMany({ where: { orderId: id } });
        await tx.orderEvent.deleteMany({ where: { orderId: id } });
        for (const [i, item] of o.items.entries()) {
          await tx.orderItem.create({
            data: {
              orderId: id,
              productId: productIdByName.get(item.name) ?? null,
              name: item.name,
              unitLabel: item.unit ?? "",
              quantity: item.qty,
              unitPrice: BigInt(item.price),
              sortOrder: i,
            },
          });
        }
        for (const h of o.history) {
          await tx.orderEvent.create({ data: { orderId: id, label: h.label, createdAt: parseRel(h.time) ?? fields.createdAt } });
        }
      }

      // تراکنش، هزینه
      for (const t of data.transactions) {
        const id = deterministicId(`transaction:${t.id}`);
        const fields = {
          kind: t.kind,
          gateway: t.gateway,
          orderNumber: t.orderNumber,
          customerName: t.customerName,
          amount: BigInt(t.amount),
          status: (t.status === "موفق" ? "SUCCEEDED" : t.status === "ناموفق" ? "FAILED" : "PENDING") as never,
          reference: t.ref,
          createdAt: parseRel(t.date) ?? new Date(),
        };
        await tx.transaction.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }
      for (const e of data.expenses) {
        const id = deterministicId(`expense:${e.id}`);
        const fields = {
          title: e.title,
          category: e.category,
          amount: BigInt(e.amount),
          spentOn: parseRel(e.date) ?? new Date(),
          note: e.note,
          archivedAt: null,
        };
        await tx.expense.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }

      // تیکت و مرجوعی
      const cleanImages = (images?: string[]) => (images ?? []).filter((u) => !u.startsWith("data:"));
      for (const t of data.tickets) {
        const id = deterministicId(`ticket:${t.id}`);
        const fields = {
          subject: t.subject,
          customerName: t.customerName,
          phone: t.phone,
          priority: (t.priority === "بالا" ? "HIGH" : t.priority === "کم" ? "LOW" : t.priority === "فوری" ? "URGENT" : "NORMAL") as never,
          status: (t.status === "جدید" ? "NEW" : t.status === "در حال بررسی" ? "IN_REVIEW" : t.status === "پاسخ‌داده‌شده" ? "ANSWERED" : "CLOSED") as never,
          orderNumber: t.orderNumber,
          attachments: t.attachments,
          createdAt: parseRel(t.createdAt) ?? new Date(),
        };
        await tx.ticket.upsert({ where: { id }, create: { id, ...fields }, update: fields });
        await tx.ticketMessage.deleteMany({ where: { ticketId: id } });
        for (const m of t.messages) {
          await tx.ticketMessage.create({
            data: {
              ticketId: id,
              sender: (m.from === "agent" ? "AGENT" : (m.from as string) === "internal" ? "INTERNAL" : "CUSTOMER") as never,
              text: m.text,
              images: cleanImages(m.images),
              createdAt: parseRel(m.time) ?? fields.createdAt,
            },
          });
        }
      }
      for (const r of data.returns) {
        const id = deterministicId(`return:${r.id}`);
        const fields = {
          orderNumber: r.orderNumber,
          customerName: r.customerName,
          productName: r.productName,
          type: (r.type === "گارانتی" ? "WARRANTY" : "RETURN") as never,
          reason: r.reason,
          description: r.description,
          status: (r.status === "جدید" ? "NEW" : r.status === "در انتظار بررسی" ? "IN_REVIEW" : r.status === "تأییدشده" ? "APPROVED" : r.status === "ردشده" ? "REJECTED" : r.status === "تکمیل‌شده" ? "COMPLETED" : "NEW") as never,
          documents: r.docs,
          inspection: r.inspection,
          managerNote: r.managerNote,
          result: r.result,
          disposition: r.disposition,
          amount: BigInt(r.amount),
          createdAt: parseRel(r.createdAt) ?? new Date(),
        };
        await tx.returnRequest.upsert({ where: { id }, create: { id, ...fields }, update: fields });
        await tx.returnMessage.deleteMany({ where: { returnId: id } });
        for (const m of r.messages ?? []) {
          await tx.returnMessage.create({
            data: {
              returnId: id,
              sender: (m.from === "agent" ? "AGENT" : (m.from as string) === "internal" ? "INTERNAL" : "CUSTOMER") as never,
              text: m.text,
              images: cleanImages(m.images),
              createdAt: parseRel(m.time) ?? fields.createdAt,
            },
          });
        }
      }

      // درخواست عمده
      for (const a of data.wholesaleApps) {
        const id = deterministicId(`application:${a.id}`);
        const fields = {
          businessName: a.businessName,
          ownerName: a.ownerName,
          phone: a.phone,
          city: a.city,
          address: a.address,
          status: (a.status === "جدید" ? "NEW" : a.status === "در حال بررسی" ? "IN_REVIEW" : a.status === "تأییدشده" ? "APPROVED" : "REJECTED") as never,
          documents: a.docs,
          note: a.note,
          createdAt: parseRel(a.submittedAt) ?? new Date(),
        };
        await tx.wholesaleApplication.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }

      // کارکنان و دسترسی‌ها
      const roleMap: Record<string, never> = {
        مدیرکل: "OWNER" as never,
        "مدیر فروش و سفارش": "SALES" as never,
        انباردار: "WAREHOUSE" as never,
        پشتیبان: "SUPPORT" as never,
        حسابدار: "ACCOUNTING" as never,
        "مدیر محتوا": "CONTENT" as never,
      };
      for (const s of data.staff) {
        const id = deterministicId(`staff:${s.id}`);
        const isManager = s.id === "s1";
        await tx.staffUser.upsert({
          where: { id },
          create: {
            id,
            name: s.name,
            role: roleMap[s.role] ?? ("SUPPORT" as never),
            phone: s.phone,
            status: s.status === "غیرفعال" ? "DISABLED" : "ACTIVE",
            passwordHash: isManager ? managerHash : null,
            totpEnabled: s.totp,
            lastLoginAt: parseRel(s.lastLogin),
          },
          update: {
            name: s.name,
            role: roleMap[s.role] ?? ("SUPPORT" as never),
            phone: s.phone,
            status: s.status === "غیرفعال" ? "DISABLED" : "ACTIVE",
            totpEnabled: s.totp,
            lastLoginAt: parseRel(s.lastLogin),
            ...(isManager ? { passwordHash: managerHash } : {}),
          },
        });
      }
      const matrix: Record<string, string[]> = {
        SALES: ["OVERVIEW", "PRODUCTS", "ORDERS", "RETURNS", "CUSTOMERS", "WHOLESALE"],
        WAREHOUSE: ["OVERVIEW", "PRODUCTS", "ORDERS", "RETURNS"],
        SUPPORT: ["OVERVIEW", "RETURNS", "SUPPORT", "CUSTOMERS"],
        ACCOUNTING: ["OVERVIEW", "ORDERS", "CUSTOMERS", "WHOLESALE", "FINANCE"],
        CONTENT: ["OVERVIEW", "CONTENT"],
      };
      await tx.rolePermission.deleteMany({ where: { role: { not: "OWNER" } } });
      await tx.rolePermission.createMany({
        data: Object.entries(matrix).flatMap(([role, sections]) =>
          sections.map((section) => ({ role: role as never, section: section as never })),
        ),
        skipDuplicates: true,
      });

      // یکپارچه‌سازی‌ها
      for (const [i, itg] of data.integrations.entries()) {
        const id = deterministicId(`integration:${itg.id}`);
        await tx.integration.upsert({
          where: { id },
          create: { id, name: itg.name, description: itg.description, status: itg.status === "متصل" ? "CONNECTED" : "DISCONNECTED", detail: itg.detail, sortOrder: i },
          update: { name: itg.name, description: itg.description, status: itg.status === "متصل" ? "CONNECTED" : "DISCONNECTED", detail: itg.detail, sortOrder: i },
        });
      }

      // مقاله و عیب‌یابی
      for (const a of data.articles) {
        const id = deterministicId(`article:${a.id}`);
        const image = a.id === "art1" ? "/products/brake-pads.webp" : a.id === "art2" ? "/products/battery.webp" : a.image && !a.image.startsWith("data:") ? a.image : "";
        const fields = {
          title: a.title,
          category: a.category,
          excerpt: a.excerpt,
          body: a.body,
          imageUrl: image,
          author: a.author,
          status: a.status === "منتشرشده" ? ("PUBLISHED" as const) : ("DRAFT" as const),
          isFeatured: Boolean(a.featured),
          readMinutes: a.readMinutes,
          publishedOn: parseRel(a.date) ?? new Date(),
          archivedAt: null,
        };
        await tx.article.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }
      for (const d of data.diagnostics) {
        const id = deterministicId(`diagnostic:${d.id}`);
        const fields = {
          symptom: d.symptom,
          description: d.description,
          isActive: d.active,
          startId: d.startId,
          questions: d.questions as never,
          diagnoses: d.diagnoses as never,
          archivedAt: null,
        };
        await tx.diagnosticGuide.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }

      // ممیزی
      for (const a of data.audit) {
        const id = deterministicId(`audit:${a.id}`);
        const fields = {
          actor: a.actor,
          action: a.action,
          entity: a.entity,
          level: (a.level === "warn" ? "WARN" : a.level === "error" ? "ERROR" : "INFO") as never,
          details: a.details ?? "",
          ip: a.ip ?? "",
          device: a.device ?? "",
          createdAt: parseRel(a.time) ?? new Date(),
        };
        await tx.auditLog.upsert({ where: { id }, create: { id, ...fields }, update: fields });
      }

      // تنظیمات فروشگاه و محتوای سایت
      await tx.storeSettings.upsert({
        where: { id: 1 },
        create: { id: 1, ...data.store, freeShippingThreshold: BigInt(50_000_000) },
        update: { ...data.store, freeShippingThreshold: BigInt(50_000_000) },
      });
      const placement = (label: string) =>
        label.includes("زیر هیرو")
          ? "BELOW_HERO"
          : label.includes("بین سکشن")
            ? "BETWEEN_PRODUCTS"
            : label.includes("کنار دسته")
              ? "BESIDE_CATEGORIES"
              : label.includes("پایین") || label.includes("فوتر")
                ? "ABOVE_FOOTER"
                : "CATEGORY_PAGE";
      const content = {
        heroSlides: data.cms.heroSlides.map((h) => ({
          id: h.id,
          title: h.title,
          description: h.description,
          buttonText: h.buttonText,
          buttonHref: h.buttonHref,
          visual: h.type === "ویدیویی" ? "VIDEO" : h.id === "h2" ? "CARTON_SCAN" : "CAR_SCAN",
          mediaUrl: "",
          imageAlt: h.imageLabel,
          isActive: h.active,
        })),
        banners: data.cms.banners.map((b) => ({
          id: b.id,
          title: b.title,
          placement: placement(b.placement),
          buttonText: b.buttonText,
          href: b.link,
          from: toLatinDigits(b.from),
          to: toLatinDigits(b.to),
          isActive: b.active,
          hue: b.hue,
        })),
        announcements: data.cms.announcements.map((a) => ({ id: a.id, text: a.text, href: a.link, isActive: a.active })),
        sections: data.cms.homepageSections.map((s) => ({ key: s.key, label: s.label, isEnabled: s.enabled })),
        texts: data.cms.texts,
        faqs: data.cms.faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer, isActive: f.active })),
        theme: data.cms.theme,
      };
      await tx.siteDraft.upsert({
        where: { id: 1 },
        create: { id: 1, content: content as never },
        update: { content: content as never },
      });
      for (const v of data.cms.versions) {
        const id = deterministicId(`site-version:${v.id}`);
        const at = parseRel(v.date) ?? new Date();
        const isPublished = v.status === "منتشرشده";
        await tx.siteVersion.upsert({
          where: { id },
          create: {
            id,
            label: v.label,
            status: isPublished ? "PUBLISHED" : "DRAFT",
            content: content as never,
            authorName: v.by,
            createdAt: at,
            publishedAt: isPublished ? at : null,
          },
          update: { label: v.label, authorName: v.by },
        });
      }
    },
    { timeout: 180_000 },
  );

  console.log("seed انجام شد: کاتالوگ، سفارش‌ها، مشتری‌ها، CMS، کارکنان و ممیزی در دیتابیس نشستند.");
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  process.exit(1);
});
