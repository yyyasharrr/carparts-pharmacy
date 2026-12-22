export type ProductStatus = "فعال" | "غیرفعال";

export interface SaleUnit {
  id: string;
  name: string; // بسته، کارتن، جفت…
  perUnit: number; // تعداد واحد پایه در هر واحد فروش
  stock: number; // موجودی به همان واحد فروش — جدا از موجودی عددی
  retailPrice: number; // ریال — قیمت فروش هر واحد
  wholesalePrice: number; // ریال — قیمت عمده هر واحد
  wholesaleStock?: number; // موجودی عمده همین واحد فروش (جدا از موجودی خرده واحد)
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  partNumber: string;
  oem: string[];
  barcode: string;
  retailPrice: number; // ریال
  wholesalePrice: number; // ریال
  purchasePrice: number; // ریال — فقط پرسنل
  wholesaleStock?: number; // موجودی عمده محصول (جدا از موجودی خرده/پایه)
  stock: number;
  saleUnits?: SaleUnit[]; // واحدهای فروش بسته‌ای با موجودی و قیمت جدا (اختیاری)
  lowThreshold: number;
  status: ProductStatus;
  condition: "نو" | "استوک";
  warranty: string;
  compatibleVehicleIds: string[];
  image?: string; // تصویر اصلی محصول (= اولین آیتم images): لینک یا داده آپلود (data URL)
  video?: string; // ویدیوی اصلی محصول (= اولین آیتم videos)
  images?: string[]; // گالری تصاویر محصول
  videos?: string[]; // گالری ویدیوهای محصول
  hue: number;
}

/** همه تصاویر محصول (گالری) با حذف تکراری‌ها؛ تصویر اصلی اولین آیتم است */
export function productImages(p: Pick<Product, "image" | "images">): string[] {
  const out: string[] = [];
  for (const u of [...(p.images ?? []), ...(p.image ? [p.image] : [])]) {
    const v = (u ?? "").trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/** همه ویدیوهای محصول (گالری) با حذف تکراری‌ها */
export function productVideos(p: Pick<Product, "video" | "videos">): string[] {
  const out: string[] = [];
  for (const u of [...(p.videos ?? []), ...(p.video ? [p.video] : [])]) {
    const v = (u ?? "").trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

export function productWholesaleStock(p: Pick<Product, "stock" | "wholesaleStock">): number {
  return p.wholesaleStock ?? p.stock;
}

export function unitWholesaleStock(u: Pick<SaleUnit, "stock" | "wholesaleStock">): number {
  return u.wholesaleStock ?? u.stock;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  trim: string;
  year: string;
  engine: string;
  gearbox: string;
  engineVolume?: string;
  power?: string;
  torque?: string;
  fuelConsumption?: string;
  acceleration?: string;
  topSpeed?: string;
  tankCapacity?: string;
  trunkVolume?: string;
}

export interface Category {
  id: string;
  name: string;
  parent: string;
  order: number;
  active: boolean;
  hue: number;
}

export interface PackItem { productId: string; qty: number }
export interface Pack {
  id: string;
  name: string;
  description: string;
  items: PackItem[];
  price: number;
  wholesalePrice: number;
  active: boolean;
}

export interface StockMovement {
  id: string;
  title: string;
  productName: string;
  delta: number;
  unit?: string; // واحد گردش: عدد، بسته، کارتن…
  warehouse: string;
  date: string;
  ref: string;
}

export interface OrderItem { name: string; qty: number; price: number; unit?: string }
export interface OrderHistory { label: string; time: string }
export interface Order {
  id: string;
  number: string;
  customerId: string;
  customerName: string;
  customerType: "خرده" | "عمده";
  phone: string;
  address: string;
  city: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  shippingCost: number;
  carrier: string;
  tracking: string;
  createdAt: string;
  items: OrderItem[];
  history: OrderHistory[];
}

export interface Customer {
  id: string;
  name: string;
  type: "خرده" | "عمده";
  phone: string;
  email: string;
  city: string;
  address: string;
  status: "فعال" | "مسدود";
  businessName: string;
  discountPercent: number;
  vehicles: string[];
  joinedAt: string;
}

export interface TicketMessage { from: "customer" | "agent" | "internal"; text: string; time: string; images?: string[] }
export interface Ticket {
  id: string;
  subject: string;
  customerName: string;
  phone: string;
  priority: string;
  status: string;
  orderNumber: string;
  createdAt: string;
  attachments: string[];
  messages: TicketMessage[];
}

export interface ReturnMessage { from: "customer" | "agent"; text: string; time: string; images?: string[] }

export interface ReturnRequest {
  id: string;
  orderNumber: string;
  customerName: string;
  productName: string;
  type: "مرجوعی" | "گارانتی";
  reason: string;
  description: string;
  status: string;
  docs: string[];
  inspection: string[];
  managerNote: string;
  result: string;
  disposition: string;
  createdAt: string;
  amount: number;
  messages?: ReturnMessage[];
}

export interface WholesaleApplication {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  city: string;
  address: string;
  status: "جدید" | "در حال بررسی" | "تأییدشده" | "ردشده";
  docs: string[];
  submittedAt: string;
  note: string;
}

export interface Transaction {
  id: string;
  kind: string;
  gateway: string;
  orderNumber: string;
  customerName: string;
  amount: number;
  status: string;
  ref: string;
  date: string;
}

export interface Expense { id: string; title: string; category: string; amount: number; date: string; note: string }

export interface Staff { id: string; name: string; role: string; phone: string; status: "فعال" | "غیرفعال"; lastLogin: string; totp: boolean }

export type LogLevel = "info" | "warn" | "error";
export interface AuditEntry { id: string; actor: string; action: string; entity: string; time: string; ts?: number; level?: LogLevel; ip?: string; device?: string; details?: string }

export interface HeroSlide { id: string; title: string; description: string; imageLabel: string; buttonText: string; buttonHref: string; type: "اسلایدی" | "ویدیویی"; active: boolean }
export interface Banner { id: string; title: string; placement: string; buttonText: string; link: string; from: string; to: string; active: boolean; hue: number }
export interface Announcement { id: string; text: string; link: string; active: boolean }
export interface HomepageSection { key: string; label: string; enabled: boolean }
export interface FaqItem { id: string; question: string; answer: string; active: boolean }
export interface CmsVersion { id: string; label: string; status: "منتشرشده" | "پیش‌نویس"; date: string; by: string }

export interface CmsState {
  heroSlides: HeroSlide[];
  banners: Banner[];
  announcements: Announcement[];
  homepageSections: HomepageSection[];
  texts: { storeName: string; phone: string; address: string; email: string; about: string; footer: string; contactText: string };
  faqs: FaqItem[];
  theme: { primary: string; accent: string; button: string; background: string };
  versions: CmsVersion[];
}

export interface StoreSettings { name: string; phone: string; address: string; email: string; currency: string; timezone: string }
export interface Integration { id: string; name: string; description: string; status: "متصل" | "قطع"; detail: string }

export const ARTICLE_CATEGORIES = ["راهنمای خرید", "نگهداری خودرو", "عیب‌یابی", "آموزش نصب و تعویض", "اخبار و اطلاعیه"] as const;

export interface Article {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  image?: string;
  author: string;
  status: "منتشرشده" | "پیش‌نویس";
  featured?: boolean;
  date: string;
  readMinutes: number;
}

export interface DiagOption { label: string; next?: string; diagnosisId?: string }
export interface DiagQuestion { id: string; text: string; options: DiagOption[] }
export interface Diagnosis {
  id: string; title: string; causes: string[]; steps: string[]; relatedProduct: string; difficulty: string; danger: "کم" | "متوسط" | "بالا";
}
export interface DiagGuide {
  id: string; symptom: string; description: string; active: boolean; startId: string;
  questions: DiagQuestion[]; diagnoses: Diagnosis[];
}

export interface AdminData {
  products: Product[];
  vehicles: Vehicle[];
  categories: Category[];
  packs: Pack[];
  movements: StockMovement[];
  orders: Order[];
  customers: Customer[];
  tickets: Ticket[];
  returns: ReturnRequest[];
  wholesaleApps: WholesaleApplication[];
  transactions: Transaction[];
  expenses: Expense[];
  staff: Staff[];
  audit: AuditEntry[];
  cms: CmsState;
  store: StoreSettings;
  integrations: Integration[];
  articles: Article[];
  diagnostics: DiagGuide[];
  /** نقش فارسی → بخش فارسی پنل → دسترسی دارد؟ */
  permissions: Record<string, Record<string, boolean>>;
}

const p = (
  id: string, name: string, brand: string, category: string, sku: string, partNumber: string,
  oem: string[], retail: number, wholesale: number, purchase: number, stock: number, low: number,
  compatible: string[], hue: number, extra: Partial<Product> = {},
): Product => ({
  id, name, brand, category, sku, partNumber, oem,
  barcode: `626${100000 + Number(id.slice(1)) * 137}`,
  retailPrice: retail, wholesalePrice: wholesale, purchasePrice: purchase,
  stock, lowThreshold: low, status: "فعال", condition: "نو", warranty: "گارانتی اصالت و سلامت فیزیکی",
  compatibleVehicleIds: compatible, hue, ...extra,
});

/** تصویر نمونه برای نمایش آپلود تصویر مشتری در چت (در نسخه واقعی از آپلود کاربر می‌آید) */
const demoPhoto = (label: string, hue: number, kind: "disc" | "battery") => {
  const art =
    kind === "disc"
      ? `<circle cx="300" cy="185" r="105" fill="#c9ced6"/><circle cx="300" cy="185" r="62" fill="#9aa1a9"/><circle cx="300" cy="185" r="22" fill="#6b7280"/>${[0, 60, 120, 180, 240, 300].map((a) => { const r = (a * Math.PI) / 180; return `<circle cx="${(300 + 82 * Math.cos(r)).toFixed(1)}" cy="${(185 + 82 * Math.sin(r)).toFixed(1)}" r="9" fill="#575e66"/>`; }).join("")}`
      : `<rect x="185" y="125" width="230" height="135" rx="14" fill="#2f6f4f"/><rect x="218" y="102" width="34" height="28" rx="5" fill="#9aa1a9"/><rect x="348" y="102" width="34" height="28" rx="5" fill="#b91c1c"/><rect x="208" y="155" width="92" height="54" rx="6" fill="#d7e8dd"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 45% 79%)"/><stop offset="1" stop-color="hsl(${hue} 45% 57%)"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/>${art}<rect x="72" y="313" width="456" height="47" rx="23" fill="#111827" opacity="0.74"/><text x="300" y="344" font-family="Tahoma, sans-serif" font-size="20" fill="#ffffff" text-anchor="middle">${label}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};

export function seedData(): AdminData {
  return {
    products: [
      p("p1", "لنت ترمز جلو پژو ۲۰۶ تیپ ۵", "تکستار", "سیستم ترمز", "DK-BRK-206", "4253.34", ["425334", "4253.33"], 18900000, 16500000, 13200000, 42, 10, ["v206", "v207"], 200, { image: demoPhoto("لنت ترمز جلو پژو ۲۰۶ تیپ ۵", 200, "disc"), images: [demoPhoto("لنت ترمز جلو پژو ۲۰۶ تیپ ۵", 200, "disc"), demoPhoto("لنت ترمز جلو پژو ۲۰۶ — نمای جانبی", 185, "disc")], wholesaleStock: 18, saleUnits: [{ id: "su1", name: "بسته", perUnit: 4, stock: 25, wholesaleStock: 6, retailPrice: 75600000, wholesalePrice: 66000000 }] }),
      p("p2", "دیسک چرخ جلو پراید", "عظام", "سیستم ترمز", "DK-BRK-PRD", "PRD-D200", ["502-102"], 9800000, 8500000, 6900000, 18, 8, ["vpride"], 215),
      p("p3", "شمع موتور پایه کوتاه NGK — بسته ۴ عددی", "NGK", "موتور", "DK-ENG-NGK4", "BKR6E-6962", ["6962"], 3900000, 3400000, 2600000, 120, 30, ["v206", "vpride", "vsamand"], 160, { saleUnits: [{ id: "su2", name: "کارتن", perUnit: 10, stock: 2, retailPrice: 39000000, wholesalePrice: 34000000 }] }),
      p("p4", "فیلتر روغن پژو ۴۰۵", "سرکان", "فیلترها", "DK-FLT-405", "SF-4005", [], 1450000, 1200000, 900000, 200, 50, ["v405", "vsamand"], 35, { saleUnits: [{ id: "su3", name: "کارتن", perUnit: 12, stock: 18, retailPrice: 17400000, wholesalePrice: 14400000 }] }),
      p("p5", "باتری ۶۰ آمپر L2 صبا باتری", "صباباتری", "برق و باتری", "DK-BAT-60", "SB-L260", [], 48000000, 44000000, 39000000, 9, 5, ["v206", "vpride", "vdena"], 265, { image: demoPhoto("باتری ۶۰ آمپر صبا", 265, "battery"), images: [demoPhoto("باتری ۶۰ آمپر صبا", 265, "battery"), demoPhoto("باتری صبا — برچسب مشخصات", 150, "battery")], wholesaleStock: 4 }),
      p("p6", "کمک فنر جلو پژو ۴۰۵ — جفت", "عظام", "تعلیق", "DK-SUS-405", "OZ-405F", ["405-290"], 21500000, 19200000, 15800000, 3, 6, ["v405"], 185),
      p("p7", "کیت تسمه تایم دنا EF7", "رایکالتون", "موتور", "DK-ENG-TM-DN", "RT-EF7-118", ["118-16"], 32000000, 28500000, 23100000, 14, 6, ["vdena", "vsamand"], 150),
      p("p8", "واتر پمپ پراید", "عظام", "موتور", "DK-ENG-WP-PR", "OZ-WPP", ["130-700"], 8900000, 7700000, 5900000, 26, 10, ["vpride"], 195),
      p("p9", "چراغ جلو راست سمند LX", "جمع‌ساز", "بدنه و چراغ", "DK-BDY-SM-R", "JS-SM-LX-R", [], 14200000, 12800000, 10400000, 7, 4, ["vsamand"], 230),
      p("p10", "رادیاتور آب پراید مسی", "والئو", "موتور", "DK-ENG-RD-PR", "VL-PRD-RAD", [], 19600000, 17500000, 14200000, 11, 5, ["vpride"], 175, { status: "غیرفعال" }),
      p("p11", "کیت کلاچ پژو ۲۰۶ تیپ ۵", "والئو", "موتور", "DK-ENG-CL-206", "VL-206-KIT", ["826-211"], 27800000, 24400000, 19800000, 16, 6, ["v206", "v207"], 145),
      p("p12", "سنسور اکسیژن دنا EF7", "بوش", "برق و باتری", "DK-ELC-O2DN", "BO-0258", ["025800"], 11400000, 9900000, 7600000, 0, 5, ["vdena", "vsamand"], 280),
      p("p13", "فیلتر هوای موتور پژو ۲۰۶", "سرکان", "فیلترها", "DK-FLT-206A", "SF-206A", [], 1800000, 1500000, 1100000, 85, 25, ["v206", "v207"], 45),
    ],
    vehicles: [
      { id: "v206", brand: "پژو", model: "۲۰۶", trim: "تیپ ۵", year: "۱۳۹۵ تا ۱۴۰۲", engine: "TU5 — ۱.۶ لیتری", gearbox: "دستی ۵ سرعته و اتوماتیک", engineVolume: "۱.۶ لیتر", power: "۱۰۵ اسب بخار", torque: "۱۴۲ نیوتن‌متر", fuelConsumption: "۶.۴ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۱.۴ ثانیه", topSpeed: "۱۹۰ کیلومتر بر ساعت", tankCapacity: "۵۰ لیتر", trunkVolume: "۲۴۵ لیتر" },
      { id: "v207", brand: "پژو", model: "۲۰۷", trim: "دنده‌ای و اتوماتیک", year: "۱۳۹۸ تا ۱۴۰۴", engine: "TU5P — ۱.۶ لیتری", gearbox: "دستی ۵ سرعته و اتوماتیک", engineVolume: "۱.۶ لیتر", power: "۱۱۳ اسب بخار", torque: "۱۴۴ نیوتن‌متر", fuelConsumption: "۶.۶ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۱.۶ ثانیه", topSpeed: "۱۹۰ کیلومتر بر ساعت", tankCapacity: "۵۰ لیتر", trunkVolume: "۲۴۵ لیتر" },
      { id: "vpride", brand: "سایپا", model: "پراید ۱۳۱", trim: "SE", year: "۱۳۹۰ تا ۱۳۹۹", engine: "M13 — ۱.۳ لیتری", gearbox: "دستی ۵ سرعته", engineVolume: "۱.۳ لیتر", power: "۷۱ اسب بخار", torque: "۱۰۸ نیوتن‌متر", fuelConsumption: "۶.۴ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۳.۵ ثانیه", topSpeed: "۱۷۰ کیلومتر بر ساعت", tankCapacity: "۴۰ لیتر", trunkVolume: "۳۷۰ لیتر" },
      { id: "v405", brand: "پژو", model: "۴۰۵", trim: "SLX / GLX", year: "۱۳۸۵ تا ۱۳۹۹", engine: "XU7 — ۱.۸ لیتری", gearbox: "دستی ۵ سرعته", engineVolume: "۱.۸ لیتر", power: "۱۰۰ اسب بخار", torque: "۱۵۳ نیوتن‌متر", fuelConsumption: "۸.۲ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۳.۵ ثانیه", topSpeed: "۱۹۰ کیلومتر بر ساعت", tankCapacity: "۷۰ لیتر", trunkVolume: "۴۷۰ لیتر" },
      { id: "vdena", brand: "ایران‌خودرو", model: "دنا پلاس", trim: "توربو", year: "۱۳۹۹ تا ۱۴۰۴", engine: "EF7 توربو — ۱.۷ لیتری", gearbox: "دستی ۶ سرعته و اتوماتیک", engineVolume: "۱.۷ لیتر", power: "۱۵۰ اسب بخار", torque: "۲۱۵ نیوتن‌متر", fuelConsumption: "۷.۹ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۰ ثانیه", topSpeed: "۲۰۵ کیلومتر بر ساعت", tankCapacity: "۶۰ لیتر", trunkVolume: "۵۰۰ لیتر" },
      { id: "vsamand", brand: "ایران‌خودرو", model: "سمند LX", trim: "EF7", year: "۱۳۸۸ تا ۱۴۰۱", engine: "EF7 — ۱.۷ لیتری", gearbox: "دستی ۵ سرعته", engineVolume: "۱.۷ لیتر", power: "۱۱۵ اسب بخار", torque: "۱۵۷ نیوتن‌متر", fuelConsumption: "۷.۴ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۲ ثانیه", topSpeed: "۱۹۰ کیلومتر بر ساعت", tankCapacity: "۶۶ لیتر", trunkVolume: "۵۰۰ لیتر" },
      { id: "vshahin", brand: "سایپا", model: "شاهین", trim: "G", year: "۱۴۰۰ تا ۱۴۰۴", engine: "M15T — ۱.۵ لیتری توربو", gearbox: "دستی ۵ سرعته", engineVolume: "۱.۵ لیتر", power: "۱۱۰ اسب بخار", torque: "۱۷۸ نیوتن‌متر", fuelConsumption: "۷.۲ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۲.۳ ثانیه", topSpeed: "۱۹۰ کیلومتر بر ساعت", tankCapacity: "۴۱ لیتر", trunkVolume: "۴۲۰ لیتر" },
      { id: "vquick", brand: "سایپا", model: "کوییک", trim: "R پلاس", year: "۱۴۰۱ تا ۱۴۰۴", engine: "M15 — ۱.۵ لیتری", gearbox: "دستی ۵ سرعته", engineVolume: "۱.۵ لیتر", power: "۸۷ اسب بخار", torque: "۱۲۸ نیوتن‌متر", fuelConsumption: "۷ لیتر در ۱۰۰ کیلومتر", acceleration: "۱۳ ثانیه", topSpeed: "۱۷۰ کیلومتر بر ساعت", tankCapacity: "۴۲ لیتر", trunkVolume: "۲۲۵ لیتر" },
    ],
    categories: [
      { id: "c1", name: "سیستم ترمز", parent: "—", order: 1, active: true, hue: 205 },
      { id: "c2", name: "موتور و تایمینگ", parent: "—", order: 2, active: true, hue: 155 },
      { id: "c3", name: "تعلیق و جلوبندی", parent: "—", order: 3, active: true, hue: 185 },
      { id: "c4", name: "برق و باتری", parent: "—", order: 4, active: true, hue: 265 },
      { id: "c5", name: "بدنه و چراغ", parent: "—", order: 5, active: true, hue: 230 },
      { id: "c6", name: "فیلترها", parent: "—", order: 6, active: true, hue: 40 },
      { id: "c7", name: "لنت ترمز", parent: "سیستم ترمز", order: 1, active: true, hue: 200 },
      { id: "c8", name: "تسمه و تایمینگ", parent: "موتور و تایمینگ", order: 2, active: false, hue: 150 },
    ],
    packs: [
      { id: "pk1", name: "پک سرویس دوره‌ای پژو ۲۰۶", description: "فیلتر روغن + فیلتر هوا + شمع موتور", items: [{ productId: "p4", qty: 1 }, { productId: "p13", qty: 1 }, { productId: "p3", qty: 1 }], price: 6900000, wholesalePrice: 5900000, active: true },
      { id: "pk2", name: "پک عمده تعویض لنت پراید (کارتن ۱۰ عددی)", description: "مناسب تعمیرگاه‌ها — فروش کارتن کامل", items: [{ productId: "p1", qty: 1 }, { productId: "p2", qty: 1 }], price: 27900000, wholesalePrice: 24000000, active: true },
    ],
    movements: [
      { id: "m1", title: "رسید خرید از تأمین‌کننده", productName: "لنت ترمز جلو پژو ۲۰۶", delta: 24, warehouse: "انبار مرکزی", date: "امروز ۰۸:۴۰", ref: "PR-1042" },
      { id: "m2", title: "رزرو و خروج سفارش", productName: "باتری ۶۰ آمپر صبا", delta: -2, warehouse: "انبار مرکزی", date: "امروز ۰۹:۱۵", ref: "SO-8821" },
      { id: "m3", title: "برگشت از مرجوعی تأییدشده", productName: "فیلتر روغن پژو ۴۰۵", delta: 1, warehouse: "انبار مرکزی", date: "دیروز ۱۷:۲۰", ref: "RT-331" },
      { id: "m4", title: "تعدیل موجودی با سند مدیر انبار", productName: "کمک فنر جلو پژو ۴۰۵", delta: -1, warehouse: "انبار تهران", date: "دیروز ۱۲:۰۵", ref: "ADJ-77" },
    ],
    customers: [
      { id: "cu1", name: "رضا محمدی", type: "خرده", phone: "09123456789", email: "reza@example.ir", city: "تهران", address: "تهران، صادقیه، بلوار فردوس، پلاک ۱۲", status: "فعال", businessName: "", discountPercent: 0, vehicles: ["پژو ۲۰۶ تیپ ۵"], joinedAt: "۱۴۰۳/۰۲/۱۴" },
      { id: "cu2", name: "علی حسینی — تعمیرگاه حسینی", type: "عمده", phone: "09351234567", email: "hoseini@shop.ir", city: "کرج", address: "کرج، گوهردشت، خیابان اصلی، پلاک ۴", status: "فعال", businessName: "تعمیرگاه حسینی", discountPercent: 12, vehicles: ["پراید ۱۳۱"], joinedAt: "۱۴۰۲/۰۸/۰۲" },
      { id: "cu3", name: "مریم کریمی", type: "خرده", phone: "09021234567", email: "maryam@example.ir", city: "مشهد", address: "مشهد، احمدآباد، کوچه ۸", status: "فعال", businessName: "", discountPercent: 0, vehicles: ["سمند LX"], joinedAt: "۱۴۰۴/۰۱/۱۹" },
      { id: "cu4", name: "فروشگاه یدک پارس (شرکت)", type: "عمده", phone: "02188997766", email: "sales@yadakpars.ir", city: "تهران", address: "تهران، چراغ برق، پاساژ ...", status: "فعال", businessName: "یدک پارس", discountPercent: 18, vehicles: [], joinedAt: "۱۴۰۱/۱۱/۲۰" },
      { id: "cu5", name: "سعید احمدی", type: "خرده", phone: "09199887766", email: "", city: "اصفهان", address: "اصفهان، مرداویج", status: "مسدود", businessName: "", discountPercent: 0, vehicles: ["دنا پلاس توربو"], joinedAt: "۱۴۰۴/۰۵/۰۳" },
    ],
    orders: [
      { id: "o1", number: "DK-8824", customerId: "cu1", customerName: "رضا محمدی", customerType: "خرده", phone: "09123456789", address: "تهران، صادقیه، بلوار فردوس، پلاک ۱۲", city: "تهران", status: "جدید", paymentStatus: "پرداخت‌شده", paymentMethod: "درگاه زیبال", total: 18900000, shippingCost: 450000, carrier: "—", tracking: "—", createdAt: "امروز ۰۹:۴۲", items: [{ name: "لنت ترمز جلو پژو ۲۰۶ تیپ ۵", qty: 1, price: 18900000 }], history: [{ label: "ثبت سفارش در سایت", time: "امروز ۰۹:۴۲" }] },
      { id: "o2", number: "DK-8823", customerId: "cu2", customerName: "تعمیرگاه حسینی", customerType: "عمده", phone: "09351234567", address: "کرج، گوهردشت", city: "کرج", status: "آماده پردازش", paymentStatus: "پرداخت‌شده", paymentMethod: "حواله بانکی", total: 63800000, shippingCost: 0, carrier: "باربری", tracking: "—", createdAt: "امروز ۰۸:۱۵", items: [{ name: "دیسک چرخ جلو پراید", qty: 4, price: 8500000 }, { name: "فیلتر روغن پژو ۴۰۵", qty: 1, price: 14400000, unit: "کارتن ۱۲ عددی" }, { name: "واتر پمپ پراید", qty: 2, price: 7700000 }], history: [{ label: "ثبت سفارش و پرداخت حواله بانکی", time: "امروز ۰۸:۱۵" }, { label: "تأیید موجودی توسط انبار", time: "امروز ۰۸:۴۰" }] },
      { id: "o3", number: "DK-8822", customerId: "cu3", customerName: "مریم کریمی", customerType: "خرده", phone: "09021234567", address: "مشهد، احمدآباد", city: "مشهد", status: "در انتظار پرداخت", paymentStatus: "در انتظار", paymentMethod: "درگاه زرین‌پال", total: 48000000, shippingCost: 650000, carrier: "تیپاکس", tracking: "—", createdAt: "امروز ۰۷:۵۸", items: [{ name: "باتری ۶۰ آمپر L2 صبا باتری", qty: 1, price: 48000000 }], history: [{ label: "ثبت سفارش در سایت", time: "امروز ۰۷:۵۸" }] },
      { id: "o4", number: "DK-8819", customerId: "cu4", customerName: "یدک پارس", customerType: "عمده", phone: "02188997766", address: "تهران، چراغ برق", city: "تهران", status: "ارسال‌شده", paymentStatus: "پرداخت‌شده", paymentMethod: "درگاه زیبال", total: 107200000, shippingCost: 0, carrier: "تیپاکس", tracking: "TPX-778812", createdAt: "دیروز ۱۶:۲۰", items: [{ name: "کیت کلاچ پژو ۲۰۶ تیپ ۵", qty: 3, price: 24400000 }, { name: "شمع موتور NGK بسته ۴ عددی", qty: 10, price: 3400000, unit: "بسته ۴ عددی" }], history: [{ label: "ثبت سفارش", time: "دیروز ۱۶:۲۰" }, { label: "ارسال با تیپاکس و کد رهگیری TPX-778812", time: "دیروز ۱۸:۰۵" }] },
      { id: "o5", number: "DK-8815", customerId: "cu1", customerName: "رضا محمدی", customerType: "خرده", phone: "09123456789", address: "تهران، صادقیه", city: "تهران", status: "تحویل‌شده", paymentStatus: "پرداخت‌شده", paymentMethod: "درگاه زیبال", total: 3900000, shippingCost: 450000, carrier: "تیپاکس", tracking: "TPX-778001", createdAt: "۲ روز پیش ۱۱:۳۰", items: [{ name: "شمع موتور پایه کوتاه NGK", qty: 1, price: 3900000 }], history: [{ label: "تحویل به مشتری", time: "دیروز ۱۰:۰۰" }] },
      { id: "o6", number: "DK-8810", customerId: "cu3", customerName: "مریم کریمی", customerType: "خرده", phone: "09021234567", address: "مشهد، احمدآباد", city: "مشهد", status: "لغوشده", paymentStatus: "بازپرداخت‌شده", paymentMethod: "درگاه زرین‌پال", total: 1450000, shippingCost: 0, carrier: "—", tracking: "—", createdAt: "۳ روز پیش", items: [{ name: "فیلتر روغن پژو ۴۰۵", qty: 1, price: 1450000 }], history: [{ label: "لغو توسط مشتری پیش از پردازش", time: "۳ روز پیش" }] },
    ],
    tickets: [
      { id: "t1", subject: "سازگاری لنت ۲۰۶ با مدل اتوماتیک؟", customerName: "رضا محمدی", phone: "09123456789", priority: "عادی", status: "جدید", orderNumber: "DK-8824", createdAt: "امروز ۱۰:۰۵", attachments: [], messages: [{ from: "customer", text: "سلام، لنت جلو ۲۰۶ تیپ ۵ برای ۲۰۷ اتوماتیک هم می‌خورد؟ عکس لنت فعلی را فرستادم:", time: "امروز ۱۰:۰۵", images: [demoPhoto("لنت ترمز جلو — عکس ارسالی مشتری", 200, "disc")] }] },
      { id: "t2", subject: "پیگیری ارسال سفارش عمده کرج", customerName: "تعمیرگاه حسینی", phone: "09351234567", priority: "بالا", status: "در حال بررسی", orderNumber: "DK-8823", createdAt: "امروز ۰۸:۳۰", attachments: ["رسید-پرداخت.jpg"], messages: [{ from: "customer", text: "سفارش امروز صبح ثبت شد، کی ارسال می‌شود؟", time: "امروز ۰۸:۳۰" }, { from: "agent", text: "در حال آماده‌سازی در انبار است و امروز ارسال می‌شود.", time: "امروز ۰۸:۵۵" }] },
      { id: "t3", subject: "صدای تق‌تق بعد از تعویض کمک فنر", customerName: "مریم کریمی", phone: "09021234567", priority: "عادی", status: "پاسخ‌داده‌شده", orderNumber: "DK-8790", createdAt: "دیروز ۱۵:۴۰", attachments: [], messages: [{ from: "customer", text: "بعد از تعویض کمک فنر جلو صدا می‌دهد، راهنمایی می‌کنید؟", time: "دیروز ۱۵:۴۰" }, { from: "agent", text: "احتمالاً نیاز به بررسی توپی سر کمک دارد؛ اگر ادامه داشت درخواست گارانتی ثبت کنید.", time: "دیروز ۱۶:۱۰" }, { from: "internal", text: "مشتری VIP — اولویت ماندگاری بالا.", time: "دیروز ۱۶:۱۲" }] },
      { id: "t4", subject: "درخواست فاکتور رسمی خرید عمده", customerName: "یدک پارس", phone: "02188997766", priority: "بالا", status: "بسته‌شده", orderNumber: "DK-8819", createdAt: "۲ روز پیش", attachments: ["فاکتور-DK8819.pdf"], messages: [{ from: "customer", text: "فاکتور رسمی سفارش آخر را ارسال کنید.", time: "۲ روز پیش" }, { from: "agent", text: "فاکتور در حساب کاربری شما قرار گرفت.", time: "۲ روز پیش" }] },
    ],
    returns: [
      { id: "r1", orderNumber: "DK-8802", customerName: "رضا محمدی", productName: "فیلتر هوای موتور پژو ۲۰۶", type: "مرجوعی", reason: "کالای اشتباه ارسال شده", description: "فیلتر ۴۰۵ به جای ۲۰۶ ارسال شده است.", status: "جدید", docs: ["عکس-کالا.jpg"], inspection: [], managerNote: "", result: "", disposition: "—", createdAt: "امروز ۰۹:۱۰", amount: 1800000 },
      { id: "r2", orderNumber: "DK-8795", customerName: "مریم کریمی", productName: "باتری ۶۰ آمپر صبا", type: "گارانتی", reason: "خرابی در گارانتی", description: "باتری بعد از دو ماه شارژ نگه نمی‌دارد.", status: "در انتظار بررسی", docs: ["برگه-گارانتی.pdf", "عکس-باتری.jpg"], inspection: ["تست-ولتاژ.jpg"], managerNote: "در انتظار نتیجه تست انبار", result: "", disposition: "—", createdAt: "دیروز ۱۳:۲۵", amount: 48000000, messages: [{ from: "customer", text: "باتری بعد از دو ماه شارژ نگه نمی‌دارد؛ عکس بدنه باتری و برچسب گارانتی را ارسال کردم.", time: "دیروز ۱۳:۲۵", images: [demoPhoto("باتری صبا — عکس ارسالی مشتری", 152, "battery")] }, { from: "agent", text: "درخواست بررسی ثبت شد؛ باتری را بدون باز کردن برچسب برای تست ولتاژ به انبار ارسال کنید.", time: "امروز ۱۱:۰۰" }] },
      { id: "r3", orderNumber: "DK-8760", customerName: "تعمیرگاه حسینی", productName: "واتر پمپ پراید", type: "مرجوعی", reason: "نشت آب بعد از نصب", description: "بعد از نصب نشتی دارد.", status: "تأییدشده", docs: [], inspection: ["بازدید-انبار.jpg"], managerNote: "عیب کارخانه تأیید شد", result: "تعویض با قطعه سالم", disposition: "خروج از موجودی و ارسال به تأمین‌کننده", createdAt: "۲ روز پیش", amount: 7700000 },
      { id: "r4", orderNumber: "DK-8741", customerName: "سعید احمدی", productName: "شمع موتور NGK", type: "مرجوعی", reason: "انصراف از خرید", description: "قبل از استفاده منصرف شدم.", status: "ردشده", docs: [], inspection: [], managerNote: "پلمب بسته باز شده بود", result: "رد به علت باز شدن پلمب", disposition: "—", createdAt: "۳ روز پیش", amount: 3900000 },
    ],
    wholesaleApps: [
      { id: "w1", businessName: "اتوسرویس مدرن", ownerName: "جواد رضایی", phone: "09127778899", city: "قم", address: "قم، خیابان انقلاب", status: "جدید", docs: ["جواز-کسب.pdf", "کارت-ملی.jpg"], submittedAt: "امروز ۰۷:۴۰", note: "" },
      { id: "w2", businessName: "فروشگاه یدک شرق", ownerName: "حسین محمدی", phone: "09357778899", city: "تهران", address: "تهران، خیابان ملت", status: "در حال بررسی", docs: ["جواز-کسب.pdf"], submittedAt: "دیروز ۱۸:۰۰", note: "تماس برای راستی‌آزمایی گرفته شد" },
      { id: "w3", businessName: "تعمیرگاه برق خودرو تک", ownerName: "امیر صادقی", phone: "09018889977", city: "شیراز", address: "شیراز، بلوار ...", status: "تأییدشده", docs: ["جواز-کسب.pdf", "اجاره‌نامه.pdf"], submittedAt: "۳ روز پیش", note: "حساب عمده فعال شد" },
      { id: "w4", businessName: "قطعه‌سرای جنوب", ownerName: "کریم احمدی", phone: "09165554433", city: "اهواز", address: "اهواز، بازار ...", status: "ردشده", docs: [], submittedAt: "۴ روز پیش", note: "مدارک ناقص ارسال شد" },
    ],
    transactions: [
      { id: "tx1", kind: "پرداخت سفارش", gateway: "زیبال", orderNumber: "DK-8824", customerName: "رضا محمدی", amount: 19350000, status: "موفق", ref: "ZBL-991208", date: "امروز ۰۹:۴۳" },
      { id: "tx2", kind: "پرداخت سفارش", gateway: "زرین‌پال", orderNumber: "DK-8822", customerName: "مریم کریمی", amount: 48650000, status: "در انتظار", ref: "ZP-778120", date: "امروز ۰۷:۵۹" },
      { id: "tx3", kind: "پرداخت سفارش عمده", gateway: "حواله بانکی", orderNumber: "DK-8799", customerName: "تعمیرگاه حسینی", amount: 60000000, status: "موفق", ref: "TR-550231", date: "دیروز ۱۴:۰۰" },
      { id: "tx4", kind: "بازپرداخت مرجوعی", gateway: "زیبال", orderNumber: "DK-8741", customerName: "سعید احمدی", amount: 3900000, status: "ناموفق", ref: "ZBL-990112", date: "۲ روز پیش" },
      { id: "tx5", kind: "پرداخت سفارش", gateway: "زرین‌پال", orderNumber: "DK-8815", customerName: "رضا محمدی", amount: 4350000, status: "موفق", ref: "ZP-776001", date: "۲ روز پیش" },
    ],
    expenses: [
      { id: "e1", title: "اجاره انبار مرکزی — خرداد", category: "اجاره", amount: 15000000, date: "۱۴۰۵/۰۳/۰۱", note: "پرداخت به مالک انبار" },
      { id: "e2", title: "حقوق پرسنل", category: "حقوق", amount: 28000000, date: "۱۴۰۵/۰۳/۰۵", note: "لیست حقوق ماهانه" },
      { id: "e3", title: "شارژ پیامک کاوه‌نگار", category: "بازاریابی و پیامک", amount: 2500000, date: "۱۴۰۵/۰۳/۰۷", note: "" },
      { id: "e4", title: "ارسال و بسته‌بندی", category: "ارسال", amount: 4500000, date: "۱۴۰۵/۰۳/۱۰", note: "" },
    ],
    staff: [
      { id: "s1", name: "مدیر کل فروشگاه", role: "مدیرکل", phone: "09120000001", status: "فعال", lastLogin: "امروز ۰۸:۰۰", totp: true },
      { id: "s2", name: "سارا کریمی", role: "مدیر فروش و سفارش", phone: "09120000002", status: "فعال", lastLogin: "امروز ۰۹:۱۲", totp: true },
      { id: "s3", name: "محمد انباردار", role: "انباردار", phone: "09120000003", status: "فعال", lastLogin: "امروز ۰۷:۴۵", totp: false },
      { id: "s4", name: "نیلوفر صادقی", role: "پشتیبان", phone: "09120000004", status: "فعال", lastLogin: "دیروز ۱۶:۳۰", totp: false },
      { id: "s5", name: "رضا حسابدار", role: "حسابدار", phone: "09120000005", status: "غیرفعال", lastLogin: "۳ روز پیش", totp: true },
    ],
    audit: [
      { id: "a1", actor: "مدیر فروش", action: "تغییر وضعیت سفارش DK-8819 به ارسال‌شده", entity: "سفارش‌ها", time: "امروز ۱۱:۴۰", level: "info", ip: "5.212.44.90", device: "سافاری — آیفون" },
      { id: "a2", actor: "سیستم", action: "دریافت رویداد رهگیری تیپاکس برای سفارش DK-8819", entity: "سیستم", time: "امروز ۱۱:۳۲", level: "info", details: "کد رهگیری TPX-778812 — تحویل به شعبه مبدا", ip: "185.51.200.14", device: "درگاه تیپاکس" },
      { id: "a3", actor: "انباردار", action: "تعدیل موجودی کمک‌فنر جلو پژو ۴۰۵ با سند ADJ-77", entity: "موجودی", time: "امروز ۱۰:۰۵", level: "info", details: "رسید خرید ۲۴ عدد ثبت شد", ip: "5.212.44.91", device: "مرورگر اج — لپ‌تاپ انبار" },
      { id: "a4", actor: "مدیر کل", action: "ورود به پنل مدیریت با ورود دومرحله‌ای", entity: "امنیت", time: "امروز ۰۸:۰۰", level: "info", ip: "185.51.200.14", device: "مرورگر کروم — ویندوز" },
      { id: "a5", actor: "سیستم", action: "تلاش ورود ناموفق به پنل (گذرواژه اشتباه)", entity: "امنیت", time: "امروز ۰۷:۵۲", level: "warn", details: "حساب «مدیر فروش» — سومین تلاش ناموفق امروز", ip: "31.214.77.9", device: "مرورگر ناشناس" },
      { id: "a6", actor: "حسابدار", action: "ثبت هزینه حمل‌ونقل و بسته‌بندی به مبلغ ۴۵۰٬۰۰۰ تومان", entity: "مالی", time: "دیروز ۱۷:۲۰", level: "info" },
      { id: "a7", actor: "سیستم", action: "بکاپ‌گیری خودکار پایگاه‌داده با موفقیت انجام شد", entity: "سیستم", time: "دیروز ۰۳:۰۰", level: "info", details: "حجم بکاپ ۴۸ مگابایت — نگهداری ۱۴ نسخه اخیر" },
      { id: "a8", actor: "پشتیبان", action: "پاسخ به تیکت «سازگاری لنت ۲۰۶ با مدل اتوماتیک؟»", entity: "پشتیبانی", time: "دیروز ۱۶:۴۵", level: "info", ip: "178.131.12.44", device: "مرورگر کروم — ویندوز" },
      { id: "a9", actor: "مدیر محتوا", action: "انتشار نسخه جدید محتوای سایت (v12)", entity: "محتوای سایت", time: "۲ روز پیش ۱۰:۰۰", level: "info", details: "بازگشت به نسخه قبل از بخش «نسخه‌ها» امکان‌پذیر است" },
      { id: "a10", actor: "سیستم", action: "خطای موقت در همگام‌سازی موجودی انبار ۲", entity: "سیستم", time: "۲ روز پیش ۰۹:۱۵", level: "error", details: "تلاش مجدد خودکار انجام شد و موجودی‌ها در همگام‌سازی بعدی یکسان شدند", ip: "185.51.200.30" },
      { id: "a11", actor: "مدیر فروش", action: "چاپ فاکتور فروش INV-8823 سفارش DK-8823", entity: "مالی", time: "۳ روز پیش ۱۲:۱۰", level: "info" },
      { id: "a12", actor: "مدیر کل", action: "به‌روزرسانی تنظیمات فروشگاه و اتصال درگاه پرداخت", entity: "تنظیمات", time: "۴ روز پیش ۱۵:۳۰", level: "info", details: "درگاه زیبال فعال شد" },
    ],
    cms: {
      heroSlides: [
        { id: "h1", title: "قطعه اصلی خودرو، بدون واسطه", description: "ارسال سریع به سراسر کشور با گارانتی اصالت کالا", imageLabel: "تصویر هیرو — نمای انبار قطعات", buttonText: "مشاهده محصولات", buttonHref: "/products", type: "اسلایدی", active: true },
        { id: "h2", title: "تعمیرکار عزیز، قیمت عمده با یک ورود", description: "پس از تأیید مدارک، لیست قیمت عمده و فروش بسته‌ای برای شما فعال می‌شود", imageLabel: "تصویر هیرو — بخش عمده‌فروشان", buttonText: "درخواست همکاری عمده", buttonHref: "/wholesale", type: "اسلایدی", active: true },
        { id: "h3", title: "ویدیوی معرفی داروخانه خودرو", description: "از انتخاب قطعه تا ارسال درب تعمیرگاه", imageLabel: "ویدیو — کاور هیرو", buttonText: "تماشای ویدیو", buttonHref: "#video", type: "ویدیویی", active: false },
      ],
      banners: [
        { id: "b1", title: "جشنواره لنت و دیسک — تا ۱۲٪ تخفیف عمده", placement: "بین سکشن محصولات", buttonText: "مشاهده جشنواره", link: "/products?cat=brake", from: "۱۴۰۵/۰۳/۰۱", to: "۱۴۰۵/۰۳/۳۱", active: true, hue: 205 },
        { id: "b2", title: "ارسال رایگان سفارش‌های بالای ۵ میلیون تومان", placement: "زیر هیرو", buttonText: "شرایط ارسال", link: "/faq", from: "۱۴۰۵/۰۱/۰۱", to: "۱۴۰۵/۱۲/۲۹", active: true, hue: 160 },
        { id: "b3", title: "باتری با نصب رایگان در تهران", placement: "کنار دسته‌بندی‌ها", buttonText: "خرید باتری", link: "/products?cat=battery", from: "۱۴۰۵/۰۲/۱۵", to: "۱۴۰۵/۰۶/۳۱", active: false, hue: 265 },
      ],
      announcements: [
        { id: "an1", text: "ارسال رایگان سفارش‌های بالای ۵ میلیون تومان", link: "/faq#shipping", active: true },
        { id: "an2", text: "تعمیرگاه‌ها: فروش عمده بسته‌ای و کارتن با پرداخت آنلاین", link: "/wholesale", active: true },
        { id: "an3", text: "پشتیبانی تلفنی شنبه تا پنجشنبه ۸ تا ۲۱", link: "/contact", active: false },
      ],
      homepageSections: [
        { key: "hero", label: "هیرو (اسلاید و ویدیو)", enabled: true },
        { key: "announcement", label: "نوار تبلیغاتی هدر", enabled: true },
        { key: "categories", label: "دسته‌بندی‌های اصلی", enabled: true },
        { key: "garage", label: "انتخاب خودروی من", enabled: true },
        { key: "bestsellers", label: "پرفروش‌ترین محصولات", enabled: true },
        { key: "banner1", label: "بنر بین سکشن‌ها", enabled: true },
        { key: "wholesaleCta", label: "دعوت به همکاری عمده", enabled: true },
        { key: "brands", label: "برندهای موجود", enabled: false },
        { key: "faq", label: "پرسش‌های متداول", enabled: true },
      ],
      texts: {
        storeName: "داروخانه خودرو",
        phone: "۰۲۱-۹۱۰۰۹۱۰۰",
        address: "تهران، خیابان چراغ برق، پاساژ قطعه، طبقه دوم، واحد ۱۲",
        email: "info@darokhane-khodro.ir",
        about: "داروخانه خودرو مرجع تخصصی قطعات یدکی خودروهای داخلی و وارداتی با گارانتی اصالت کالا و ارسال سراسری است.",
        footer: "© داروخانه خودرو — تمامی حقوق محفوظ است. نماد اعتماد الکترونیکی: در پاورقی سایت درج می‌شود.",
        contactText: "برای مشاوره انتخاب قطعه، شماره فنی یا VIN خودرو را ارسال کنید؛ کارشناس ما پاسخ می‌دهد.",
      },
      faqs: [
        { id: "f1", question: "چطور مطمئن شوم قطعه به خودروی من می‌خورد؟", answer: "قبل از خرید، خودروی خود را در بخش «خودروی من» انتخاب کنید؛ محصولات سازگار با نشان مشخص نمایش داده می‌شوند. همچنین می‌توانید شماره فنی یا VIN را برای پشتیبانی ارسال کنید.", active: true },
        { id: "f2", question: "شرایط همکاری عمده برای تعمیرگاه‌ها چیست؟", answer: "پس از ثبت درخواست همکاری عمده و تأیید مدارک، قیمت‌های عمده و واحدهای فروش بسته‌ای (بسته، کارتن و…) برای حساب شما فعال می‌شود. پرداخت سفارش عمده پیش از ارسال، به‌صورت آنلاین یا حواله بانکی انجام می‌شود؛ فروش نسیه و اعتباری نداریم.", active: true },
        { id: "f3", question: "هزینه و زمان ارسال چقدر است؟", answer: "ارسال با تیپاکس و باربری انجام می‌شود؛ سفارش‌های بالای ۵ میلیون تومان ارسال رایگان دارند. زمان تحویل بسته به شهر مقصد ۱ تا ۳ روز کاری است.", active: true },
        { id: "f4", question: "شرایط مرجوعی و گارانتی چگونه است؟", answer: "در صورت خرابی یا ارسال اشتباه، از حساب کاربری درخواست مرجوعی/گارانتی ثبت کنید؛ پس از بررسی انبار، تعویض یا بازپرداخت انجام می‌شود.", active: false },
      ],
      theme: { primary: "#059669", accent: "#f59e0b", button: "#059669", background: "#ffffff" },
      versions: [
        { id: "v12", label: "نسخه ۱۲ — کمپین بهار", status: "منتشرشده", date: "۲ روز پیش ۱۰:۰۰", by: "مدیر محتوا" },
        { id: "v11", label: "نسخه ۱۱ — تغییر بنر جشنواره", status: "منتشرشده", date: "۱۴۰۵/۰۲/۲۸", by: "مدیر محتوا" },
        { id: "v13", label: "پیش‌نویس کمپین تابستان", status: "پیش‌نویس", date: "امروز ۰۹:۰۰", by: "مدیر محتوا" },
      ],
    },
    store: {
      name: "داروخانه خودرو",
      phone: "۰۲۱-۹۱۰۰۹۱۰۰",
      address: "تهران، خیابان چراغ برق، پاساژ قطعه، طبقه دوم، واحد ۱۲",
      email: "info@darokhane-khodro.ir",
      currency: "ریال (نمایش به تومان)",
      timezone: "Asia/Tehran",
    },
    articles: [
      {
        id: "art1", title: "راهنمای انتخاب و زمان تعویض لنت ترمز؛ از کجا بفهمیم لنت تمام شده است؟", category: "راهنمای خرید",
        excerpt: "صدای سوت هنگام ترمز، کشیدن فرمان به یک سمت و طولانی شدن مسافت توقف، مهم‌ترین نشانه‌های تمام شدن لنت ترمز هستند. در این راهنما روش تست و انتخاب جنس مناسب را مرور می‌کنیم.",
        body: "لنت ترمز قطعه‌ای مصرفی است و عمر آن به سبک رانندگی، وزن خودرو و کیفیت قطعه بستگی دارد؛ اما معمولاً بین ۳۰ تا ۷۰ هزار کیلومتر باید بررسی و در صورت نیاز تعویض شود. اگر هنگام ترمزگیری صدای سوت یا خراش فلزی می‌شنوید، یا پدال نرم‌تر از قبل پایین می‌رود و خودرو به یک سمت کشیده می‌شود، لنت‌ها را فوراً بررسی کنید.\n\nبرای تست چشمی، از میان پره‌های جلو دیسک را نگاه کنید؛ ضخامت ماده اصطکاکی لنت نباید کمتر از حدود ۳ میلی‌متر باشد. در خودروهایی که سنسور سایش دارند، روشن شدن چراغ ترمز در پشت آمپر هم نشانه قطعی است. یادتان باشد تأخیر در تعویض لنت می‌تواند به دیسک آسیب بزند و هزینه تعمیر را چند برابر کند.\n\nبرای انتخاب لنت، جنس‌های ارگانیک برای رانندگی شهری و ترمزهای نرم مناسب‌اند، نیمه‌فلزی‌ها دوام و مقاومت حرارتی بیشتری دارند و سرامیکی‌ها کم‌صداترند اما معمولاً گران‌ترند. همیشه لنت مخصوص مدل و تیپ دقیق خودروی خود را انتخاب کنید و کد فنی قطعه را با OEM مقایسه کنید.\n\nبعد از نصب لنت جدید، ۲۰۰ تا ۳۰۰ کیلومتر نخست از ترمزگیری‌های شدید پرهیز کنید تا لنت با دیسک «آب‌بندی» شود. روغن ترمز را هم طبق دفترچه، معمولاً هر دو سال یک‌بار تعویض کنید.",
        image: demoPhoto("لنت ترمز جلو — راهنمای خرید", 205, "disc"), author: "تیم تحریریه داروخانه خودرو", status: "منتشرشده", featured: true, date: "۱۴۰۵/۰۹/۱۸", readMinutes: 4,
      },
      {
        id: "art2", title: "علائم خرابی باتری خودرو و روش ساده تست باتری در خانه", category: "عیب‌یابی",
        excerpt: "استارت سنگین صبحگاهی، کم‌نور شدن چراغ‌ها و روشن شدن چراغ باتری از نشانه‌های ضعف باتری‌اند. با چند تست ساده می‌توانید وضعیت باتری را خودتان بررسی کنید.",
        body: "اگر صبح‌ها استارت خودرو سنگین می‌چرخد، دور موتور هنگام استارت پایین است یا چراغ‌ها هنگام استارت کم‌نور می‌شوند، باتری در آستانه خرابی است. عمر معمول باتری‌های اسیدی بین ۲ تا ۳ سال است و گرمای شدید تابستان عمر آن را کوتاه می‌کند.\n\nبرای تست ساده، موتور را روشن کنید و ولتاژ دو سر باتری را با مولتی‌متر بگیرید؛ در حالت خاموش باید حدود ۱۲.۶ ولت و هنگام روشن بودن موتور با شارژ دینام بین ۱۳.۸ تا ۱۴.۴ ولت باشد. کمتر بودن این اعداد یعنی باتری نیاز به شارژ یا تعویض دارد. سولفاته شدن سر باتری‌ها را هم با برس و آب گرم تمیز کنید؛ بسیاری از استارت‌های سنگین فقط از همین سولفاته ناشی می‌شوند.\n\nاگر خودرو چند روز خاموش می‌ماند، یک مصرف‌کننده برق پنهان (دزدگیر، ضبط یا چراغ صندوق) می‌تواند باتری را خالی کند. در این حالت تست جریان نشتی با جدا کردن کابل منفی و آمپرمتر، علت را مشخص می‌کند.\n\nهنگام خرید باتری جایگزین، آمپر ساعت (Ah) و جریان استارت سرد (CCA) را مطابق دفترچه خودرو انتخاب کنید؛ باتری قوی‌تر از استاندارد لزوماً بهتر نیست و باید با فضای محفظه و سیستم شارژ خودرو سازگار باشد.",
        image: demoPhoto("باتری خودرو — تست ولتاژ", 265, "battery"), author: "آموزش فنی داروخانه خودرو", status: "منتشرشده", featured: false, date: "۱۴۰۵/۰۹/۱۰", readMinutes: 5,
      },
      {
        id: "art3", title: "هر چند کیلومتر فیلتر روغن و روغن موتور را عوض کنیم؟", category: "نگهداری خودرو",
        excerpt: "فاصله تعویض روغن به نوع روغن، شرایط رانندگی و مدل خودرو بستگی دارد. در ترافیک شهری و هوای گرم، این فاصله کوتاه‌تر می‌شود.",
        body: "سازندگان معمولاً برای روغن‌های تمام‌سنتتیک بین ۸ تا ۱۰ هزار کیلومتر و برای روغن‌های نیمه‌سنتتیک بین ۵ تا ۷ هزار کیلومتر را پیشنهاد می‌کنند؛ اما این اعداد برای شرایط ایده‌آل‌اند. رانندگی در ترافیک سنگین، مسیرهای کوتاه مکرر و هوای گرم، فاصله تعویض را تا ۳۰ درصد کاهش می‌دهد.\n\nقانون ساده و امن این است: فیلتر روغن را در هر بار تعویض روغن حتماً عوض کنید؛ فیلتر کثیف حتی با روغن تازه، ذرات را دوباره وارد مدار می‌کند. اگر بیشتر رانندگی شما شهری است، بازه ۵ هزار کیلومتر برای روغن نیمه‌سنتتیک انتخاب مطمئنی است.\n\nبه‌جز کیلومتر، زمان هم مهم است: روغن حتی در خودرویی که کم کار می‌کند حداکثر هر یک سال باید تعویض شود، چون رطوبت و اسیدهای احتراق کیفیت آن را پایین می‌آورد. سطح روغن را هر دو هفته با گیج بررسی کنید و نوع و گرانروی (مثلاً 10W-40) را دقیقاً مطابق دفترچه خودرو انتخاب کنید؛ روغن غلیظ‌تر از استاندارد به‌معنای محافظت بهتر نیست.",
        author: "تیم تحریریه داروخانه خودرو", status: "منتشرشده", featured: false, date: "۱۴۰۵/۰۸/۲۷", readMinutes: 3,
      },
      {
        id: "art4", title: "تسمه تایمینگ؛ علائم پارگی و هزینه بی‌توجهی به آن", category: "آموزش نصب و تعویض",
        excerpt: "پاره شدن تسمه تایمینگ در خودروهای موتور تداخلی می‌تواند به سوپاپ‌ها و پیستون آسیب جدی بزند. زمان تعویض و نشانه‌های فرسودگی را بشناسید.",
        body: "تسمه تایمینگ زمان‌بندی باز و بسته شدن سوپاپ‌ها را با حرکت پیستون هماهنگ می‌کند. در بسیاری از موتورهای رایج بازار، پارگی این تسمه یعنی برخورد سوپاپ و پیستون و تعمیر اساسی موتور؛ بنابراین تعویض به‌موقع آن یک هزینه پیشگیرانه ارزان‌تر از تعمیر است.\n\nبازه تعویض بین سازنده‌ها متفاوت است، اما معمولاً بین ۶۰ تا ۹۰ هزار کیلومتر یا هر ۴ تا ۵ سال — هرکدام زودتر رسید. ترک‌های ریز روی دندانه‌ها، صدای سوت از قاب تایمینگ و روغن‌ریزی روی تسمه از نشانه‌های فرسودگی زودرس‌اند.\n\nهنگام تعویض تسمه، هرزگردها و سفت‌کن‌ها را هم بررسی و در صورت نیاز همراه آن تعویض کنید؛ خرابی یک هرزگرد می‌تواند تسمه نو را هم پاره کند. این کار تخصصی است: یک دندانه جابه‌جا شدن تایمینگ یعنی روشن نشدن خودرو یا آسیب موتور. اگر تجربه مکانیکی ندارید، تعویض تایمینگ را به تعمیرکار بسپارید.",
        author: "آموزش فنی داروخانه خودرو", status: "پیش‌نویس", featured: false, date: "۱۴۰۵/۰۹/۰۱", readMinutes: 4,
      },
    ],
    diagnostics: [
      {
        id: "dg1", symptom: "استارت نمی‌خورد", description: "وقتی سوئیچ را می‌چرخانید خودرو روشن نمی‌شود؛ با چند سؤال ساده علت اصلی مشخص می‌شود: باتری، استارت، پمپ بنزین یا سیستم جرقه.",
        active: true, startId: "q1",
        questions: [
          { id: "q1", text: "وقتی سوئیچ را می‌چرخانید چه اتفاقی می‌افتد؟", options: [
            { label: "هیچ صدایی نمی‌آید و چراغ‌ها هم روشن نمی‌شوند", next: "q2" },
            { label: "صدای تق‌تق سریع می‌آید", diagnosisId: "dg1-bat" },
            { label: "موتور می‌چرخد ولی روشن نمی‌شود", next: "q3" },
          ] },
          { id: "q2", text: "چراغ‌های پشت آمپر و چراغ‌های بیرون خودرو روشن می‌شوند؟", options: [
            { label: "نه، کاملاً خاموش‌اند", diagnosisId: "dg1-bat" },
            { label: "بله، روشن می‌شوند ولی استارت کار نمی‌کند", diagnosisId: "dg1-starter" },
          ] },
          { id: "q3", text: "هنگام باز کردن سوئیچ، صدای پمپ بنزین (زوزه کوتاه از عقب خودرو) را می‌شنوید؟", options: [
            { label: "نه، صدایی نمی‌آید", diagnosisId: "dg1-fuel" },
            { label: "بله، صدا می‌آید", diagnosisId: "dg1-spark" },
          ] },
        ],
        diagnoses: [
          { id: "dg1-bat", title: "باتری خالی یا سولفاته شدن سرباطری‌ها", causes: ["تمام شدن عمر باتری (معمولاً ۲ تا ۳ سال)", "سولفاته شدن و شل بودن کابل‌های باتری", "خاموش ماندن طولانی خودرو یا مصرف برق پنهان"], steps: ["سرباتری‌ها را باز، تمیز و محکم کنید", "با مولتی‌متر ولتاژ باتری را بگیرید؛ خاموش: حدود ۱۲٫۶ ولت", "با جامپ‌استارت خودرو را روشن کنید و دینام را تست کنید", "اگر ولتاژ زیر ۱۲ ولت است، باتری را تعویض کنید"], relatedProduct: "باتری ۶۰ آمپر صبا — مناسب خودروهای داخلی", difficulty: "آسان", danger: "کم" },
          { id: "dg1-starter", title: "خرابی اتوماتیک استارت یا خود استارت", causes: ["سوختن اتوماتیک (سولنوئید) استارت", "تمام شدن ذغال‌ها یا خرابی آرمیچر استارت", "قطعی سیم فرمان استارت از سوئیچ"], steps: ["با ضربه ملایم به بدنه استارت دوباره امتحان کنید؛ اگر روشن شد نشانه اتوماتیک است", "برق ورودی استارت را با چراغ تست بررسی کنید", "استارت را برای تعمیر یا تعویض باز کنید"], relatedProduct: "اتوماتیک استارت و استارت کامل", difficulty: "متوسط", danger: "کم" },
          { id: "dg1-fuel", title: "پمپ بنزین یا رله پمپ کار نمی‌کند", causes: ["سوختن پمپ بنزین داخل باک", "خرابی رله دوبل یا فیوز پمپ", "قطعی سیم‌کشی پمپ"], steps: ["فیوز و رله پمپ را در جعبه فیوز بررسی و تعویض آزمایشی کنید", "برق سر پمپ را هنگام سوئیچ تست کنید", "در صورت نبود برق، سراغ سیم‌کشی و ECU بروید؛ در صورت وجود برق و نبود صدا، پمپ سوخته است"], relatedProduct: "پمپ بنزین و رله دوبل", difficulty: "متوسط", danger: "متوسط" },
          { id: "dg1-spark", title: "ایراد در سیستم جرقه: کوئل، شمع یا سنسور موقعیت میل‌سوپاپ", causes: ["خرابی کوئل یا وایر شمع", "شمع‌های فرسوده یا خیس از بنزین", "خرابی سنسور دور موتور (CKP)"], steps: ["شمع‌ها را باز و وضعیت آن‌ها را بررسی کنید", "جرقه سر شمع را تست کنید", "سنسور دور موتور را با مولتی‌متر تست کنید"], relatedProduct: "شمع موتور، کوئل و سنسور دور موتور", difficulty: "متوسط", danger: "متوسط" },
        ],
      },
      {
        id: "dg2", symptom: "چراغ چک موتور روشن شده است", description: "چراغ هشدار موتور (چک) روشن شده؛ نوع روشن شدن و علائم همراه مشخص می‌کند چقدر فوری باید بررسی شود.",
        active: true, startId: "q1",
        questions: [
          { id: "q1", text: "چراغ چک چطور روشن می‌شود؟", options: [
            { label: "ثابت روشن است", next: "q2" },
            { label: "چشمک می‌زند", diagnosisId: "dg2-misfire" },
          ] },
          { id: "q2", text: "همراه چراغ چک، علامت دیگری هم حس می‌شود؟", options: [
            { label: "موتور لرزش دارد یا بد کار می‌کند", diagnosisId: "dg2-misfire" },
            { label: "قدرت خودرو کم شده است", diagnosisId: "dg2-sensor" },
            { label: "هیچ علامت دیگری نیست، خودرو عادی کار می‌کند", diagnosisId: "dg2-scan" },
          ] },
        ],
        diagnoses: [
          { id: "dg2-misfire", title: "احتراق ناقص (میس‌فایر) — نیازمند بررسی فوری", causes: ["شمع یا کوئل خراب", "وایر شمع یا سوکت انژکتور معیوب", "کمپرس پایین در یک سیلندر"], steps: ["با خودرو با سرعت بالا رانندگی نکنید", "شمع‌ها و کوئل‌ها را با جابه‌جایی بین سیلندرها تست کنید", "کد خطا را با دستگاه دیاگ بخوانید"], relatedProduct: "شمع موتور و کوئل", difficulty: "متوسط", danger: "بالا" },
          { id: "dg2-sensor", title: "خرابی سنسورها (اکسیژن، مپ یا دریچه گاز)", causes: ["سنسور اکسیژن معیوب یا کثیف", "سنسور فشار هوای منیفولد (MAP)", "کثیفی دریچه گاز برقی"], steps: ["کد خطای ECU را با دیاگ بخوانید", "سوکت و سیم سنسور مربوط را بررسی کنید", "سنسور معیوب را تعویض و خطاها را پاک کنید"], relatedProduct: "سنسور اکسیژن، سنسور مپ و دریچه گاز", difficulty: "متوسط", danger: "متوسط" },
          { id: "dg2-scan", title: "خطای ثبت‌شده بدون علامت ظاهری — دیاگ لازم است", causes: ["سنسور اکسیژن کندشده", "شل بودن سوکت‌ها یا باتری ضعیف هنگام استارت", "خطای قدیمی پاک‌نشده از ECU"], steps: ["کد خطا را با دستگاه دیاگ بخوانید", "اگر فقط خطای گذرا بود، پس از رفع علت آن را پاک کنید", "اگر خطا برگشت، سنسور مربوط بررسی شود"], relatedProduct: "سنسور اکسیژن", difficulty: "آسان", danger: "کم" },
        ],
      },
      {
        id: "dg3", symptom: "هنگام ترمز صدای غیرعادی می‌آید", description: "صدای سوت، جیغ یا لرزش هنگام ترمزگیری؛ علت از لنت تمام‌شده تا تاب داشتن دیسک متفاوت است.",
        active: true, startId: "q1",
        questions: [
          { id: "q1", text: "صدا چطور است؟", options: [
            { label: "سوت یا جیغ هنگام ترمزگیری", next: "q2" },
            { label: "لرزش در پدال و فرمان حس می‌شود", diagnosisId: "dg3-disc" },
            { label: "صدای خراش فلزی خشن", diagnosisId: "dg3-worn" },
          ] },
          { id: "q2", text: "صدا چه زمانی بیشتر است؟", options: [
            { label: "فقط در ترمزهای اول صبح یا هوای مرطوب", diagnosisId: "dg3-dust" },
            { label: "تقریباً در همه ترمزها", diagnosisId: "dg3-pad" },
          ] },
        ],
        diagnoses: [
          { id: "dg3-worn", title: "لنت کاملاً تمام شده و دیسک در حال خورد شدن است — فوری تعویض کنید", causes: ["تمام شدن ماده اصطکاکی لنت تا آهن", "آسیب دیدن سطح دیسک ترمز"], steps: ["رانندگی را به حداقل برسانید", "لنت‌ها و دیسک را بررسی کنید؛ دیسک شیاردار معمولاً نیاز به تعویض دارد", "پس از تعویض، ۲۰۰ کیلومتر آب‌بندی کنید"], relatedProduct: "لنت ترمز جلو و دیسک چرخ", difficulty: "متوسط", danger: "بالا" },
          { id: "dg3-disc", title: "تاب داشتن دیسک ترمز", causes: ["داغ شدن بیش از حد و ترمزگیری شدید پشت‌سرهم", "سفت بستن پیچ چرخ با ضربه"], steps: ["ضخامت و تاب دیسک را با ساعت اندازه‌گیری بررسی کنید", "در صورت تاب کم، دیسک قابل تراش است؛ تاب زیاد یعنی تعویض", "پیچ‌های چرخ را با گشتاور استاندارد ببندید"], relatedProduct: "دیسک چرخ جلو", difficulty: "متوسط", danger: "متوسط" },
          { id: "dg3-dust", title: "رطوبت و گرد و خاک سطحی روی لنت و دیسک", causes: ["تشکیل لایه اکسید روی دیسک در هوای مرطوب", "جمع شدن گرد ترمز پشت لنت"], steps: ["چند ترمز ملایم و پی‌درپی بگیرید؛ معمولاً صدا قطع می‌شود", "اگر صدا ماند، لنت و دیسک را بازدید کنید"], relatedProduct: "لنت ترمز", difficulty: "آسان", danger: "کم" },
          { id: "dg3-pad", title: "لنت فرسوده یا نامرغوب و صدای لبه سایش", causes: ["نزدیک شدن لنت به انتهای عمر", "جنس نامناسب یا نصب بدون گریس پشت لنت"], steps: ["ضخامت لنت را اندازه بگیرید؛ زیر ۳ میلی‌متر تعویض کنید", "هنگام نصب، پشت لنت و پین‌های کالیپر گریس مقاوم حرارت بزنید", "لنت استاندارد مخصوص مدل خودرو انتخاب کنید"], relatedProduct: "لنت ترمز جلو پژو ۲۰۶ تیپ ۵", difficulty: "متوسط", danger: "متوسط" },
        ],
      },
      {
        id: "dg4", symptom: "موتور داغ می‌کند", description: "آمپر آب از محدوده نرمال بالاتر می‌رود؛ علت می‌تواند از کمبود مایع خنک‌کننده تا ترموستات و واتر پمپ متفاوت باشد.",
        active: true, startId: "q1",
        questions: [
          { id: "q1", text: "سطح مایع خنک‌کننده در منبع انبساط چطور است؟", options: [
            { label: "کم شده یا خالی است", next: "q2" },
            { label: "در سطح نرمال است", next: "q3" },
          ] },
          { id: "q2", text: "نشتی آب یا بخار زیر خودرو می‌بینید؟", options: [
            { label: "بله، نشتی یا آثار آب روی بدنه موتور هست", diagnosisId: "dg4-leak" },
            { label: "نشتی ظاهری نیست", diagnosisId: "dg4-cap" },
          ] },
          { id: "q3", text: "فن رادیاتور هنگام بالا رفتن آمپر روشن می‌شود؟", options: [
            { label: "نه، فن کار نمی‌کند", diagnosisId: "dg4-fan" },
            { label: "بله، فن روشن است ولی آمپر باز بالا می‌رود", diagnosisId: "dg4-thermo" },
          ] },
        ],
        diagnoses: [
          { id: "dg4-leak", title: "نشتی در سیستم خنک‌کننده", causes: ["شلنگ‌های ترک‌خورده یا بست شل", "خرابی واتر پمپ یا رادیاتور", "شل بودن درِ رادیاتور"], steps: ["موتور سرد را با فشار سیستم (تست فشار) بررسی کنید", "شلنگ‌ها، رادیاتور و واتر پمپ را بازدید کنید", "پس از رفع نشتی، سیستم را هواگیری کنید"], relatedProduct: "واتر پمپ، شلنگ رادیاتور و رادیاتور", difficulty: "متوسط", danger: "بالا" },
          { id: "dg4-cap", title: "تبخیر طبیعی یا خرابی درِ رادیاتور (سوپاپ فشار)", causes: ["ضعیف شدن فنر درِ رادیاتور و خروج بخار", "کم شدن تدریجی سطح به‌علت تبخیر"], steps: ["درِ رادیاتور را با درِ سالم هم‌فشار مقایسه و در صورت نیاز تعویض کنید", "سطح مایع را با مایع استاندارد تا خط MAX تکمیل کنید", "پس از چند روز دوباره سطح را چک کنید"], relatedProduct: "درِ رادیاتور و مایع خنک‌کننده", difficulty: "آسان", danger: "متوسط" },
          { id: "dg4-fan", title: "فن رادیاتور یا مدار فرمان آن کار نمی‌کند", causes: ["سوختن موتور فن", "خرابی رله فن یا سنسور دمای آب", "قطعی فیوز فن"], steps: ["فیوز فن را بررسی کنید", "با برق مستقیم، سلامت موتور فن را تست کنید", "رله و سنسور دما را با مولتی‌متر تست کنید"], relatedProduct: "موتور فن، رله فن و سنسور دمای آب", difficulty: "متوسط", danger: "بالا" },
          { id: "dg4-thermo", title: "ترموستات گیرکرده یا واتر پمپ ضعیف است", causes: ["گیر کردن ترموستات در حالت بسته", "هرز شدن پره‌های واتر پمپ", "گرفتگی کانال‌های رادیاتور"], steps: ["ترموستات را در آب داغ تست کنید؛ باید در حدود ۸۲ تا ۸۸ درجه باز شود", "جریان آب در شلنگ بالایی رادیاتور را هنگام گرم شدن چک کنید", "در صورت خرابی، ترموستات یا واتر پمپ را تعویض کنید"], relatedProduct: "ترموستات و واتر پمپ", difficulty: "سخت", danger: "بالا" },
        ],
      },
    ],
    integrations: [
      { id: "i1", name: "پیامک کاوه‌نگار", description: "OTP ورود و پیامک وضعیت سفارش", status: "متصل", detail: "آخرین تست موفق: امروز ۰۸:۱۰" },
      { id: "i2", name: "درگاه پرداخت زیبال", description: "پرداخت آنلاین خرده‌فروشی", status: "متصل", detail: "آخرین تست موفق: امروز ۰۸:۱۲" },
      { id: "i3", name: "درگاه پرداخت زرین‌پال", description: "درگاه جایگزین پرداخت", status: "قطع", detail: "نیازمند بررسی کلید merchants" },
      { id: "i4", name: "تیپاکس (ارسال و رهگیری)", description: "ثبت سفارش ارسال و رهگیری مرسوله", status: "متصل", detail: "آخرین تست موفق: دیروز ۱۸:۰۰" },
      { id: "i5", name: "فضای ذخیره S3", description: "تصاویر محصولات و مدارک مشتریان", status: "متصل", detail: "ظرفیت مصرف‌شده: ۶۸٪" },
      { id: "i6", name: "موتور جست‌وجو Meilisearch", description: "ایندکس کاتالوگ و جست‌وجوی OEM", status: "قطع", detail: "سرویس در حالت آماده‌سازی" },
    ],
    permissions: {
      "مدیر فروش و سفارش": { "نمای کلی": true, "محصولات و موجودی": true, "سفارش‌ها و ارسال": true, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": true, "همکاری عمده": true, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
      "انباردار": { "نمای کلی": true, "محصولات و موجودی": true, "سفارش‌ها و ارسال": true, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": false, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
      "پشتیبان": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": true, "پشتیبانی": true, "مشتریان": true, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
      "حسابدار": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": true, "همکاری عمده": true, "مالی و فاکتورها": true, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
      "مدیر محتوا": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": false, "پشتیبانی": false, "مشتریان": false, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": true, "تنظیمات و دسترسی‌ها": false },
    },
  };
}

export const formatToman = (rial: number): string =>
  `${Math.round(rial / 10).toLocaleString("fa-IR")} تومان`;

export const formatNum = (n: number): string => n.toLocaleString("fa-IR");

export const digitsToFa = (s: string): string =>
  s.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
