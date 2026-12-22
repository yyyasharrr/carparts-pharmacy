"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  seedData,
  productImages,
  productVideos,
  type AdminData,
  type CmsState,
  type CmsVersion,
  type StoreSettings as PanelStoreSettings,
} from "./data";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type CollectionName =
  | "products" | "vehicles" | "categories" | "packs" | "movements"
  | "orders" | "customers" | "tickets" | "returns" | "wholesaleApps"
  | "transactions" | "expenses" | "staff" | "audit" | "integrations" | "articles" | "diagnostics";

interface AdminStore {
  data: AdminData;
  hydrated: boolean;
  update: (collection: CollectionName, id: string, patch: Record<string, unknown>) => void;
  add: (collection: CollectionName, item: Record<string, unknown>) => void;
  remove: (collection: CollectionName, id: string) => void;
  setCms: (patch: Partial<AdminData["cms"]>) => void;
  setStore: (patch: Partial<AdminData["store"]>) => void;
  setPermissions: (perms: Record<string, Record<string, boolean>>) => void;
  log: (action: string, entity: string, opts?: { level?: "info" | "warn" | "error"; actor?: string; details?: string }) => void;
  prependTx: (tx: Record<string, unknown>) => void;
  resetData: () => void;
}

const Ctx = createContext<AdminStore | null>(null);
const STORAGE_KEY = "dk-admin-data-v5";

let auditSeq = 1000;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${(auditSeq++).toString(36)}`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function newUuid(value?: unknown): string {
  if (typeof value === "string" && UUID_RE.test(value)) return value;
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function digitsFa(s: string): string {
  return s.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}
function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = "۰۱۲۳۴۵۶۷۸۹".indexOf(d);
    return String(fa >= 0 ? fa : "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  });
}

const tehranYmdFmt = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const jalaliFmt = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function tehranYmd(d: Date): [number, number, number] {
  const parts = Object.fromEntries(tehranYmdFmt.formatToParts(d).map((p) => [p.type, p.value]));
  return [Number(parts.year), Number(parts.month), Number(parts.day)];
}
function dayNumber(d: Date): number {
  const [y, m, day] = tehranYmd(d);
  return Math.floor(Date.UTC(y, m - 1, day) / 86_400_000);
}
function jalaliString(input: unknown): string {
  const d = input instanceof Date ? input : new Date(String(input ?? ""));
  if (Number.isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(jalaliFmt.formatToParts(d).map((p) => [p.type, p.value]));
  return digitsFa(`${parts.year}/${parts.month}/${parts.day}`);
}
function relLogTime(input: unknown): string {
  const d = input instanceof Date ? input : new Date(String(input ?? ""));
  if (Number.isNaN(d.getTime())) return "";
  const time = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tehran" }).format(d);
  const diff = dayNumber(new Date()) - dayNumber(d);
  if (diff <= 0) return `امروز ${time}`;
  if (diff === 1) return `دیروز ${time}`;
  if (diff === 2) return `۲ روز پیش ${time}`;
  if (diff <= 6) return `${digitsFa(String(diff))} روز پیش`;
  return `${jalaliString(d)} ${time}`;
}
function jalaliToIsoDate(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (raw.includes("امروز")) {
    const [y, m, d] = tehranYmd(new Date());
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})/.exec(toLatinDigits(raw));
  if (!m) return "";
  const jy = Number(m[1]);
  const target: [number, number, number] = [jy, Number(m[2]), Number(m[3])];
  let lo = Math.floor(Date.UTC(jy + 620, 0, 1) / 86_400_000);
  let hi = Math.floor(Date.UTC(jy + 627, 0, 1) / 86_400_000);
  const cmp = (a: [number, number, number], b: [number, number, number]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const probe = new Date(mid * 86_400_000 + 12 * 3_600_000);
    const parts = Object.fromEntries(jalaliFmt.formatToParts(probe).map((p) => [p.type, p.value]));
    const pp: [number, number, number] = [Number(parts.year), Number(parts.month), Number(parts.day)];
    if (cmp(pp, target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return new Date(lo * 86_400_000).toISOString().slice(0, 10);
}

async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    ...init,
  });
  const body: any = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.message ?? `خطای سرور (${res.status})`;
    throw new Error(Array.isArray(message) ? message.join(" — ") : String(message));
  }
  return body as T;
}

/* نگاشت مقدارهای فارسی پنل به enumهای API */
const PRODUCT_STATUS_FA: Record<string, string> = { فعال: "ACTIVE", غیرفعال: "INACTIVE" };
const PRODUCT_STATUS_EN: Record<string, string> = { ACTIVE: "فعال", INACTIVE: "غیرفعال" };
const CONDITION_FA: Record<string, string> = { نو: "NEW", استوک: "USED" };
const CONDITION_EN: Record<string, string> = { NEW: "نو", USED: "استوک" };
const CUSTOMER_TYPE_FA: Record<string, string> = { خرده: "RETAIL", عمده: "WHOLESALE" };
const CUSTOMER_TYPE_EN: Record<string, string> = { RETAIL: "خرده", WHOLESALE: "عمده" };
const CUSTOMER_STATUS_FA: Record<string, string> = { فعال: "ACTIVE", مسدود: "BLOCKED" };
const CUSTOMER_STATUS_EN: Record<string, string> = { ACTIVE: "فعال", BLOCKED: "مسدود" };
const ORDER_STATUS_FA: Record<string, string> = {
  جدید: "NEW", "در انتظار پرداخت": "AWAITING_PAYMENT", "آماده پردازش": "READY_TO_PROCESS",
  "آماده ارسال": "READY_TO_SHIP", "ارسال‌شده": "SHIPPED", "تحویل‌شده": "DELIVERED",
  لغوشده: "CANCELLED", "منقضی‌شده": "EXPIRED",
};
const ORDER_STATUS_EN: Record<string, string> = Object.fromEntries(Object.entries(ORDER_STATUS_FA).map(([k, v]) => [v, k]));
const PAYMENT_EN: Record<string, string> = { PENDING: "در انتظار", PAID: "پرداخت‌شده", REFUNDED: "بازپرداخت‌شده", FAILED: "ناموفق" };
const PRIORITY_FA: Record<string, string> = { کم: "LOW", عادی: "NORMAL", بالا: "HIGH", فوری: "URGENT" };
const PRIORITY_EN: Record<string, string> = Object.fromEntries(Object.entries(PRIORITY_FA).map(([k, v]) => [v, k]));
const TICKET_STATUS_FA: Record<string, string> = { جدید: "NEW", "در حال بررسی": "IN_REVIEW", "پاسخ‌داده‌شده": "ANSWERED", "بسته‌شده": "CLOSED" };
const TICKET_STATUS_EN: Record<string, string> = Object.fromEntries(Object.entries(TICKET_STATUS_FA).map(([k, v]) => [v, k]));
const SENDER_FA: Record<string, string> = { customer: "CUSTOMER", agent: "AGENT", internal: "INTERNAL" };
const SENDER_EN: Record<string, string> = { CUSTOMER: "customer", AGENT: "agent", INTERNAL: "internal" };
const RETURN_TYPE_EN: Record<string, string> = { RETURN: "مرجوعی", WARRANTY: "گارانتی" };
const RETURN_STATUS_FA: Record<string, string> = {
  جدید: "NEW", "در انتظار بررسی": "IN_REVIEW", تأییدشده: "APPROVED", ردشده: "REJECTED",
  "در انتظار بازپرداخت": "AWAITING_REFUND", "تکمیل‌شده": "COMPLETED",
};
const RETURN_STATUS_EN: Record<string, string> = Object.fromEntries(Object.entries(RETURN_STATUS_FA).map(([k, v]) => [v, k]));
const APP_STATUS_FA: Record<string, string> = { جدید: "NEW", "در حال بررسی": "IN_REVIEW", تأییدشده: "APPROVED", ردشده: "REJECTED" };
const APP_STATUS_EN: Record<string, string> = Object.fromEntries(Object.entries(APP_STATUS_FA).map(([k, v]) => [v, k]));
const TX_STATUS_FA: Record<string, string> = { موفق: "SUCCEEDED", "در انتظار": "PENDING", ناموفق: "FAILED" };
const TX_STATUS_EN: Record<string, string> = Object.fromEntries(Object.entries(TX_STATUS_FA).map(([k, v]) => [v, k]));
const ROLE_FA: Record<string, string> = {
  مدیرکل: "OWNER", "مدیر فروش و سفارش": "SALES", انباردار: "WAREHOUSE",
  پشتیبان: "SUPPORT", حسابدار: "ACCOUNTING", "مدیر محتوا": "CONTENT",
};
const ROLE_EN: Record<string, string> = Object.fromEntries(Object.entries(ROLE_FA).map(([k, v]) => [v, k]));
const SECTION_FA: Record<string, string> = {
  "نمای کلی": "OVERVIEW", "محصولات و موجودی": "PRODUCTS", "سفارش‌ها و ارسال": "ORDERS",
  "مرجوعی و گارانتی": "RETURNS", "پشتیبانی": "SUPPORT", "مشتریان": "CUSTOMERS",
  "همکاری عمده": "WHOLESALE", "مالی و فاکتورها": "FINANCE", "محتوای سایت": "CONTENT",
  "تنظیمات و دسترسی‌ها": "SETTINGS",
};
const PERM_ROLES_FA = ["مدیر فروش و سفارش", "انباردار", "پشتیبان", "حسابدار", "مدیر محتوا"];
const PERM_MODULES_FA = Object.keys(SECTION_FA);

function permissionsFromRoles(roles: Record<string, string[]> | undefined, fallback: AdminData["permissions"]): AdminData["permissions"] {
  if (!roles) return fallback;
  const out: AdminData["permissions"] = {};
  for (const roleFa of PERM_ROLES_FA) {
    const enRole = ROLE_FA[roleFa];
    const sections = enRole ? (roles[enRole] ?? []) : [];
    out[roleFa] = Object.fromEntries(PERM_MODULES_FA.map((m) => [m, sections.includes(SECTION_FA[m]!)]));
  }
  return out;
}
const STAFF_STATUS_FA: Record<string, string> = { فعال: "ACTIVE", غیرفعال: "DISABLED" };
const STAFF_STATUS_EN: Record<string, string> = { ACTIVE: "فعال", DISABLED: "غیرفعال" };
const INTEGRATION_FA: Record<string, string> = { متصل: "CONNECTED", قطع: "DISCONNECTED" };
const INTEGRATION_EN: Record<string, string> = { CONNECTED: "متصل", DISCONNECTED: "قطع" };
const ARTICLE_STATUS_FA: Record<string, string> = { منتشرشده: "PUBLISHED", "پیش‌نویس": "DRAFT" };
const ARTICLE_STATUS_EN: Record<string, string> = { PUBLISHED: "منتشرشده", DRAFT: "پیش‌نویس" };
const LOG_LEVEL_EN: Record<string, string> = { INFO: "info", WARN: "warn", ERROR: "error" };

const BANNER_PLACEMENT_FA: Record<string, string> = {
  BELOW_HERO: "زیر هیرو",
  BETWEEN_PRODUCTS: "بین سکشن محصولات",
  BESIDE_CATEGORIES: "کنار دسته‌بندی‌ها",
  ABOVE_FOOTER: "بالای فوتر",
  CATEGORY_PAGE: "صفحه دسته‌بندی",
};
function bannerPlacementEn(label: string): string {
  if (label.includes("زیر هیرو")) return "BELOW_HERO";
  if (label.includes("بین سکشن")) return "BETWEEN_PRODUCTS";
  if (label.includes("کنار دسته")) return "BESIDE_CATEGORIES";
  if (label.includes("فوتر")) return "ABOVE_FOOTER";
  return "CATEGORY_PAGE";
}

function nameOf(list: Array<{ id: string; name: string }>, id: string | null | undefined): string {
  if (!id) return "";
  return list.find((x) => x.id === id)?.name ?? "";
}

function productFromRecord(r: any, categories: Array<{ id: string; name: string }>): any {
  const images: string[] = r.images ?? [];
  const videos: string[] = r.videos ?? [];
  return {
    id: r.id,
    name: r.name,
    brand: r.brand,
    category: nameOf(categories, r.categoryId),
    sku: r.sku,
    partNumber: r.partNumber,
    oem: r.oemCodes ?? [],
    barcode: r.barcode,
    retailPrice: r.retailPrice,
    wholesalePrice: r.wholesalePrice,
    purchasePrice: r.purchasePrice,
    wholesaleStock: r.wholesaleStock,
    stock: r.retailStock,
    saleUnits: (r.saleUnits ?? []).map((u: any) => ({
      id: u.id,
      name: u.name,
      perUnit: u.perUnit,
      stock: u.retailStock,
      wholesaleStock: u.wholesaleStock,
      retailPrice: u.retailPrice,
      wholesalePrice: u.wholesalePrice,
    })),
    lowThreshold: r.lowStockThreshold,
    status: PRODUCT_STATUS_EN[r.status] ?? r.status,
    condition: CONDITION_EN[r.condition] ?? "نو",
    warranty: r.warranty,
    compatibleVehicleIds: r.vehicleIds ?? [],
    image: images[0] ?? "",
    video: videos[0] ?? "",
    images,
    videos,
    hue: r.hue,
  };
}

function categoryFromRecord(r: any, categories: Array<{ id: string; name: string }>): any {
  return {
    id: r.id,
    name: r.name,
    parent: r.parentId ? nameOf(categories, r.parentId) || "—" : "—",
    order: r.sortOrder,
    active: r.isActive,
    hue: r.hue,
  };
}

function staffFromRecord(r: any, meId: string): any {
  return {
    id: meId && r.id === meId ? "s1" : r.id,
    name: r.name,
    role: ROLE_EN[r.role] ?? r.role,
    phone: r.phone,
    status: STAFF_STATUS_EN[r.status] ?? r.status,
    lastLogin: r.lastLoginAt ? relLogTime(r.lastLoginAt) : "هنوز وارد نشده",
    totp: Boolean(r.totpEnabled),
  };
}

function cmsFromWorkspace(ws: any): CmsState {
  const draft = ws?.draft ?? {};
  const versions: CmsVersion[] = (ws?.versions ?? []).map((v: any) => ({
    id: v.id,
    label: v.label,
    status: v.status === "PUBLISHED" ? "منتشرشده" : "پیش‌نویس",
    date: relLogTime(v.publishedAt ?? v.createdAt),
    by: v.authorName,
  }));
  return {
    heroSlides: (draft.heroSlides ?? []).map((h: any) => ({
      id: h.id,
      title: h.title,
      description: h.description,
      imageLabel: h.imageAlt ?? "",
      buttonText: h.buttonText,
      buttonHref: h.buttonHref,
      type: h.visual === "VIDEO" ? "ویدیویی" : "اسلایدی",
      active: h.isActive,
    })),
    banners: (draft.banners ?? []).map((b: any) => ({
      id: b.id,
      title: b.title,
      placement: BANNER_PLACEMENT_FA[b.placement] ?? b.placement,
      buttonText: b.buttonText,
      link: b.href,
      from: digitsFa(b.from ?? ""),
      to: digitsFa(b.to ?? ""),
      active: b.isActive,
      hue: b.hue,
    })),
    announcements: (draft.announcements ?? []).map((a: any) => ({
      id: a.id,
      text: a.text,
      link: a.href,
      active: a.isActive,
    })),
    homepageSections: (draft.sections ?? []).map((s: any) => ({ key: s.key, label: s.label, enabled: s.isEnabled })),
    texts: draft.texts,
    faqs: (draft.faqs ?? []).map((f: any) => ({ id: f.id, question: f.question, answer: f.answer, active: f.isActive })),
    theme: draft.theme,
    versions,
  };
}

function contentFromCms(cms: CmsState, raw: any): any {
  const rawHero = new Map<string, any>((raw?.heroSlides ?? []).map((h: any) => [h.id, h]));
  return {
    heroSlides: cms.heroSlides.map((h: any) => {
      const prev = rawHero.get(h.id);
      return {
        id: h.id,
        title: h.title,
        description: h.description ?? "",
        buttonText: h.buttonText ?? "",
        buttonHref: h.buttonHref || "/",
        visual: prev?.visual ?? (h.type === "ویدیویی" ? "VIDEO" : "CAR_SCAN"),
        mediaUrl: (h as any).mediaUrl ?? prev?.mediaUrl ?? "",
        imageAlt: h.imageLabel ?? prev?.imageAlt ?? "",
        isActive: h.active,
      };
    }),
    banners: cms.banners.map((b: any) => ({
      id: b.id,
      title: b.title,
      placement: bannerPlacementEn(b.placement ?? ""),
      buttonText: b.buttonText ?? "",
      href: b.link || "/",
      from: toLatinDigits(b.from?.trim() ? b.from : "1400/01/01"),
      to: toLatinDigits(b.to?.trim() ? b.to : "1499/12/29"),
      isActive: b.active,
      hue: b.hue,
    })),
    announcements: cms.announcements.map((a: any) => ({
      id: a.id,
      text: a.text,
      href: a.link || "/",
      isActive: a.active,
    })),
    sections: cms.homepageSections.map((s) => ({ key: s.key, label: s.label, isEnabled: s.enabled })),
    texts: cms.texts,
    faqs: cms.faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer, isActive: f.active })),
    theme: cms.theme,
  };
}

function storeFromRecord(r: any): PanelStoreSettings {
  return {
    name: r.name,
    phone: r.phone,
    address: r.address,
    email: r.email,
    currency: r.currency,
    timezone: r.timezone,
  };
}

function dataFromBootstrap(json: any): AdminData {
  const collections = json.collections ?? {};
  const catRecords: any[] = collections.categories ?? [];
  const catsForLookup = catRecords.map((c) => ({ id: c.id, name: c.name }));
  const meId = json.me?.id ?? "";
  const fallback = seedData();
  const arr = (key: string): any[] => (Array.isArray(collections[key]) ? collections[key] : []);

  const orders = arr("orders").map((o: any) => ({
    id: o.id,
    number: o.number,
    customerId: o.customerId ?? "",
    customerName: o.customerName,
    customerType: CUSTOMER_TYPE_EN[o.customerType] ?? "خرده",
    phone: o.phone,
    address: o.address,
    city: o.city,
    status: ORDER_STATUS_EN[o.status] ?? o.status,
    paymentStatus: PAYMENT_EN[o.paymentStatus] ?? o.paymentStatus,
    paymentMethod: o.paymentMethod,
    total: o.itemsTotal,
    shippingCost: o.shippingCost,
    carrier: o.carrier,
    tracking: o.trackingCode,
    createdAt: relLogTime(o.createdAt),
    items: (o.items ?? []).map((i: any) => ({
      name: i.name,
      qty: i.quantity,
      price: i.unitPrice,
      ...(i.unitLabel ? { unit: i.unitLabel } : {}),
    })),
    history: (o.events ?? []).map((e: any) => ({ label: e.label, time: relLogTime(e.createdAt) })),
  }));

  return {
    products: arr("products").map((r: any) => productFromRecord(r, catsForLookup)),
    vehicles: arr("vehicles").map((v: any) => ({
      id: v.id,
      brand: v.make,
      model: v.model,
      trim: v.trim,
      year: v.years,
      engine: v.engine,
      gearbox: v.gearbox,
      ...(v.specs ?? {}),
    })),
    categories: catRecords.map((r: any) => categoryFromRecord(r, catsForLookup)),
    packs: arr("packs").map((p: any) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      items: (p.items ?? []).map((i: any) => ({ productId: i.productId, qty: i.quantity })),
      price: p.price,
      wholesalePrice: p.wholesalePrice,
      active: p.isActive,
    })),
    movements: arr("movements").map((m: any) => ({
      id: m.id,
      title: m.title,
      productName: m.productLabel,
      delta: m.delta,
      unit: m.unitLabel,
      warehouse: m.warehouse,
      date: relLogTime(m.createdAt),
      ref: m.reference,
    })),
    orders,
    customers: arr("customers").map((c: any) => ({
      id: c.id,
      name: c.name,
      type: CUSTOMER_TYPE_EN[c.type] ?? "خرده",
      phone: c.phone,
      email: c.email,
      city: c.city,
      address: c.address,
      status: CUSTOMER_STATUS_EN[c.status] ?? "فعال",
      businessName: c.businessName,
      discountPercent: c.discountPercent,
      vehicles: c.vehicles ?? [],
      joinedAt: jalaliString(c.joinedAt),
    })),
    tickets: arr("tickets").map((t: any) => ({
      id: t.id,
      subject: t.subject,
      customerName: t.customerName,
      phone: t.phone,
      priority: PRIORITY_EN[t.priority] ?? "عادی",
      status: TICKET_STATUS_EN[t.status] ?? t.status,
      orderNumber: t.orderNumber,
      createdAt: relLogTime(t.createdAt),
      attachments: t.attachments ?? [],
      messages: (t.messages ?? []).map((m: any) => ({
        from: SENDER_EN[m.sender] ?? "customer",
        text: m.text,
        time: relLogTime(m.createdAt),
        images: m.images ?? [],
      })),
    })),
    returns: arr("returns").map((r: any) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      customerName: r.customerName,
      productName: r.productName,
      type: RETURN_TYPE_EN[r.type] ?? "مرجوعی",
      reason: r.reason,
      description: r.description,
      status: RETURN_STATUS_EN[r.status] ?? r.status,
      docs: r.documents ?? [],
      inspection: r.inspection ?? [],
      managerNote: r.managerNote,
      result: r.result,
      disposition: r.disposition,
      createdAt: relLogTime(r.createdAt),
      amount: r.amount,
      messages: (r.messages ?? []).map((m: any) => ({
        from: SENDER_EN[m.sender] === "internal" ? "agent" : SENDER_EN[m.sender] ?? "customer",
        text: m.text,
        time: relLogTime(m.createdAt),
        images: m.images ?? [],
      })),
    })),
    wholesaleApps: arr("wholesaleApps").map((a: any) => ({
      id: a.id,
      businessName: a.businessName,
      ownerName: a.ownerName,
      phone: a.phone,
      city: a.city,
      address: a.address,
      status: APP_STATUS_EN[a.status] ?? a.status,
      docs: a.documents ?? [],
      submittedAt: relLogTime(a.createdAt),
      note: a.note,
    })),
    transactions: arr("transactions").map((t: any) => ({
      id: t.id,
      kind: t.kind,
      gateway: t.gateway,
      orderNumber: t.orderNumber,
      customerName: t.customerName,
      amount: t.amount,
      status: TX_STATUS_EN[t.status] ?? t.status,
      ref: t.reference,
      date: relLogTime(t.createdAt),
    })),
    expenses: arr("expenses").map((e: any) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      amount: e.amount,
      date: jalaliString(e.spentOn),
      note: e.note,
    })),
    staff: arr("staff").map((s: any) => staffFromRecord(s, meId)),
    audit: arr("audit").map((a: any) => ({
      id: a.id,
      actor: a.actor,
      action: a.action,
      entity: a.entity,
      time: relLogTime(a.createdAt),
      ts: new Date(a.createdAt).getTime(),
      level: LOG_LEVEL_EN[a.level] ?? "info",
      ip: a.ip || undefined,
      device: a.device || undefined,
      details: a.details || undefined,
    })),
    cms: json.cms ? cmsFromWorkspace(json.cms) : fallback.cms,
    store: json.store ? storeFromRecord(json.store) : fallback.store,
    permissions: fallback.permissions,
    integrations: arr("integrations").map((i: any) => ({
      id: i.id,
      name: i.name,
      description: i.description,
      status: INTEGRATION_EN[i.status] ?? "قطع",
      detail: i.detail,
    })),
    articles: arr("articles").map((a: any) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      excerpt: a.excerpt,
      body: a.body,
      ...(a.imageUrl ? { image: a.imageUrl } : {}),
      author: a.author,
      status: ARTICLE_STATUS_EN[a.status] ?? "پیش‌نویس",
      featured: a.isFeatured,
      date: jalaliString(a.publishedOn),
      readMinutes: a.readMinutes,
    })),
    diagnostics: arr("diagnostics").map((d: any) => ({
      id: d.id,
      symptom: d.symptom,
      description: d.description,
      active: d.isActive,
      startId: d.startId,
      questions: d.questions ?? [],
      diagnoses: d.diagnoses ?? [],
    })),
  } as unknown as AdminData;
}

function fromRecord(collection: CollectionName, r: any, data: AdminData, meId: string): any {
  const day = dataFromBootstrap({
    collections: { [collection]: [r] },
    cms: null,
    store: null,
    me: { id: meId },
  });
  // دسته‌ها/محصول‌ها به فهرست کامل دسته‌های فعلی نیاز دارند؛ بقیه از تبدیل بالا می‌آیند.
  if (collection === "products") return productFromRecord(r, data.categories);
  if (collection === "categories") return categoryFromRecord(r, data.categories);
  return (day[collection] as any[])?.[0] ?? r;
}

function appended<T>(current: T[] | undefined, merged: T[] | undefined, key: (x: T) => string): T[] {
  const counts = new Map<string, number>();
  for (const x of current ?? []) counts.set(key(x), (counts.get(key(x)) ?? 0) + 1);
  const out: T[] = [];
  for (const x of merged ?? []) {
    const k = key(x);
    const left = counts.get(k) ?? 0;
    if (left > 0) counts.set(k, left - 1);
    else out.push(x);
  }
  return out;
}

function LoginScreen({ onDone }: { onDone: () => Promise<void> }) {
  const [phone, setPhone] = useState("09120000001");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const body: any = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message ?? "ورود ناموفق بود.");
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطایی رخ داد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 p-4 dark:bg-neutral-950">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-light.png" alt="داروخانه خودرو" className="h-12 w-auto object-contain dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-dark.png" alt="داروخانه خودرو" className="hidden h-12 w-auto object-contain dark:block" />
        <h1 className="mt-4 text-lg font-extrabold">ورود به پنل مدیریت</h1>
        <p className="mt-1 text-sm leading-6 text-neutral-500">با شماره موبایل و گذرواژه حساب کارمندی وارد شوید. داده‌های پنل روی پایگاه‌داده ذخیره می‌شوند.</p>
        <label className="mt-5 block text-sm font-medium">
          شماره موبایل
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            inputMode="tel"
            autoComplete="username"
            className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-left outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-800"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          گذرواژه
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            dir="ltr"
            autoComplete="current-password"
            className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-left outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-800"
          />
        </label>
        {error ? <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p> : null}
        <button
          type="submit"
          disabled={busy || !phone.trim() || !password}
          className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? "در حال ورود…" : "ورود به پنل"}
        </button>
      </form>
    </div>
  );
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<AdminData>(() => seedData());
  const [hydrated, setHydrated] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loadError, setLoadError] = useState("");
  const dataRef = useRef(data);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const cmsRawRef = useRef<any>(null);
  const meIdRef = useRef("");

  const commit = useCallback((next: AdminData) => {
    dataRef.current = next;
    setDataState(next);
  }, []);
  const commitData = useCallback((fn: (prev: AdminData) => AdminData) => {
    commit(fn(dataRef.current));
  }, [commit]);

  const loadBootstrap = useCallback(async () => {
    const res = await fetch("/api/v1/admin/bootstrap", { credentials: "same-origin" });
    if (res.status === 401) {
      setNeedsLogin(true);
      setLoadError("");
      return;
    }
    const body: any = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.message ?? `خطای سرور (${res.status})`);
    meIdRef.current = body.me?.id ?? "";
    cmsRawRef.current = body.cms?.draft ?? null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    commit(dataFromBootstrap(body));
    setNeedsLogin(false);
    setLoadError("");
    setHydrated(true);
    try {
      const rolesRes = await fetch("/api/v1/admin/roles", { credentials: "same-origin" });
      if (rolesRes.ok) {
        const rolesBody: any = await rolesRes.json().catch(() => null);
        if (rolesBody?.permissions) {
          commitData((prev) => ({ ...prev, permissions: permissionsFromRoles(rolesBody.permissions, prev.permissions) }));
        }
      }
    } catch {
      /* نقش جاری دسترسی تنظیمات ندارد؛ ماتریس پیش‌فرض می‌ماند */
    }
  }, [commit, commitData]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await loadBootstrap();
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "اتصال به سرور ناموفق بود.");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [loadBootstrap]);

  const enqueue = useCallback((task: () => Promise<void>) => {
    queueRef.current = queueRef.current
      .then(task)
      .catch((err) => {
        console.error(err);
        const message = err instanceof Error ? err.message : String(err);
        commitData((prev) => ({
          ...prev,
          audit: [
            {
              id: nextId("a"),
              actor: "سیستم همگام‌سازی",
              action: `خطا در ذخیره روی سرور: ${message}`,
              entity: "همگام‌سازی",
              time: relLogTime(new Date()),
              ts: Date.now(),
              level: "error" as const,
            },
            ...prev.audit,
          ].slice(0, 300),
        }));
      });
  }, [commitData]);

  const ensureCategoryId = useCallback(async (nameRaw: string): Promise<string> => {
    const categories = dataRef.current.categories;
    const name = (nameRaw ?? "").trim() || categories[0]?.name || "بدون دسته‌بندی";
    const found = categories.find((c) => c.name === name);
    if (found) return found.id;
    const created: any = await apiFetch("/v1/admin/categories", {
      method: "POST",
      body: JSON.stringify({
        id: newUuid(),
        name,
        parentId: null,
        sortOrder: categories.length + 1,
        isActive: true,
        hue: 200,
      }),
    });
    const panel = {
      id: created.id,
      name: created.name,
      parent: "—",
      order: created.sortOrder,
      active: created.isActive,
      hue: created.hue,
    };
    commitData((prev) =>
      prev.categories.some((c) => c.id === panel.id)
        ? prev
        : { ...prev, categories: [...prev.categories, panel] },
    );
    return created.id;
  }, [commitData]);

  const toRecord = useCallback(async (collection: CollectionName, item: any): Promise<any> => {
    const current = dataRef.current;
    switch (collection) {
      case "products": {
        const categoryId = await ensureCategoryId(item.category ?? "");
        const productId = newUuid(item.id);
        return {
          id: productId,
          name: item.name,
          brand: String(item.brand ?? "").trim() || "بدون برند",
          categoryId,
          sku: String(item.sku ?? "").trim() || `DK-${productId.replace(/-/g, "").slice(0, 8).toUpperCase()}`,
          partNumber: item.partNumber ?? "",
          oemCodes: item.oem ?? [],
          barcode: item.barcode ?? "",
          retailPrice: Number(item.retailPrice) || 0,
          wholesalePrice: Number(item.wholesalePrice) || 0,
          purchasePrice: Number(item.purchasePrice) || 0,
          retailStock: Number(item.stock) || 0,
          wholesaleStock: Number(item.wholesaleStock ?? item.stock) || 0,
          saleUnits: (item.saleUnits ?? []).map((u: any) => ({
            id: newUuid(u.id),
            name: u.name,
            perUnit: Number(u.perUnit) || 1,
            retailPrice: Number(u.retailPrice) || 0,
            wholesalePrice: Number(u.wholesalePrice) || 0,
            retailStock: Number(u.stock) || 0,
            wholesaleStock: Number(u.wholesaleStock ?? u.stock) || 0,
          })),
          lowStockThreshold: Number(item.lowThreshold) || 0,
          status: PRODUCT_STATUS_FA[item.status] ?? "ACTIVE",
          condition: CONDITION_FA[item.condition] ?? "NEW",
          warranty: item.warranty ?? "",
          vehicleIds: item.compatibleVehicleIds ?? [],
          images: productImages(item),
          videos: productVideos(item),
          hue: Number(item.hue) || 200,
        };
      }
      case "vehicles": {
        const specs: Record<string, string> = {};
        for (const k of ["engineVolume", "power", "torque", "fuelConsumption", "acceleration", "topSpeed", "tankCapacity", "trunkVolume"]) {
          if (item[k]) specs[k] = String(item[k]);
        }
        for (const [k, v] of Object.entries(item)) {
          if (typeof v === "string" && v && !["id", "brand", "model", "trim", "year", "engine", "gearbox"].includes(k) && !(k in specs)) {
            specs[k] = v;
          }
        }
        return {
          id: newUuid(item.id),
          make: item.brand,
          model: item.model,
          trim: item.trim ?? "",
          years: item.year ?? "",
          engine: item.engine ?? "",
          gearbox: item.gearbox ?? "",
          specs,
        };
      }
      case "categories": {
        const parent = current.categories.find((c) => c.name === item.parent);
        return {
          id: newUuid(item.id),
          name: item.name,
          parentId: item.parent && item.parent !== "—" ? parent?.id ?? null : null,
          sortOrder: Number(item.order) || 0,
          isActive: Boolean(item.active),
          hue: Number(item.hue) || 200,
        };
      }
      case "packs":
        return {
          id: newUuid(item.id),
          name: item.name,
          description: item.description ?? "",
          items: (item.items ?? []).map((i: any) => ({ productId: i.productId, quantity: Number(i.qty) || 1 })),
          price: Number(item.price) || 0,
          wholesalePrice: Number(item.wholesalePrice) || 0,
          isActive: Boolean(item.active),
        };
      case "movements":
        return {
          id: newUuid(item.id),
          title: item.title,
          productLabel: item.productName,
          delta: Number(item.delta) || 0,
          unitLabel: item.unit ?? "عدد",
          warehouse: item.warehouse,
          reference: item.ref ?? item.reference ?? "",
        };
      case "customers":
        return {
          id: newUuid(item.id),
          name: item.name,
          type: CUSTOMER_TYPE_FA[item.type] ?? "RETAIL",
          phone: item.phone,
          email: item.email ?? "",
          city: item.city ?? "",
          address: item.address ?? "",
          status: CUSTOMER_STATUS_FA[item.status] ?? "ACTIVE",
          businessName: item.businessName ?? "",
          discountPercent: Number(item.discountPercent) || 0,
          vehicles: item.vehicles ?? [],
        };
      case "transactions":
        return {
          id: newUuid(item.id),
          kind: item.kind,
          gateway: item.gateway ?? "",
          orderNumber: item.orderNumber ?? "",
          customerName: item.customerName ?? "",
          amount: Number(item.amount) || 0,
          status: TX_STATUS_FA[item.status] ?? "PENDING",
          reference: item.ref ?? item.reference ?? "",
        };
      case "expenses":
        return {
          id: newUuid(item.id),
          title: item.title,
          category: item.category,
          amount: Number(item.amount) || 0,
          spentOn: jalaliToIsoDate(item.date) || jalaliToIsoDate(new Date()),
          note: item.note ?? "",
        };
      case "staff":
        return {
          id: item.id === "s1" && meIdRef.current ? meIdRef.current : newUuid(item.id),
          name: item.name,
          role: ROLE_FA[item.role] ?? "SUPPORT",
          phone: item.phone,
          status: STAFF_STATUS_FA[item.status] ?? "ACTIVE",
          totpEnabled: Boolean(item.totp),
        };
      case "articles":
        return {
          id: newUuid(item.id),
          title: item.title,
          category: item.category,
          excerpt: item.excerpt ?? "",
          body: item.body ?? "",
          imageUrl: item.image ?? item.imageUrl ?? "",
          author: item.author ?? "",
          status: ARTICLE_STATUS_FA[item.status] ?? "DRAFT",
          isFeatured: Boolean(item.featured),
          readMinutes: Number(item.readMinutes) || 1,
          publishedOn: jalaliToIsoDate(item.date) || jalaliToIsoDate(new Date()),
        };
      case "diagnostics":
        return {
          id: newUuid(item.id),
          symptom: item.symptom,
          description: item.description ?? "",
          isActive: Boolean(item.active),
          startId: item.startId,
          questions: item.questions ?? [],
          diagnoses: item.diagnoses ?? [],
        };
      default:
        return item;
    }
  }, [ensureCategoryId]);

  const insertOrReplace = useCallback((collection: CollectionName, panelItem: any) => {
    commitData((prev) => {
      const list = prev[collection] as any[];
      const exists = list.some((x) => x.id === panelItem.id);
      const next = exists ? list.map((x) => (x.id === panelItem.id ? panelItem : x)) : [panelItem, ...list];
      return { ...prev, [collection]: next } as AdminData;
    });
  }, [commitData]);

  const update = useCallback<AdminStore["update"]>((collection, id, patch) => {
    enqueue(async () => {
      const current = dataRef.current;
      const list = current[collection] as any[];
      const item = list.find((x) => x.id === id);
      if (!item) return;
      const merged = { ...item, ...patch };
      let rec: any;
      if (collection === "orders") {
        rec = {
          status: ORDER_STATUS_FA[merged.status] ?? merged.status,
          carrier: merged.carrier ?? "",
          trackingCode: merged.tracking ?? "",
          appendEvents: appended(item.history, merged.history ?? [], (h: any) => `${h.label}|${h.time}`).map((h: any) => h.label),
        };
      } else if (collection === "tickets") {
        rec = {
          priority: PRIORITY_FA[merged.priority] ?? "NORMAL",
          status: TICKET_STATUS_FA[merged.status] ?? merged.status,
          appendMessages: appended(item.messages, merged.messages ?? [], (m: any) => `${m.from}|${m.text}|${m.time}`).map((m: any) => ({
            sender: SENDER_FA[m.from] ?? "CUSTOMER",
            text: m.text,
            images: m.images ?? [],
          })),
        };
      } else if (collection === "returns") {
        rec = {
          status: RETURN_STATUS_FA[merged.status] ?? merged.status,
          managerNote: merged.managerNote ?? "",
          result: merged.result ?? "",
          disposition: merged.disposition ?? "",
          inspection: merged.inspection ?? [],
          documents: merged.docs ?? [],
          appendMessages: appended(item.messages ?? [], merged.messages ?? [], (m: any) => `${m.from}|${m.text}|${m.time}`).map((m: any) => ({
            sender: SENDER_FA[m.from] ?? "CUSTOMER",
            text: m.text,
            images: m.images ?? [],
          })),
        };
      } else if (collection === "wholesaleApps") {
        rec = { status: APP_STATUS_FA[merged.status] ?? merged.status, note: merged.note ?? "" };
      } else if (collection === "integrations") {
        rec = { status: INTEGRATION_FA[merged.status] ?? "DISCONNECTED", detail: merged.detail ?? "" };
      } else {
        rec = await toRecord(collection, merged);
      }
      const realId = collection === "staff" && id === "s1" && meIdRef.current ? meIdRef.current : id;
      const response: any = await apiFetch(`/v1/admin/${collection}/${realId}`, {
        method: "PATCH",
        body: JSON.stringify(rec),
      });
      insertOrReplace(collection, fromRecord(collection, response, dataRef.current, meIdRef.current));
    });
  }, [enqueue, insertOrReplace, toRecord]);

  const add = useCallback<AdminStore["add"]>((collection, item) => {
    enqueue(async () => {
      const rec = await toRecord(collection, item);
      const response: any = await apiFetch(`/v1/admin/${collection}`, {
        method: "POST",
        body: JSON.stringify(rec),
      });
      insertOrReplace(collection, fromRecord(collection, response, dataRef.current, meIdRef.current));
    });
  }, [enqueue, insertOrReplace, toRecord]);

  const remove = useCallback<AdminStore["remove"]>((collection, id) => {
    enqueue(async () => {
      const realId = collection === "staff" && id === "s1" && meIdRef.current ? meIdRef.current : id;
      await apiFetch(`/v1/admin/${collection}/${realId}`, { method: "DELETE" });
      commitData((prev) => ({
        ...prev,
        [collection]: (prev[collection] as any[]).filter((x) => x.id !== id),
      } as AdminData));
    });
  }, [commitData, enqueue]);

  const handleVersions = useCallback(async (desired: CmsVersion[]) => {
    const current = dataRef.current.cms.versions;
    const currentById = new Map(current.map((v) => [v.id, v]));
    for (const v of desired) {
      if (!currentById.has(v.id)) {
        const restoreMatch = /^بازگردانی به «(.+)»$/.exec(v.label.trim());
        if (restoreMatch) {
          const source = current.find((x) => x.label === restoreMatch[1]);
          if (source) {
            await apiFetch(`/v1/admin/cms/versions/${source.id}/restore`, { method: "POST", body: "{}" });
            continue;
          }
        }
        await apiFetch("/v1/admin/cms/versions", {
          method: "POST",
          body: JSON.stringify({ label: v.label, publish: v.status === "منتشرشده" }),
        });
      }
    }
    for (const v of desired) {
      const before = currentById.get(v.id);
      if (before && before.status !== "منتشرشده" && v.status === "منتشرشده") {
        await apiFetch(`/v1/admin/cms/versions/${v.id}/publish`, { method: "POST", body: "{}" });
      }
    }
    const ws: any = await apiFetch("/v1/admin/cms");
    cmsRawRef.current = ws.draft;
    const cms = cmsFromWorkspace(ws);
    commitData((prev) => ({ ...prev, cms }));
  }, [commitData]);

  const setCms = useCallback((patch: Partial<AdminData["cms"]>) => {
    enqueue(async () => {
      const current = dataRef.current;
      const mergedCms: CmsState = { ...current.cms, ...patch };
      const onlyVersions = patch.versions !== undefined && Object.keys(patch).length === 1;
      if (!onlyVersions) {
        const content = contentFromCms(mergedCms, cmsRawRef.current);
        await apiFetch("/v1/admin/cms/draft", { method: "PATCH", body: JSON.stringify(content) });
        cmsRawRef.current = content;
        commitData((prev) => ({ ...prev, cms: { ...mergedCms, versions: prev.cms.versions } }));
      }
      if (patch.versions !== undefined) {
        await handleVersions(patch.versions);
      }
    });
  }, [commitData, enqueue, handleVersions]);

  const setStore = useCallback((patch: Partial<AdminData["store"]>) => {
    enqueue(async () => {
      const merged = { ...dataRef.current.store, ...patch };
      const response: any = await apiFetch("/v1/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(merged),
      });
      commitData((prev) => ({ ...prev, store: storeFromRecord(response) }));
    });
  }, [commitData, enqueue]);

  const setPermissions = useCallback<AdminStore["setPermissions"]>((perms) => {
    enqueue(async () => {
      const permissions: Record<string, string[]> = {};
      for (const [roleFa, modules] of Object.entries(perms)) {
        const enRole = ROLE_FA[roleFa];
        if (!enRole) continue;
        permissions[enRole] = Object.entries(modules).filter(([, allowed]) => allowed).map(([m]) => SECTION_FA[m]).filter(Boolean);
      }
      const response: any = await apiFetch("/v1/admin/roles", {
        method: "PATCH",
        body: JSON.stringify({ permissions }),
      });
      commitData((prev) => ({ ...prev, permissions: permissionsFromRoles(response?.permissions, prev.permissions) }));
    });
  }, [commitData, enqueue]);

  const log = useCallback<AdminStore["log"]>((action, entity, opts) => {
    const ts = Date.now();
    commitData((prev) => ({
      ...prev,
      audit: [
        {
          id: nextId("a"),
          actor: opts?.actor ?? "مدیر کل",
          action,
          entity,
          time: relLogTime(ts),
          ts,
          level: opts?.level ?? "info",
          details: opts?.details,
          device: typeof navigator !== "undefined" ? (navigator.userAgent.includes("Mobi") ? "موبایل" : "دسکتاپ") : undefined,
        },
        ...prev.audit,
      ].slice(0, 300),
    }));
  }, [commitData]);

  const prependTx = useCallback((tx: Record<string, unknown>) => {
    enqueue(async () => {
      const rec = await toRecord("transactions", tx);
      const response: any = await apiFetch("/v1/admin/transactions", {
        method: "POST",
        body: JSON.stringify(rec),
      });
      const panel = fromRecord("transactions", response, dataRef.current, meIdRef.current);
      commitData((prev) =>
        prev.transactions.some((t) => t.id === panel.id)
          ? prev
          : { ...prev, transactions: [panel, ...prev.transactions] },
      );
    });
  }, [commitData, enqueue, toRecord]);

  const resetData = useCallback(() => {
    enqueue(async () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      await loadBootstrap();
    });
  }, [enqueue, loadBootstrap]);

  if (needsLogin) {
    return <LoginScreen onDone={loadBootstrap} />;
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100 p-6 dark:bg-neutral-950">
        <div className="max-w-md text-center">
          <p className="text-base font-bold">
            {loadError ? "اتصال به پایگاه‌داده برقرار نشد" : "در حال اتصال به پایگاه‌داده…"}
          </p>
          {loadError ? (
            <>
              <p className="mt-2 text-sm leading-6 text-neutral-500">{loadError}</p>
              <p className="mt-1 text-xs leading-5 text-neutral-400">API باید روی پورت ۴۰۰۰ اجرا شود؛ بعد دوباره تلاش کنید.</p>
              <button
                onClick={() => loadBootstrap().catch((e) => setLoadError(e instanceof Error ? e.message : "خطا"))}
                className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                تلاش دوباره
              </button>
            </>
          ) : (
            <p className="mt-2 text-sm text-neutral-500">داده‌های پنل از API خوانده می‌شوند.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <Ctx.Provider
      value={{ data, hydrated, update, add, remove, setCms, setStore, setPermissions, log, prependTx, resetData }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAdminData(): AdminStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdminData باید داخل AdminDataProvider استفاده شود");
  return ctx;
}

export { nextId };
