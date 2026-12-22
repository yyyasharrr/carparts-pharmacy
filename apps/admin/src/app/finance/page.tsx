"use client";

import { useMemo, useState } from "react";
import { Download, Eye, Plus, Printer, ReceiptText, Tag, Trash2, Wallet } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman, type Order } from "@/lib/data";
import { NumberInput } from "@/components/number-input";
import { Badge, BarChart, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, StatCard, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";
import { PrintPreviewModal, type PrintKind } from "@/components/print-docs";

type Tab = "tx" | "expenses" | "reports" | "invoices";

function downloadCsv(filename: string, rows: string[][]) {
  const csv = "﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FinancePage() {
  const { data, add, remove, log } = useAdminData();
  const [tab, setTab] = useState<Tab>("tx");
  const [txFilter, setTxFilter] = useState("همه");
  const [expForm, setExpForm] = useState({ title: "", category: "هزینه جاری", amount: 0, date: "", note: "" });
  const [deleteExpId, setDeleteExpId] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<Order | null>(null);
  const [printKind, setPrintKind] = useState<PrintKind | null>(null);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const activeOrders = data.orders.filter((o) => o.status !== "لغوشده" && o.status !== "منقضی‌شده");
  const grossSales = activeOrders.reduce((s, o) => s + o.total + o.shippingCost, 0);
  const cogs = activeOrders.reduce((s, o) => s + o.items.reduce((sum, it) => {
    const p = data.products.find((x) => x.name === it.name);
    return sum + it.qty * (p?.purchasePrice ?? it.price * 0.7);
  }, 0), 0);
  const grossProfit = activeOrders.reduce((s, o) => s + o.total, 0) - cogs;
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;
  const paidAmount = data.transactions.filter((t) => t.status === "موفق").reduce((s, t) => s + t.amount, 0);
  const pendingAmount = data.transactions.filter((t) => t.status === "در انتظار").reduce((s, t) => s + t.amount, 0);
  const wholesalePaid = data.orders.filter((o) => o.customerType === "عمده" && o.paymentStatus.includes("پرداخت‌شده")).reduce((s, o) => s + o.total, 0);

  const productSales = useMemo(() => {
    const m = new Map<string, { qty: number; revenue: number }>();
    for (const o of activeOrders) for (const it of o.items) {
      const cur = m.get(it.name) ?? { qty: 0, revenue: 0 };
      cur.qty += it.qty; cur.revenue += it.qty * it.price; m.set(it.name, cur);
    }
    return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.revenue - a.revenue);
  }, [data.orders, activeOrders]);

  const byDay = [
    { label: "امروز", value: Math.round(activeOrders.filter((o) => o.createdAt.includes("امروز")).reduce((s, o) => s + o.total, 0) / 10000000) },
    { label: "دیروز", value: Math.round(activeOrders.filter((o) => o.createdAt.includes("دیروز")).reduce((s, o) => s + o.total, 0) / 10000000) },
    { label: "۲ روز پیش", value: Math.round(activeOrders.filter((o) => o.createdAt.includes("۲ روز")).reduce((s, o) => s + o.total, 0) / 10000000) },
    { label: "۳ روز پیش", value: Math.round(activeOrders.filter((o) => o.createdAt.includes("۳ روز")).reduce((s, o) => s + o.total, 0) / 10000000) },
  ];

  const filteredTx = data.transactions.filter((t) => txFilter === "همه" || t.status === txFilter);

  const addExpense = () => {
    if (!expForm.title.trim() || !(expForm.amount > 0)) return;
    add("expenses", { id: nextId("e"), ...expForm, amount: expForm.amount * 10, date: expForm.date || "امروز" } as unknown as Record<string, unknown>);
    log(`ثبت هزینه «${expForm.title.trim()}» — ${formatToman(expForm.amount * 10)}`, "مالی");
    setExpForm({ title: "", category: "هزینه جاری", amount: 0, date: "", note: "" });
  };

  const exportTx = () => downloadCsv("transactions.csv", [
    ["شناسه", "نوع", "درگاه/روش", "سفارش", "مشتری", "مبلغ (ریال)", "وضعیت", "مرجع", "تاریخ"],
    ...data.transactions.map((t) => [t.id, t.kind, t.gateway, t.orderNumber, t.customerName, String(t.amount), t.status, t.ref, t.date]),
  ]);

  const exportProducts = () => downloadCsv("product-sales.csv", [
    ["محصول", "تعداد فروش", "درآمد فروش (ریال)"],
    ...productSales.map((r) => [r.name, String(r.qty), String(r.revenue)]),
  ]);

  const tabBtn = (t: Tab, label: string) => (
    <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${tab === t ? "bg-emerald-600 text-white" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}>{label}</button>
  );

  return (
    <section className="space-y-4">
      <PageHeader title="مالی و فاکتورها" description="داشبورد مالی، تراکنش‌های درگاه، هزینه‌ها، گزارش سود و زیان و خروجی‌های CSV." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="مجموع فروش (با ارسال)" value={formatToman(grossSales)} icon={Wallet} />
        <StatCard label="سود ناخالص فروش" value={formatToman(grossProfit)} sub="پس از کسر قیمت خرید اقلام" />
        <StatCard label="کل هزینه‌های ثبت‌شده" value={formatToman(totalExpenses)} />
        <StatCard label="سود خالص تقریبی" value={formatToman(netProfit)} sub="سود ناخالص منهای هزینه‌ها" />
        <StatCard label="دریافت موفق درگاه و حواله‌ها" value={formatToman(paidAmount)} />
        <StatCard label="فروش عمده پرداخت‌شده" value={formatToman(wholesalePaid)} sub={`در انتظار وصول درگاه: ${formatToman(pendingAmount)}`} />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">روند فروش (میلیون تومان)</h3>
          <Badge>محاسبه از سفارش‌های فعلی</Badge>
        </div>
        <BarChart data={byDay} />
      </Card>

      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-neutral-800 dark:bg-neutral-900">
        {tabBtn("tx", "تراکنش‌ها")}
        {tabBtn("expenses", "هزینه‌ها")}
        {tabBtn("reports", "گزارش و خروجی")}
        {tabBtn("invoices", "فاکتورها")}
      </div>

      {tab === "tx" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto">
              {["همه", "موفق", "ناموفق", "در انتظار"].map((f) => (
                <button key={f} onClick={() => setTxFilter(f)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${txFilter === f ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"}`}>{f}</button>
              ))}
            </div>
            <button className={btnGhost} onClick={exportTx}><Download className="h-4 w-4" /> خروجی CSV تراکنش‌ها</button>
          </div>
          {filteredTx.length === 0 ? <EmptyState text="تراکنشی با این وضعیت وجود ندارد." /> : (
            <TableWrap minWidth="860px">
              <thead><tr><th className={thCls}>نوع تراکنش</th><th className={thCls}>مشتری / سفارش</th><th className={thCls}>درگاه</th><th className={thCls}>مبلغ</th><th className={thCls}>وضعیت</th><th className={thCls}>مرجع</th><th className={thCls}>تاریخ</th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredTx.map((t) => (
                  <tr key={t.id}>
                    <td className={tdCls}>{t.kind}</td>
                    <td className={tdCls}><span className="block font-medium">{t.customerName}</span><span className="text-xs text-neutral-400" dir="ltr">{t.orderNumber}</span></td>
                    <td className={tdCls}>{t.gateway}</td>
                    <td className={tdCls}>{formatToman(t.amount)}</td>
                    <td className={tdCls}><Badge>{t.status}</Badge></td>
                    <td className={tdCls}><span dir="ltr">{t.ref}</span></td>
                    <td className={tdCls}>{t.date}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </div>
      )}

      {tab === "expenses" && (
        <div className="space-y-3">
          <Card className="grid gap-3 p-4 md:grid-cols-[1fr_180px_180px_160px_auto] md:items-end">
            <Field label="عنوان هزینه *"><input className={inputCls} value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="مثلاً: شارژ پیامک" /></Field>
            <Field label="دسته‌بندی">
              <select className={inputCls} value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                <option>هزینه جاری</option><option>اجاره</option><option>حقوق</option><option>بازاریابی و پیامک</option><option>ارسال</option><option>سایر</option>
              </select>
            </Field>
            <Field label="مبلغ (تومان) *"><NumberInput step={1000} placeholder="۰" value={expForm.amount || ""} onChange={(raw) => setExpForm({ ...expForm, amount: Number(raw) })} /></Field>
            <Field label="تاریخ (شمسی)"><input className={inputCls} value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} placeholder="۱۴۰۵/۰۳/۱۵" /></Field>
            <button className={btnPrimary} onClick={addExpense}><Plus className="h-4 w-4" /> ثبت هزینه</button>
          </Card>
          {data.expenses.length === 0 ? <EmptyState text="هزینه‌ای ثبت نشده است." /> : (
            <TableWrap minWidth="720px">
              <thead><tr><th className={thCls}>عنوان</th><th className={thCls}>دسته</th><th className={thCls}>مبلغ</th><th className={thCls}>تاریخ</th><th className={thCls}>توضیحات</th><th className={thCls}>عملیات</th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {data.expenses.map((e) => (
                  <tr key={e.id}><td className={tdCls}>{e.title}</td><td className={tdCls}><Badge>{e.category}</Badge></td><td className={tdCls}>{formatToman(e.amount)}</td><td className={tdCls}>{e.date}</td><td className={tdCls}>{e.note || "—"}</td>
                    <td className={tdCls}><button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteExpId(e.id)} aria-label={`حذف هزینه ${e.title}`}><Trash2 className="h-4 w-4" /></button></td></tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">گزارش سود و زیان (خلاصه)</h3>
              <button className={btnGhost} onClick={exportProducts}><Download className="h-4 w-4" /> CSV فروش محصولات</button>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between border-b border-dashed border-neutral-200 pb-2 dark:border-neutral-700"><dt>فروش کل</dt><dd className="font-bold">{formatToman(grossSales)}</dd></div>
              <div className="flex justify-between border-b border-dashed border-neutral-200 pb-2 dark:border-neutral-700"><dt>بهای تمام‌شده (قیمت خرید اقلام)</dt><dd className="font-bold">{formatToman(cogs)}</dd></div>
              <div className="flex justify-between border-b border-dashed border-neutral-200 pb-2 dark:border-neutral-700"><dt>سود ناخالص</dt><dd className="font-bold text-emerald-700 dark:text-emerald-300">{formatToman(grossProfit)}</dd></div>
              <div className="flex justify-between border-b border-dashed border-neutral-200 pb-2 dark:border-neutral-700"><dt>هزینه‌های ثبت‌شده</dt><dd className="font-bold">{formatToman(totalExpenses)}</dd></div>
              <div className="flex justify-between"><dt className="font-bold">سود خالص تقریبی</dt><dd className={`font-extrabold ${netProfit >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-red-600"}`}>{formatToman(netProfit)}</dd></div>
            </dl>
            <p className="mt-3 text-xs leading-5 text-neutral-400">این خلاصه از سفارش‌ها، قیمت خرید محصولات و هزینه‌های ثبت‌شده در پنل محاسبه می‌شود و جایگزین دفاتر رسمی حسابداری نیست.</p>
          </Card>
          <Card className="p-4 sm:p-5">
            <h3 className="font-bold">فروش محصولات</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {productSales.map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2.5 dark:bg-neutral-800">
                  <span className="min-w-0 truncate">{r.name} <span className="text-neutral-400">({formatNum(r.qty)} عدد)</span></span>
                  <span className="shrink-0 font-bold">{formatToman(r.revenue)}</span>
                </li>
              ))}
              {productSales.length === 0 && <li className="text-neutral-400">هنوز فروشی ثبت نشده است.</li>}
            </ul>
          </Card>
        </div>
      )}

      {tab === "invoices" && (
        data.orders.length === 0 ? <EmptyState text="فاکتوری صادر نشده است." /> : (
          <TableWrap minWidth="760px">
            <thead><tr><th className={thCls}>شماره فاکتور/سفارش</th><th className={thCls}>خریدار</th><th className={thCls}>مبلغ فاکتور</th><th className={thCls}>وضعیت پرداخت</th><th className={thCls}>عملیات</th></tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {data.orders.map((o) => (
                <tr key={o.id}><td className={tdCls}><span dir="ltr" className="font-bold">{o.number}</span></td><td className={tdCls}>{o.customerName}</td><td className={tdCls}>{formatToman(o.total + o.shippingCost)}</td><td className={tdCls}><Badge>{o.paymentStatus}</Badge></td>
                  <td className={tdCls}><span className="flex items-center gap-1.5"><button className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800" onClick={() => setInvoice(o)}><Eye className="h-3.5 w-3.5" /> مشاهده فاکتور</button><button aria-label="چاپ فاکتور" title="چاپ فاکتور" className="rounded-lg bg-neutral-100 p-1.5 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700" onClick={() => { setPrintOrder(o); setPrintKind("invoice"); }}><Printer className="h-3.5 w-3.5" /></button></span></td></tr>
              ))}
            </tbody>
          </TableWrap>
        )
      )}

      <Modal open={!!invoice} onClose={() => setInvoice(null)} title={invoice ? `فاکتور سفارش ${invoice.number}` : ""}
        footer={invoice ? (<>
          <button className={btnPrimary} onClick={() => { setPrintOrder(invoice); setPrintKind("invoice"); }}><ReceiptText className="h-4 w-4" /> چاپ فاکتور</button>
          <button className={btnGhost} onClick={() => { setPrintOrder(invoice); setPrintKind("label"); }}><Tag className="h-4 w-4" /> لیبل آدرس</button>
          <button className={btnGhost} onClick={() => setInvoice(null)}>بستن</button>
        </>) : undefined}>
        {invoice && (
          <div className="space-y-2 text-sm">
            <p className="text-center text-base font-extrabold">داروخانه خودرو — فاکتور فروش</p>
            <p className="text-center text-xs text-neutral-400">{data.store.name} — {data.store.phone} — {data.store.address}</p>
            <div className="border-t border-dashed border-neutral-300 pt-3 space-y-1.5 dark:border-neutral-700">
              <p>خریدار: {invoice.customerName} ({invoice.customerType}) — {invoice.phone}</p>
              <p>آدرس ارسال: {invoice.address}</p>
              {invoice.items.map((it, i) => <p key={i} className="flex justify-between gap-2"><span className="min-w-0 truncate">{it.name} × {formatNum(it.qty)}</span><span className="shrink-0">{formatToman(it.price * it.qty)}</span></p>)}
              <p className="flex justify-between"><span>ارسال ({invoice.carrier})</span><span>{invoice.shippingCost ? formatToman(invoice.shippingCost) : "رایگان"}</span></p>
              <p className="flex justify-between border-t border-dashed border-neutral-300 pt-2 font-extrabold dark:border-neutral-700"><span>مبلغ قابل پرداخت</span><span>{formatToman(invoice.total + invoice.shippingCost)}</span></p>
              <p>وضعیت پرداخت: <Badge>{invoice.paymentStatus}</Badge></p>
            </div>
          </div>
        )}
      </Modal>

      <PrintPreviewModal
        kind={printKind}
        order={printOrder}
        store={data.store}
        onClose={() => setPrintKind(null)}
        onPrinted={(k, o) => log(`چاپ ${k === "invoice" ? "فاکتور" : k === "label" ? "لیبل آدرس" : "برگه بسته‌بندی"} سفارش ${o.number} از بخش مالی`, "مالی")}
      />

      <ConfirmModal open={!!deleteExpId} onClose={() => setDeleteExpId(null)} title="حذف هزینه" description="این هزینه از گزارش‌های مالی حذف شود؟" confirmLabel="حذف هزینه"
        onConfirm={() => { if (deleteExpId) { remove("expenses", deleteExpId); log("حذف هزینه ثبت‌شده", "مالی"); } }} />
    </section>
  );
}
