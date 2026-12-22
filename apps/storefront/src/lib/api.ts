import type { components } from "@darokhane/contracts";

export type HomeDto = components["schemas"]["HomeDto"];
export type ProductDto = components["schemas"]["ProductDto"];
export type ProductDetailDto = components["schemas"]["ProductDetailDto"];
export type ProductPageDto = components["schemas"]["ProductPageDto"];
export type SearchResultDto = components["schemas"]["SearchResultDto"];
export type CategoryDto = components["schemas"]["CategoryDto"];
export type VehicleDto = components["schemas"]["VehicleDto"];
export type BrandDto = components["schemas"]["BrandDto"];
export type CartDto = components["schemas"]["CartDto"];
export type SaleUnitDto = components["schemas"]["SaleUnitDto"];

const API_BASE = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000";

const fallbackHome: HomeDto = {
  texts: {
    storeName: "داروخانه خودرو",
    phone: "۰۲۱-۹۱۰۰۹۱۰۰",
    address: "تهران، خیابان چراغ برق، پاساژ قطعه، طبقه دوم، واحد ۱۲",
    email: "info@darokhane-khodro.ir",
    about: "مرجع تخصصی قطعات یدکی خودروهای داخلی و وارداتی با گارانتی اصالت کالا و ارسال سراسری.",
    footer: "© داروخانه خودرو — تمامی حقوق محفوظ است.",
    contactText: "برای مشاوره انتخاب قطعه، شماره فنی یا VIN خودرو را ارسال کنید.",
  },
  theme: { primary: "#059669", accent: "#f59e0b", button: "#059669", background: "#ffffff" },
  sections: [
    { key: "hero", label: "هیرو", isEnabled: true },
    { key: "announcement", label: "نوار تبلیغاتی هدر", isEnabled: true },
    { key: "categories", label: "دسته‌بندی‌ها", isEnabled: true },
    { key: "garage", label: "خودروی من", isEnabled: true },
    { key: "bestsellers", label: "پرفروش‌ترین‌ها", isEnabled: true },
    { key: "banner1", label: "بنر بین سکشن‌ها", isEnabled: true },
    { key: "wholesaleCta", label: "همکاری عمده", isEnabled: true },
    { key: "brands", label: "برندها", isEnabled: false },
    { key: "faq", label: "پرسش‌های متداول", isEnabled: true },
  ],
  heroSlides: [],
  announcements: [],
  banners: [],
  faqs: [],
  categories: [],
  brands: [],
  vehicles: [],
  freeShippingThreshold: 0,
};

async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json", ...(init.headers ?? {}) },
    ...init,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return (await res.json()) as T;
}

export async function fetchHome(): Promise<HomeDto> {
  try {
    return await serverFetch<HomeDto>("/v1/storefront/home", {
      next: { tags: ["home"] },
    });
  } catch {
    return fallbackHome;
  }
}

export interface ProductQuery {
  category?: string;
  brand?: string;
  vehicle?: string;
  q?: string;
  inStock?: boolean;
  sort?: "bestselling" | "newest" | "price-asc" | "price-desc";
  page?: number;
  pageSize?: number;
}

export async function fetchProducts(query: ProductQuery = {}): Promise<ProductPageDto> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== "" && v !== false) params.set(k, String(v));
  }
  const qs = params.toString();
  try {
    return await serverFetch<ProductPageDto>(`/v1/products${qs ? `?${qs}` : ""}`, {
      next: { tags: ["products"] },
    });
  } catch {
    return { items: [], total: 0, page: query.page ?? 1, pageSize: query.pageSize ?? 12 };
  }
}

export async function fetchProduct(slug: string): Promise<ProductDetailDto | null> {
  try {
    return await serverFetch<ProductDetailDto>(`/v1/products/${encodeURIComponent(slug)}`, {
      next: { tags: ["products", `product:${slug}`] },
    });
  } catch {
    return null;
  }
}

/** فراخوانی از مرورگر؛ از پروکسی /api فروشگاه می‌گذرد تا کوکی سبد و نشست روی همان دامنه بماند. */
export async function apiClient<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
    ...init,
  });
  const body: { message?: string | string[] } | null = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.message ?? `خطای سرور (${res.status})`;
    throw new Error(Array.isArray(message) ? message.join(" — ") : String(message));
  }
  return body as T;
}
