"use client";
import { fuzzyMatch } from "@/lib/search";

import { useMemo, useState } from "react";
import { ClipboardCheck, Eye, Printer, ReceiptText, Tag } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { formatNum, formatToman, type Order } from "@/lib/data";
import { Badge, btnGhost, btnPrimary, Card, EmptyState, Field, Modal, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";
import { PrintPreviewModal, type PrintKind } from "@/components/print-docs";

const STATUSES = ["همه", "جدید", "در انتظار پرداخت", "آماده پردازش", "آماده ارسال", "ارسال‌شده", "تحویل‌شده", "لغوشده", "منقضی‌شده"];
const CARRIERS = ["تیپاکس", "پست پیشتاز", "باربری بین‌شهری", "اسنپ‌باکس (تهران)", "تحویل حضوری از فروشگاه"];

export default function OrdersPage() {
  const { data, update, log } = useAdminData();
  const [status, setStatus] = useState("همه");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [printKind, setPrintKind] = useState<PrintKind | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);
  const [draftStatus, setDraftStatus] = useState("");
  const [draftCarrier, setDraftCarrier] = useState("");
  const [draftTracking, setDraftTracking] = useState("");

  const filtered = data.orders.filter((o) =>
    (status === "همه" || o.status === status) &&
    (!query.trim() || fuzzyMatch(query, `${o.number} ${o.customerName} ${o.phone}`)),
  );
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of data.orders) m.set(o.status, (m.get(o.status) ?? 0) + 1);
    return m;
  }, [data.orders]);

  const current = selected ? data.orders.find((o) => o.id === selected.id) ?? null : null;

  const open = (o: Order) => {
    setSelected(o);
    setDraftStatus(o.status);
    setDraftCarrier(o.carrier === "—" ? "تیپاکس" : o.carrier);
    setDraftTracking(o.tracking === "—" ? "" : o.tracking);
  };

  const save = () => {
    if (!current) return;
    const changes: string[] = [];
    if (draftStatus !== current.status) changes.push(`وضعیت: ${current.status} ← ${draftStatus}`);
    if (draftCarrier !== current.carrier) changes.push(`شرکت حمل: ${draftCarrier}`);
    if (draftTracking !== current.tracking) changes.push(`کد رهگیری: ${draftTracking}`);
    update("orders", current.id, {
      status: draftStatus,
      carrier: draftCarrier,
      tracking: draftTracking || "—",
      history: [...current.history, { label: changes.join(" — ") || "بازبینی سفارش بدون تغییر", time: "هم‌اکنون" }],
    });
    log(`به‌روزرسانی سفارش ${current.number}${changes.length ? ` (${changes.join("، ")})` : ""}`, "سفارش‌ها");
  };

  return (
    <section className="space-y-4">
      <PageHeader title="سفارش‌ها و ارسال" description="چرخه سفارش از ثبت تا تحویل؛ تغییر وضعیت، شرکت حمل و کد رهگیری از جزئیات هر سفارش ثبت می‌شود." />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium ${
              status === s
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-neutral-300 bg-white hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900"
            }`}
          >
            {s}
            <span className={`rounded-full px-1.5 text-[11px] ${status === s ? "bg-white/25" : "bg-neutral-100 dark:bg-neutral-800"}`}>
              {formatNum(s === "همه" ? data.orders.length : counts.get(s) ?? 0)}
            </span>
          </button>
        ))}
      </div>

      <Card className="p-3 sm:p-4">
        <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجو با شماره سفارش، نام مشتری یا موبایل…" />
      </Card>

      {filtered.length === 0 ? <EmptyState text="سفارشی با این وضعیت و جست‌وجو پیدا نشد." /> : (
        <TableWrap minWidth="860px">
          <thead><tr><th className={thCls}>شماره سفارش</th><th className={thCls}>مشتری</th><th className={thCls}>اقلام</th><th className={thCls}>مبلغ کل</th><th className={thCls}>پرداخت</th><th className={thCls}>وضعیت</th><th className={thCls}>زمان ثبت</th><th className={thCls}>عملیات</th></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <td className={tdCls}><span className="font-bold" dir="ltr">{o.number}</span></td>
                <td className={tdCls}><span className="block font-medium">{o.customerName}</span><span className="text-xs text-neutral-400">{o.customerType} — {o.city}</span></td>
                <td className={tdCls}>{formatNum(o.items.reduce((s, i) => s + i.qty, 0))} قلم</td>
                <td className={tdCls}>{formatToman(o.total + o.shippingCost)}</td>
                <td className={tdCls}><Badge>{o.paymentStatus}</Badge></td>
                <td className={tdCls}><Badge>{o.status}</Badge></td>
                <td className={tdCls}>{o.createdAt}</td>
                <td className={tdCls}>
                  <span className="flex items-center gap-1.5">
                    <button className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800" onClick={() => open(o)}>
                      <Eye className="h-3.5 w-3.5" /> جزئیات
                    </button>
                    <button aria-label="چاپ لیبل آدرس" title="چاپ لیبل آدرس مرسوله" className="rounded-lg bg-neutral-100 p-1.5 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700" onClick={() => { setPrintOrder(o); setPrintKind("label"); }}>
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      <Modal open={!!current} onClose={() => setSelected(null)} title={current ? `سفارش ${current.number}` : ""} wide
        footer={current ? <><button className={btnPrimary} onClick={save}>ذخیره تغییرات سفارش</button><button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("invoice"); }}><ReceiptText className="h-4 w-4" /> چاپ فاکتور</button><button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("label"); }}><Tag className="h-4 w-4" /> لیبل آدرس</button><button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("packing"); }}><ClipboardCheck className="h-4 w-4" /> برگه بسته‌بندی</button><button className={btnGhost} onClick={() => setSelected(null)}>بستن</button></> : undefined}>
        {current && (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                <p className="font-bold">{current.customerName} <span className="text-neutral-400">({current.customerType})</span></p>
                <p className="mt-1 text-neutral-500">{current.phone} — {current.city}</p>
                <p className="mt-1 leading-6 text-neutral-500">{current.address}</p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                <p>روش پرداخت: <b>{current.paymentMethod}</b></p>
                <p className="mt-1">وضعیت پرداخت: <Badge>{current.paymentStatus}</Badge></p>
                <p className="mt-1">زمان ثبت: {current.createdAt}</p>
              </div>
            </div>

            <TableWrap minWidth="520px">
              <thead><tr><th className={thCls}>قلم سفارش</th><th className={thCls}>تعداد (واحد فروش)</th><th className={thCls}>قیمت واحد</th><th className={thCls}>مبلغ</th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {current.items.map((it, i) => (
                  <tr key={i}><td className={tdCls}>{it.name}{it.unit ? <span className="block text-[11px] text-neutral-400">واحد فروش: {it.unit}</span> : null}</td><td className={tdCls}>{formatNum(it.qty)}</td><td className={tdCls}>{formatToman(it.price)}</td><td className={tdCls}>{formatToman(it.price * it.qty)}</td></tr>
                ))}
                <tr><td className={tdCls} colSpan={3}>هزینه ارسال ({current.carrier})</td><td className={tdCls}>{current.shippingCost ? formatToman(current.shippingCost) : "رایگان"}</td></tr>
                <tr className="font-extrabold"><td className={tdCls} colSpan={3}>مبلغ قابل پرداخت</td><td className={tdCls}>{formatToman(current.total + current.shippingCost)}</td></tr>
              </tbody>
            </TableWrap>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="وضعیت سفارش">
                <select className={inputCls} value={draftStatus} onChange={(e) => setDraftStatus(e.target.value)}>
                  {STATUSES.filter((s) => s !== "همه").map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="شرکت حمل‌ونقل">
                <select className={inputCls} value={draftCarrier} onChange={(e) => setDraftCarrier(e.target.value)}>
                  {CARRIERS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="کد رهگیری مرسوله" hint="برای تیپاکس، کد قرارداد بسته درج می‌شود">
                <input className={inputCls} dir="ltr" value={draftTracking} onChange={(e) => setDraftTracking(e.target.value)} placeholder="TPX-…" />
              </Field>
            </div>

            <div>
              <p className="mb-2 text-sm font-bold">تاریخچه تغییرات سفارش</p>
              <ol className="space-y-2 border-r-2 border-neutral-200 pe-4 dark:border-neutral-700">
                {current.history.map((h, i) => (
                  <li key={i} className="relative text-sm">
                    <span className="absolute -right-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    <span className="block">{h.label}</span>
                    <span className="text-xs text-neutral-400">{h.time}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-700">
              <p className="font-extrabold">اسناد چاپی این سفارش</p>
              <p className="mt-1 text-xs leading-5 text-neutral-400">فاکتور رسمی برای مشتری، لیبل آدرس برای چسباندن روی بسته و برگه بسته‌بندی برای چک‌لیست انبار — هر سه با پیش‌نمایش و چاپ تمیز، بدون پس‌زمینه پنل.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("invoice"); }}><ReceiptText className="h-4 w-4" /> چاپ فاکتور</button>
                <button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("label"); }}><Tag className="h-4 w-4" /> چاپ لیبل آدرس</button>
                <button className={btnGhost} onClick={() => { setPrintOrder(current); setPrintKind("packing"); }}><ClipboardCheck className="h-4 w-4" /> برگه بسته‌بندی انبار</button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <PrintPreviewModal
        kind={printKind}
        order={printOrder}
        store={data.store}
        onClose={() => setPrintKind(null)}
        onPrinted={(k, o) => log(`چاپ ${k === "invoice" ? "فاکتور" : k === "label" ? "لیبل آدرس" : "برگه بسته‌بندی"} سفارش ${o.number}`, "سفارش‌ها")}
      />
    </section>
  );
}
