"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ClipboardCheck, Printer, ReceiptText, Tag, TriangleAlert } from "lucide-react";
import { formatNum, formatToman, type AdminData, type Order } from "@/lib/data";
import { btnGhost, btnPrimary, Modal } from "@/components/ui";

export type PrintKind = "invoice" | "label" | "packing";
type StoreInfo = AdminData["store"];

/* ---------- تبدیل مبلغ تومان به حروف ---------- */
const ONES = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const TEENS = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUNDREDS = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پنجصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALES = ["", " هزار", " میلیون", " میلیارد", " تریلیون"];

function threeFa(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  if (h) parts.push(HUNDREDS[h]);
  const r = n % 100;
  if (r >= 10 && r < 20) parts.push(TEENS[r - 10]);
  else {
    const t = Math.floor(r / 10);
    if (t) parts.push(TENS[t]);
    const o = r % 10;
    if (o) parts.push(ONES[o]);
  }
  return parts.join(" و ");
}

export function amountToWordsFa(n: number): string {
  if (n === 0) return "صفر";
  const neg = n < 0;
  let x = Math.abs(Math.round(n));
  const groups: string[] = [];
  let scale = 0;
  while (x > 0) {
    const g = x % 1000;
    if (g > 0) groups.push(threeFa(g) + SCALES[scale]);
    x = Math.floor(x / 1000);
    scale++;
  }
  return (neg ? "منفی " : "") + groups.reverse().join(" و ");
}

/* ---------- مولد تصادفی قطعی برای بارکد و QR نمایشی ---------- */
function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let seed = h >>> 0;
  return () => {
    seed = Math.imul(seed ^ (seed >>> 15), seed | 1);
    seed ^= seed + Math.imul(seed ^ (seed >>> 7), seed | 61);
    return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
  };
}

export function Barcode({ value, tall = false }: { value: string; tall?: boolean }) {
  const rand = seeded(value);
  const bars: Array<{ x: number; w: number }> = [];
  let x = 2;
  while (x < 214) {
    const w = 1 + Math.floor(rand() * 3);
    bars.push({ x, w });
    x += w + 1 + Math.floor(rand() * 2);
  }
  return (
    <svg viewBox="0 0 220 44" preserveAspectRatio="none" className={tall ? "h-14 w-full" : "h-10 w-full"} role="img" aria-label={`بارکد ${value}`}>
      <rect width="220" height="44" fill="#fff" />
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={1} width={b.w} height={42} fill="#111" />
      ))}
    </svg>
  );
}

function PseudoQr({ value }: { value: string }) {
  const N = 21;
  const rand = seeded("qr:" + value);
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (inFinder(x, y)) continue;
      if (rand() > 0.52) cells.push({ x, y });
    }
  const finder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width={7} height={7} fill="#111" />
      <rect x={ox + 1} y={oy + 1} width={5} height={5} fill="#fff" />
      <rect x={ox + 2} y={oy + 2} width={3} height={3} fill="#111" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${N} ${N}`} className="h-24 w-24 shrink-0" role="img" aria-label="کد QR سفارش">
      <rect width={N} height={N} fill="#fff" />
      {cells.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={1} height={1} fill="#111" />
      ))}
      {finder(0, 0)}
      {finder(N - 7, 0)}
      {finder(0, N - 7)}
    </svg>
  );
}

const todayFa = () => new Date().toLocaleDateString("fa-IR");
const invoiceNo = (o: Order) => `INV-${o.number.replace(/[^0-9]/g, "") || o.number}`;

/* ---------- فاکتور فروش ---------- */
function InvoiceDoc({ order, store }: { order: Order; store: StoreInfo }) {
  const itemsTotal = order.items.reduce((s, it) => s + it.qty * it.price, 0);
  const payableRial = order.total + order.shippingCost;
  const payableToman = Math.round(payableRial / 10);
  return (
    <div className="bg-white p-6 font-sans text-[13px] leading-6 text-black">
      <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-light.png" alt="داروخانه خودرو" className="mb-2 h-14 w-auto" />
          <p className="mt-0.5 text-neutral-700">{store.address}</p>
          <p className="text-neutral-700">تلفن: {store.phone} — ایمیل: {store.email}</p>
        </div>
        <div className="shrink-0 text-left">
          <p className="text-2xl font-black">فاکتور فروش</p>
          <p className="mt-1">شماره فاکتور: <b dir="ltr">{invoiceNo(order)}</b></p>
          <p>تاریخ صدور: {todayFa()}</p>
          <p>شماره سفارش: <b dir="ltr">{order.number}</b></p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-none border border-neutral-400 p-3">
          <p className="font-bold">فروشنده</p>
          <p className="mt-1 font-semibold">{store.name}</p>
          <p>{store.address}</p>
          <p>تلفن: {store.phone}</p>
        </div>
        <div className="rounded-none border border-neutral-400 p-3">
          <p className="font-bold">خریدار ({order.customerType})</p>
          <p className="mt-1 font-semibold">{order.customerName}</p>
          <p>{order.city} — {order.address}</p>
          <p>تلفن: <span dir="ltr">{order.phone}</span></p>
        </div>
      </div>

      <table className="mt-4 w-full border-collapse border border-black text-[12.5px]">
        <thead>
          <tr className="bg-neutral-200 font-bold">
            <th className="border border-black px-2 py-1.5">ردیف</th>
            <th className="border border-black px-2 py-1.5">شرح کالا</th>
            <th className="border border-black px-2 py-1.5">واحد فروش</th>
            <th className="border border-black px-2 py-1.5">تعداد</th>
            <th className="border border-black px-2 py-1.5">قیمت واحد (تومان)</th>
            <th className="border border-black px-2 py-1.5">مبلغ (تومان)</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it, i) => (
            <tr key={i}>
              <td className="border border-black px-2 py-1.5 text-center">{formatNum(i + 1)}</td>
              <td className="border border-black px-2 py-1.5">{it.name}</td>
              <td className="border border-black px-2 py-1.5 text-center">{it.unit ?? "عدد"}</td>
              <td className="border border-black px-2 py-1.5 text-center">{formatNum(it.qty)}</td>
              <td className="border border-black px-2 py-1.5 text-left" dir="ltr">{formatNum(Math.round(it.price / 10))}</td>
              <td className="border border-black px-2 py-1.5 text-left" dir="ltr">{formatNum(Math.round((it.qty * it.price) / 10))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 flex justify-end">
        <div className="w-72 space-y-1 text-[13px]">
          <p className="flex justify-between"><span>جمع اقلام:</span><b dir="ltr">{formatNum(Math.round(itemsTotal / 10))} تومان</b></p>
          <p className="flex justify-between"><span>هزینه ارسال ({order.carrier}):</span><b dir="ltr">{order.shippingCost ? `${formatNum(Math.round(order.shippingCost / 10))} تومان` : "رایگان"}</b></p>
          <p className="flex justify-between border-t-2 border-black pt-1.5 text-base font-black"><span>مبلغ قابل پرداخت:</span><span dir="ltr">{formatNum(payableToman)} تومان</span></p>
        </div>
      </div>

      <p className="mt-3 border border-neutral-400 bg-neutral-50 px-3 py-2">
        مبلغ قابل پرداخت به حروف: <b>{amountToWordsFa(payableToman)} تومان</b>
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-4">
        <p>روش پرداخت: <b>{order.paymentMethod}</b></p>
        <p>وضعیت پرداخت: <b>{order.paymentStatus}</b></p>
        <p>شرکت حمل: <b>{order.carrier}</b></p>
        <p>کد رهگیری: <b dir="ltr">{order.tracking}</b></p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="text-[11.5px] leading-6 text-neutral-700">
          <p>• کالا اصل و دارای گارانتی اصالت و سلامت فیزیکی است.</p>
          <p>• مهلت استفاده از خدمات مرجوعی/گارانتی طبق شرایط درج‌شده در حساب کاربری فروشگاه است.</p>
          <p>• لطفاً هنگام تحویل، سلامت بسته‌بندی را بررسی و رسید را نزد خود نگه دارید.</p>
          <div className="mt-3 w-56">
            <Barcode value={invoiceNo(order)} />
            <p className="text-center text-[11px]" dir="ltr">{invoiceNo(order)}</p>
          </div>
        </div>
        <div className="flex h-28 items-end justify-center border border-black p-2">
          <p className="text-xs font-bold text-neutral-600">مهر و امضای فروشنده</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- لیبل آدرس مرسوله ---------- */
function LabelDoc({ order, store }: { order: Order; store: StoreInfo }) {
  const fragile = order.items.some((it) => /چراغ|باتری|رادیاتور|شیشه|آینه/.test(it.name));
  const totalQty = order.items.reduce((s, i) => s + i.qty, 0);
  const code = order.tracking !== "—" ? order.tracking : order.number;
  return (
    <div className="bg-white p-3 font-sans text-black">
      <div className="border-2 border-black p-3">
        <div className="flex items-start justify-between gap-3 border-b border-black pb-2">
          <p className="min-w-0 text-[11px] leading-5 text-neutral-700">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-light.png" alt="داروخانه خودرو" className="mb-1 h-9 w-auto" />
            <br />
            {store.address} — {store.phone}
          </p>
          <div className="shrink-0 text-left">
            <p className="inline-block border border-black px-2 py-0.5 text-xs font-black">{order.carrier}</p>
            <p className="mt-1 text-[11px]">سفارش <b dir="ltr">{order.number}</b></p>
          </div>
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-neutral-600">گیرنده مرسوله ({order.customerType})</p>
            <p className="mt-0.5 text-xl font-black leading-8">{order.customerName}</p>
            <p className="text-2xl font-extrabold leading-9" dir="ltr" style={{ textAlign: "right" }}>{order.phone}</p>
            <p className="mt-1 text-[14px] leading-7">{order.city} — {order.address}</p>
          </div>
          <div className="shrink-0 text-center">
            <PseudoQr value={code} />
            <p className="mt-1 text-[10px]">اسکن کنید</p>
          </div>
        </div>

        {fragile && (
          <p className="mt-2 flex items-center gap-1.5 border-2 border-red-600 px-2 py-1 text-[12px] font-black text-red-600">
            <TriangleAlert className="h-4 w-4 shrink-0" /> شکستنی / حساس — با احتیاط حمل و نگهداری شود
          </p>
        )}

        <div className="mt-3 border-t border-black pt-2">
          <p className="text-[11px] font-bold text-neutral-600">{order.tracking !== "—" ? "کد رهگیری" : "شماره سفارش"}</p>
          <Barcode value={code} tall />
          <p className="text-center text-base font-black tracking-wider" dir="ltr">{code}</p>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-neutral-500 pt-2 text-[11px] leading-5">
          <p>تعداد اقلام: <b>{formatNum(order.items.length)} قلم ({formatNum(totalQty)} واحد)</b></p>
          <p>هزینه ارسال: <b>{order.shippingCost ? `${formatToman(order.shippingCost)} — پس‌کرایه` : "پرداخت‌شده / رایگان"}</b></p>
          <p>تاریخ ارسال: <b>{todayFa()}</b></p>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] leading-4 text-neutral-500">در صورت عدم تحویل، مرسوله به فرستنده بازگردانده شود — {store.name}</p>
    </div>
  );
}

/* ---------- برگه بسته‌بندی انبار ---------- */
function PackingDoc({ order, store }: { order: Order; store: StoreInfo }) {
  return (
    <div className="bg-white p-6 font-sans text-[13px] leading-6 text-black">
      <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-light.png" alt="داروخانه خودرو" className="mb-1.5 h-11 w-auto" />
          <p className="text-xl font-black">{store.name} — انبار</p>
          <p className="mt-1 text-neutral-700">مقصد: {order.city} — شرکت حمل: {order.carrier}</p>
        </div>
        <div className="shrink-0 text-left">
          <p className="text-xl font-black">برگه بسته‌بندی انبار</p>
          <p className="mt-1">سفارش: <b dir="ltr">{order.number}</b></p>
          <p>تاریخ: {todayFa()}</p>
        </div>
      </div>

      <p className="mt-3 text-[13px]">
        مشتری: <b>{order.customerName}</b> ({order.customerType}) — تلفن: <span dir="ltr">{order.phone}</span>
      </p>

      <table className="mt-3 w-full border-collapse border border-black text-[13px]">
        <thead>
          <tr className="bg-neutral-200 font-bold">
            <th className="border border-black px-2 py-1.5">ردیف</th>
            <th className="border border-black px-2 py-1.5">کالا</th>
            <th className="border border-black px-2 py-1.5">واحد برداشت</th>
            <th className="border border-black px-2 py-1.5">تعداد لازم</th>
            <th className="border border-black px-2 py-1.5">برداشته شد</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it, i) => (
            <tr key={i} className="h-10">
              <td className="border border-black px-2 py-1.5 text-center">{formatNum(i + 1)}</td>
              <td className="border border-black px-2 py-1.5 font-semibold">{it.name}</td>
              <td className="border border-black px-2 py-1.5 text-center">{it.unit ?? "عدد"}</td>
              <td className="border border-black px-2 py-1.5 text-center font-bold">{formatNum(it.qty)}</td>
              <td className="border border-black px-2 py-1.5"><span className="inline-block h-5 w-5 border-2 border-black align-middle" /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 border border-neutral-400 bg-neutral-50 px-3 py-2 text-[12px]">
        قبل از بستن کارتن/بسته، تعداد هر قلم با فاکتور تطبیق داده شود؛ در صورت مغایرت، بسته‌بندی متوقف و به مدیر فروش اطلاع داده شود.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-4 text-[12px]">
        <p>نام بسته‌بند: <span className="inline-block w-28 border-b border-black align-bottom">&nbsp;</span></p>
        <p>ناظر بسته‌بندی: <span className="inline-block w-28 border-b border-black align-bottom">&nbsp;</span></p>
        <p>ساعت بسته‌بندی: <span className="inline-block w-24 border-b border-black align-bottom">&nbsp;</span></p>
      </div>

      <div className="mx-auto mt-6 w-64">
        <Barcode value={order.number} />
        <p className="text-center text-[11px]" dir="ltr">{order.number}</p>
      </div>
    </div>
  );
}

/* ---------- مودال پیش‌نمایش و چاپ ---------- */
const LABEL_SIZES = [
  { id: "A6", label: "A6 — لیبل کوچک (۱۰۵×۱۴۸)", mm: 105 },
  { id: "A5", label: "A5 — نیم‌برگ A4 (۱۴۸×۲۱۰)", mm: 148 },
  { id: "A4", label: "A4 — تمام‌برگ", mm: 210 },
] as const;

const KIND_META: Record<PrintKind, { title: string; icon: typeof ReceiptText; hint: string }> = {
  invoice: { title: "پیش‌نمایش فاکتور فروش", icon: ReceiptText, hint: "چاپ روی کاغذ A4 — مناسب ارائه به مشتری و بایگانی" },
  label: { title: "پیش‌نمایش لیبل آدرس مرسوله", icon: Tag, hint: "روی A4 چاپ و دور خط برش جدا کنید، یا اندازه برگه لیبل را انتخاب کنید" },
  packing: { title: "پیش‌نمایش برگه بسته‌بندی انبار", icon: ClipboardCheck, hint: "چاپ روی A4 — چک‌لیست برداشت کالا از قفسه" },
};

export function PrintPreviewModal({
  kind,
  order,
  store,
  onClose,
  onPrinted,
}: {
  kind: PrintKind | null;
  order: Order | null;
  store: StoreInfo;
  onClose: () => void;
  onPrinted?: (kind: PrintKind, order: Order) => void;
}) {
  const [labelSize, setLabelSize] = useState<(typeof LABEL_SIZES)[number]>(LABEL_SIZES[1]);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  if (!kind || !order) return null;
  const Meta = KIND_META[kind];
  const doc =
    kind === "invoice" ? (
      <InvoiceDoc order={order} store={store} />
    ) : kind === "label" ? (
      <LabelDoc order={order} store={store} />
    ) : (
      <PackingDoc order={order} store={store} />
    );
  const printWidth = kind === "label" ? `${labelSize.mm}mm` : undefined;

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={Meta.title}
        wide
        footer={
          <>
            <button
              className={btnPrimary}
              onClick={() => {
                onPrinted?.(kind, order);
                setTimeout(() => window.print(), 60);
              }}
            >
              <Printer className="h-4 w-4" /> چاپ سند
            </button>
            <button className={btnGhost} onClick={onClose}>بستن پیش‌نمایش</button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm text-neutral-500">
              <Meta.icon className="h-4 w-4 text-emerald-600" /> {Meta.hint}
            </p>
            {kind === "label" && (
              <select
                aria-label="اندازه لیبل"
                value={labelSize.id}
                onChange={(e) => setLabelSize(LABEL_SIZES.find((s) => s.id === e.target.value) ?? LABEL_SIZES[1])}
                className="w-auto rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-900"
              >
                {LABEL_SIZES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            )}
          </div>
          <div className="overflow-x-auto rounded-2xl bg-neutral-200/70 p-3 sm:p-5 dark:bg-neutral-800">
            <div
              className="mx-auto bg-white text-black shadow-lg"
              style={{ width: printWidth ?? "210mm", maxWidth: "100%" }}
            >
              {doc}
            </div>
          </div>
          <p className="text-[11px] leading-5 text-neutral-400">
            پیش‌نمایش فقط برای کنترل ظاهر است؛ خروجی چاپ دقیقاً همین سند را بدون پس‌زمینه پنل چاپ می‌کند. برای شروع چاپ از دکمه «چاپ سند» استفاده کنید.
          </p>
        </div>
      </Modal>

      {mounted &&
        createPortal(
          <div id="print-area" className="hidden print:block">
            <div style={printWidth ? { width: printWidth, marginInline: "auto" } : undefined}>{doc}</div>
          </div>,
          document.body,
        )}
    </>
  );
}
