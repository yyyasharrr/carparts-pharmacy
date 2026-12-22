"use client";
import { fuzzyMatch } from "@/lib/search";

import { useMemo, useState } from "react";
import { Ban, Eye, Plus } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman, type Customer } from "@/lib/data";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";

export default function CustomersPage() {
  const { data, add, update, log } = useAdminData();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("همه");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "تهران", address: "", type: "خرده" as Customer["type"], businessName: "" });

  const filtered = data.customers.filter((c) =>
    (type === "همه" || c.type === type) &&
    (!query.trim() || fuzzyMatch(query, `${c.name} ${c.businessName ?? ""} ${c.phone}`)),
  );

  const customerTotals = (c: Customer) => {
    const orders = data.orders.filter((o) => o.customerId === c.id);
    const paid = orders.filter((o) => o.paymentStatus.includes("پرداخت‌شده")).reduce((s, o) => s + o.total, 0);
    return { orders, paid };
  };

  const detail = detailId ? data.customers.find((c) => c.id === detailId) ?? null : null;

  const saveNew = () => {
    if (!form.name.trim() || !form.phone.trim()) return;
    add("customers", {
      id: nextId("cu"), ...form, status: "فعال", discountPercent: 0, vehicles: [], joinedAt: "امروز",
    } as unknown as Record<string, unknown>);
    log(`افزودن مشتری «${form.name.trim()}»`, "مشتریان");
    setForm({ name: "", phone: "", email: "", city: "تهران", address: "", type: "خرده", businessName: "" });
    setAddOpen(false);
  };

  const blockTarget = blockId ? data.customers.find((c) => c.id === blockId) : null;

  return (
    <section className="space-y-4">
      <PageHeader
        title="مشتریان"
        description="مشتریان خرده و عمده، اطلاعات تماس، آدرس‌ها، گاراژ خودروها و تاریخچه خرید و فعالیت."
        action={<button className={btnPrimary} onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> افزودن مشتری</button>}
      />

      <Card className="grid gap-3 p-4 md:grid-cols-[1fr_220px] md:items-end">
        <Field label="جست‌وجو (نام، موبایل یا نام فروشگاه)">
          <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="مثلاً: رضا یا 0912…" />
        </Field>
        <Field label="نوع مشتری">
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
            <option>همه</option><option>خرده</option><option>عمده</option>
          </select>
        </Field>
      </Card>

      {filtered.length === 0 ? <EmptyState text="مشتری‌ای با این فیلتر پیدا نشد." /> : (
        <TableWrap minWidth="860px">
          <thead><tr><th className={thCls}>مشتری</th><th className={thCls}>تماس</th><th className={thCls}>شهر</th><th className={thCls}>سفارش‌ها</th><th className={thCls}>مجموع خرید پرداخت‌شده</th><th className={thCls}>وضعیت حساب</th><th className={thCls}>عملیات</th></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map((c) => {
              const t = customerTotals(c);
              return (
                <tr key={c.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                  <td className={tdCls}>
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">{c.name.slice(0, 1)}</span>
                      <span><span className="block font-semibold">{c.name}</span><span className="text-xs text-neutral-400">{c.type}{c.businessName ? ` — ${c.businessName}` : ""}</span></span>
                    </span>
                  </td>
                  <td className={tdCls}><span dir="ltr">{c.phone}</span>{c.email && <span className="block text-xs text-neutral-400">{c.email}</span>}</td>
                  <td className={tdCls}>{c.city}</td>
                  <td className={tdCls}>{formatNum(t.orders.length)}</td>
                  <td className={tdCls}>{formatToman(t.paid)}</td>
                  <td className={tdCls}><Badge>{c.status}</Badge></td>
                  <td className={tdCls}>
                    <span className="flex gap-1">
                      <button className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800" onClick={() => setDetailId(c.id)}><Eye className="h-3.5 w-3.5" /> پروفایل</button>
                      <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setBlockId(c.id)} aria-label={c.status === "مسدود" ? "رفع مسدودی" : "مسدود کردن مشتری"}><Ban className="h-4 w-4" /></button>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}

      <Modal open={!!detail} onClose={() => setDetailId(null)} title={detail ? `پروفایل ${detail.name}` : ""} wide
        footer={<><button className={btnGhost} onClick={() => setDetailId(null)}>بستن</button><button className={btnDanger} onClick={() => detail && setBlockId(detail.id)}>{detail?.status === "مسدود" ? "رفع مسدودی حساب" : "مسدود کردن حساب"}</button></>}>
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-extrabold">{detail.name}</p>
                <p className="text-sm text-neutral-500">{detail.type}{detail.businessName ? ` — ${detail.businessName}` : ""} — عضویت: {detail.joinedAt}</p>
              </div>
              <Badge>{detail.status}</Badge>
            </div>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p><span className="text-neutral-400">موبایل: </span><span dir="ltr">{detail.phone}</span></p>
              <p><span className="text-neutral-400">ایمیل: </span>{detail.email || "—"}</p>
              <p><span className="text-neutral-400">شهر: </span>{detail.city}</p>
              <p><span className="text-neutral-400">آدرس: </span>{detail.address || "—"}</p>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-bold">خودروهای ثبت‌شده (گاراژ مشتری)</p>
              {detail.vehicles.length === 0 ? <p className="text-sm text-neutral-400">خودرویی ثبت نشده است.</p> : (
                <div className="flex flex-wrap gap-2">{detail.vehicles.map((v) => <span key={v} className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold dark:bg-neutral-800">{v}</span>)}</div>
              )}
            </div>
            {detail.type === "عمده" && (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">تخفیف عمده</p><p className="mt-1 text-sm font-bold">{formatNum(detail.discountPercent)}٪</p></div>
                <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">مجموع پرداخت‌شده</p><p className="mt-1 text-sm font-bold">{formatToman(customerTotals(detail).paid)}</p></div>
                <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">روش پرداخت عمده</p><p className="mt-1 text-sm font-bold">پیش‌پرداخت آنلاین</p></div>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-bold">تاریخچه سفارش‌ها</p>
              {customerTotals(detail).orders.length === 0 ? <p className="text-sm text-neutral-400">سفارشی ثبت نشده است.</p> : (
                <ul className="space-y-1.5">
                  {customerTotals(detail).orders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-sm dark:bg-neutral-800">
                      <span><span dir="ltr" className="font-bold">{o.number}</span> — {o.createdAt}</span>
                      <span className="flex items-center gap-2">{formatToman(o.total)} <Badge>{o.status}</Badge></span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-neutral-400">مجموع خرید پرداخت‌شده: {formatToman(customerTotals(detail).paid)} — تاریخچه فعالیت کامل در گزارش ممیزی (بخش تنظیمات) قابل پیگیری است.</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="افزودن مشتری جدید"
        footer={<><button className={btnPrimary} onClick={saveNew}>ثبت مشتری</button><button className={btnGhost} onClick={() => setAddOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نام و نام خانوادگی *"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="شماره موبایل *"><input className={inputCls} dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09…" /></Field>
          <Field label="ایمیل"><input className={inputCls} dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="شهر"><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="نوع مشتری">
            <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Customer["type"] })}>
              <option>خرده</option><option>عمده</option>
            </select>
          </Field>
          {form.type === "عمده" && (
            <Field label="نام فروشگاه/شرکت"><input className={inputCls} value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></Field>
          )}
          <div className="sm:col-span-2"><Field label="آدرس"><textarea className={inputCls} rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field></div>
        </div>
      </Modal>

      <ConfirmModal open={!!blockTarget} onClose={() => setBlockId(null)} title={blockTarget?.status === "مسدود" ? "رفع مسدودی مشتری" : "مسدود کردن مشتری"}
        description={blockTarget ? `حساب «${blockTarget.name}» ${blockTarget.status === "مسدود" ? "رفع مسدودی و فعال می‌شود؟" : "مسدود شود؟ مشتری دیگر نمی‌تواند وارد شود یا سفارش جدید ثبت کند. سفارش‌های قبلی او دست‌نخورده می‌مانند."}` : ""}
        confirmLabel={blockTarget?.status === "مسدود" ? "رفع مسدودی" : "مسدود کردن"}
        onConfirm={() => {
          if (!blockTarget) return;
          const nextStatus = blockTarget.status === "مسدود" ? "فعال" : "مسدود";
          update("customers", blockTarget.id, { status: nextStatus });
          log(`${nextStatus === "مسدود" ? "مسدود کردن" : "رفع مسدودی"} مشتری «${blockTarget.name}»`, "مشتریان");
        }} />
    </section>
  );
}
