"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum } from "@/lib/data";
import { Badge, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, PageHeader, TableWrap, Tabs, tdCls, thCls, inputCls } from "@/components/ui";

const TABS = [
  { href: "/products", label: "محصولات" },
  { href: "/products/categories", label: "دسته‌بندی‌ها" },
  { href: "/products/fitment", label: "فیت‌منت خودروها" },
  { href: "/products/packs", label: "پک‌ها" },
  { href: "/products/inventory", label: "انبار و ایمپورت" },
];

export default function CategoriesPage() {
  const { data, add, update, remove, log } = useAdminData();
  const [name, setName] = useState("");
  const [parent, setParent] = useState("—");
  const [hue, setHue] = useState(205);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sorted = useMemo(() => [...data.categories].sort((a, b) => a.order - b.order), [data.categories]);

  const save = () => {
    if (!name.trim()) return;
    add("categories", { id: nextId("c"), name: name.trim(), parent, order: sorted.length + 1, active: true, hue } as unknown as Record<string, unknown>);
    log(`افزودن دسته‌بندی «${name.trim()}»`, "محصولات");
    setName("");
  };

  const move = (id: string, dir: 1 | -1) => {
    const idx = sorted.findIndex((c) => c.id === id);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[target];
    update("categories", a.id, { order: b.order });
    update("categories", b.id, { order: a.order });
  };

  return (
    <section className="space-y-4">
      <Tabs tabs={TABS} />
      <PageHeader title="دسته‌بندی‌های محصولات" description="درخت دسته‌بندی فروشگاه؛ ترتیب نمایش در سایت از همین‌جا کنترل می‌شود." />

      <Card className="grid gap-3 p-4 md:grid-cols-[1fr_220px_180px_auto] md:items-end">
        <Field label="نام دسته‌بندی *">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: لنت ترمز" onKeyDown={(e) => e.key === "Enter" && save()} />
        </Field>
        <Field label="دسته مادر">
          <select className={inputCls} value={parent} onChange={(e) => setParent(e.target.value)}>
            <option>—</option>
            {data.categories.filter((c) => c.parent === "—").map((c) => <option key={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label={`رنگ دسته (Hue: ${formatNum(hue)})`} hint="برای تصویر و آیکون دسته در سایت">
          <input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full accent-emerald-600" />
        </Field>
        <button className={btnPrimary} onClick={save}><Plus className="h-4 w-4" /> افزودن</button>
      </Card>

      {sorted.length === 0 ? <EmptyState text="هنوز دسته‌بندی‌ای ثبت نشده است." /> : (
        <TableWrap minWidth="720px">
          <thead><tr><th className={thCls}>تصویر/رنگ</th><th className={thCls}>دسته‌بندی</th><th className={thCls}>مادر</th><th className={thCls}>تعداد محصول</th><th className={thCls}>ترتیب نمایش</th><th className={thCls}>وضعیت</th><th className={thCls}>عملیات</th></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {sorted.map((c) => (
              <tr key={c.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <td className={tdCls}><span className="inline-block h-9 w-9 rounded-xl" style={{ background: `hsl(${c.hue} 60% 45%)` }} /></td>
                <td className={tdCls}><span className="font-semibold">{c.name}</span></td>
                <td className={tdCls}>{c.parent}</td>
                <td className={tdCls}>{formatNum(data.products.filter((p) => p.category === c.name).length)}</td>
                <td className={tdCls}>
                  <span className="flex items-center gap-1">
                    <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(c.id, -1)} aria-label="انتقال به بالا"><ArrowUp className="h-4 w-4" /></button>
                    <span className="min-w-8 text-center">{formatNum(c.order)}</span>
                    <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(c.id, 1)} aria-label="انتقال به پایین"><ArrowDown className="h-4 w-4" /></button>
                  </span>
                </td>
                <td className={tdCls}>
                  <button onClick={() => update("categories", c.id, { active: !c.active })}><Badge>{c.active ? "فعال" : "غیرفعال"}</Badge></button>
                </td>
                <td className={tdCls}>
                  <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(c.id)} aria-label={`حذف ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} title="حذف دسته‌بندی" description="دسته‌بندی حذف شود؟ محصولات داخل آن حذف نمی‌شوند اما بدون دسته می‌مانند." confirmLabel="حذف دسته‌بندی"
        onConfirm={() => { if (deleteId) { remove("categories", deleteId); log("حذف دسته‌بندی", "محصولات"); } }} />
      <span className="hidden"><button className={btnGhost} /></span>
    </section>
  );
}
