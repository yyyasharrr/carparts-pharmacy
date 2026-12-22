"use client";

import { useState } from "react";
import { Package, Plus, Trash2, X } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman } from "@/lib/data";
import { NumberInput } from "@/components/number-input";
import { Badge, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, PageHeader, Tabs, inputCls } from "@/components/ui";

const TABS = [
  { href: "/products", label: "محصولات" },
  { href: "/products/categories", label: "دسته‌بندی‌ها" },
  { href: "/products/fitment", label: "فیت‌منت خودروها" },
  { href: "/products/packs", label: "پک‌ها" },
  { href: "/products/inventory", label: "انبار و ایمپورت" },
];

interface Row { productId: string; qty: number }

export default function PacksPage() {
  const { data, add, update, remove, log } = useAdminData();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<Row[]>([{ productId: data.products[0]?.id ?? "", qty: 1 }]);
  const [price, setPrice] = useState(0);
  const [wholesalePrice, setWholesalePrice] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const productById = (id: string) => data.products.find((p) => p.id === id);
  const componentsTotal = rows.reduce((s, r) => s + (productById(r.productId)?.retailPrice ?? 0) * r.qty, 0);
  const packStock = (items: Row[]) =>
    Math.min(...items.map((r) => Math.floor((productById(r.productId)?.stock ?? 0) / Math.max(r.qty, 1))), Infinity);

  const save = () => {
    if (!name.trim() || rows.length === 0) return;
    add("packs", {
      id: nextId("pk"), name: name.trim(), description,
      items: rows.map((r) => ({ productId: r.productId, qty: Number(r.qty) || 1 })),
      price: (Number(price) || 0) * 10 || componentsTotal, wholesalePrice: (Number(wholesalePrice) || 0) * 10 || Math.round(((Number(price) || 0) * 10 || componentsTotal) * 0.9),
      active: true,
    } as unknown as Record<string, unknown>);
    log(`ساخت پک «${name.trim()}»`, "محصولات");
    setName(""); setDescription(""); setPrice(0); setWholesalePrice(0);
    setRows([{ productId: data.products[0]?.id ?? "", qty: 1 }]);
  };

  return (
    <section className="space-y-4">
      <Tabs tabs={TABS} />
      <PageHeader title="پک‌های چندمحصولی" description="پک آماده فروش (مثل سرویس دوره‌ای) و پک عمده کارتنی؛ موجودی پک از اجزای آن محاسبه می‌شود." />

      <Card className="space-y-3 p-4 sm:p-5">
        <h3 className="font-bold">ساخت پک جدید</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="نام پک *"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="پک سرویس دوره‌ای پژو ۲۰۶" /></Field>
          <Field label="توضیح کوتاه"><input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="grid grid-cols-[1fr_96px_auto] items-end gap-2">
              <Field label={i === 0 ? "قطعه داخل پک" : "قطعه"}>
                <select className={inputCls} value={row.productId} onChange={(e) => setRows(rows.map((r, j) => j === i ? { ...r, productId: e.target.value } : r))}>
                  {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="تعداد">
                <NumberInput min={1} value={row.qty} onChange={(raw) => setRows(rows.map((r, j) => j === i ? { ...r, qty: Number(raw) } : r))} />
              </Field>
              <button className="rounded-xl p-2.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="حذف قطعه از پک" disabled={rows.length === 1}><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button className={btnGhost} onClick={() => setRows([...rows, { productId: data.products[0]?.id ?? "", qty: 1 }])}><Plus className="h-4 w-4" /> افزودن قطعه به پک</button>
          <p className="text-sm text-neutral-500">جمع قیمت اجزا به‌صورت خرده: <span className="font-bold text-neutral-900 dark:text-neutral-50">{formatToman(componentsTotal)}</span></p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="قیمت پک — خرده (تومان)" hint="خالی بگذارید تا جمع اجزا ثبت شود"><NumberInput step={1000} placeholder="۰" value={price || ""} onChange={(raw) => setPrice(Number(raw))} /></Field>
          <Field label="قیمت پک — عمده (تومان)"><NumberInput step={1000} placeholder="۰" value={wholesalePrice || ""} onChange={(raw) => setWholesalePrice(Number(raw))} /></Field>
        </div>
        <div><button className={btnPrimary} onClick={save}><Package className="h-4 w-4" /> ساخت پک</button></div>
      </Card>

      {data.packs.length === 0 ? <EmptyState text="هنوز پکی ساخته نشده است. اولین پک را از فرم بالا بسازید." /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.packs.map((pack) => {
            const stock = packStock(pack.items);
            const sum = pack.items.reduce((s, r) => s + (productById(r.productId)?.retailPrice ?? 0) * r.qty, 0);
            const discount = sum > 0 ? Math.round((1 - pack.price / sum) * 100) : 0;
            return (
              <Card key={pack.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{pack.name}</p>
                    <p className="mt-0.5 truncate text-sm text-neutral-500">{pack.description}</p>
                  </div>
                  <button onClick={() => update("packs", pack.id, { active: !pack.active })}><Badge>{pack.active ? "فعال" : "غیرفعال"}</Badge></button>
                </div>
                <ul className="mt-3 space-y-1.5 rounded-xl bg-neutral-50 p-3 text-sm dark:bg-neutral-800">
                  {pack.items.map((r, i) => (
                    <li key={i} className="flex justify-between gap-2"><span className="min-w-0 truncate">{productById(r.productId)?.name ?? "—"}</span><span className="shrink-0 text-neutral-500">× {formatNum(r.qty)}</span></li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>قیمت پک: <b>{formatToman(pack.price)}</b>{discount > 0 && <span className="text-emerald-600"> ({formatNum(discount)}٪ ارزان‌تر از اجزا)</span>}</span>
                  <span className="text-neutral-500">عمده: {formatToman(pack.wholesalePrice)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm text-neutral-500">موجودی قابل فروش پک: <b className="text-neutral-900 dark:text-neutral-50">{Number.isFinite(stock) ? formatNum(stock) : "—"} عدد</b></span>
                  <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(pack.id)} aria-label={`حذف پک ${pack.name}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} title="حذف پک" description="این پک از فهرست فروش حذف شود؟" confirmLabel="حذف پک"
        onConfirm={() => { if (deleteId) { remove("packs", deleteId); log("حذف پک محصولی", "محصولات"); } }} />
    </section>
  );
}
