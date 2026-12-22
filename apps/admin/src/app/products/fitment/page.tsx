"use client";

import { useMemo, useState } from "react";
import { Car, Check, Plus } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum } from "@/lib/data";
import { Badge, btnPrimary, btnGhost, Card, Field, Modal, PageHeader, Tabs, inputCls } from "@/components/ui";

const TABS = [
  { href: "/products", label: "محصولات" },
  { href: "/products/categories", label: "دسته‌بندی‌ها" },
  { href: "/products/fitment", label: "فیت‌منت خودروها" },
  { href: "/products/packs", label: "پک‌ها" },
  { href: "/products/inventory", label: "انبار و ایمپورت" },
];

export default function FitmentPage() {
  const { data, add, update, log } = useAdminData();
  const [selectedProductId, setSelectedProductId] = useState(data.products[0]?.id ?? "");
  const [checked, setChecked] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ brand: "", model: "", trim: "", year: "", engine: "", gearbox: "دستی", engineVolume: "", power: "", torque: "", fuelConsumption: "", acceleration: "", topSpeed: "", tankCapacity: "", trunkVolume: "" });

  const product = data.products.find((p) => p.id === selectedProductId);
  const effectiveChecked = useMemo(
    () => (product ? product.compatibleVehicleIds : []),
    [product],
  );
  void checked;

  const toggle = (vehicleId: string) => {
    if (!product) return;
    const next = effectiveChecked.includes(vehicleId)
      ? effectiveChecked.filter((x) => x !== vehicleId)
      : [...effectiveChecked, vehicleId];
    update("products", product.id, { compatibleVehicleIds: next });
    log(`به‌روزرسانی فیت‌منت محصول «${product.name}»`, "فیت‌منت");
  };

  const saveVehicle = () => {
    if (!form.brand.trim() || !form.model.trim()) return;
    add("vehicles", { id: nextId("v"), ...form } as unknown as Record<string, unknown>);
    log(`افزودن خودرو «${form.brand} ${form.model}» به کاتالوگ فیت‌منت`, "فیت‌منت");
    setForm({ brand: "", model: "", trim: "", year: "", engine: "", gearbox: "دستی", engineVolume: "", power: "", torque: "", fuelConsumption: "", acceleration: "", topSpeed: "", tankCapacity: "", trunkVolume: "" });
    setAddOpen(false);
  };

  return (
    <section className="space-y-4">
      <Tabs tabs={TABS} />
      <PageHeader
        title="سازگاری قطعات با خودروها (Fitment)"
        description="خودروهای کاتالوگ و اتصال هر قطعه به خودروهای سازگار. همین داده در سایت، نشان «سازگار با خودروی شما» را می‌سازد."
        action={<button className={btnPrimary} onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> تعریف خودرو جدید</button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.vehicles.map((v) => {
          const count = data.products.filter((p) => p.compatibleVehicleIds.includes(v.id)).length;
          return (
            <Card key={v.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"><Car className="h-6 w-6" /></span>
                <Badge>{formatNum(count)} قطعه سازگار</Badge>
              </div>
              <p className="mt-3 font-extrabold">{v.brand} {v.model} {v.trim}</p>
              <p className="mt-1 text-sm text-neutral-500">{v.year} — {v.engine}</p>
              <p className="text-sm text-neutral-400">گیربکس: {v.gearbox}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 sm:p-5">
        <h3 className="font-bold">اتصال محصول به خودروهای سازگار</h3>
        <div className="mt-3 grid gap-3 lg:grid-cols-[320px_1fr]">
          <Field label="محصول را انتخاب کنید">
            <select className={inputCls} value={selectedProductId} onChange={(e) => setSelectedProductId(e.target.value)}>
              {data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium">خودروهای سازگار با «{product?.name ?? "—"}»</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {data.vehicles.map((v) => {
                const on = effectiveChecked.includes(v.id);
                return (
                  <button
                    key={v.id}
                    onClick={() => toggle(v.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start text-sm transition ${
                      on
                        ? "border-emerald-600 bg-emerald-50 font-semibold dark:bg-emerald-900/20"
                        : "border-neutral-200 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                    }`}
                  >
                    <span>{v.brand} {v.model} {v.trim}</span>
                    {on ? <Check className="h-4 w-4 shrink-0 text-emerald-600" /> : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs leading-5 text-neutral-400">
              با کلیک روی هر خودرو، اتصال فوراً ذخیره می‌شود: {formatNum(effectiveChecked.length)} خودرو سازگار ثبت شده است.
            </p>
          </div>
        </div>
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="تعریف خودرو جدید"
        footer={<><button className={btnPrimary} onClick={saveVehicle}>ذخیره خودرو</button><button className={btnGhost} onClick={() => setAddOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="برند *"><input className={inputCls} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="پژو" /></Field>
          <Field label="مدل *"><input className={inputCls} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="۲۰۶" /></Field>
          <Field label="تیپ"><input className={inputCls} value={form.trim} onChange={(e) => setForm({ ...form, trim: e.target.value })} placeholder="تیپ ۵" /></Field>
          <Field label="سال تولید"><input className={inputCls} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="۱۳۹۵ تا ۱۴۰۲" /></Field>
          <Field label="موتور و مشخصات فنی"><input className={inputCls} value={form.engine} onChange={(e) => setForm({ ...form, engine: e.target.value })} placeholder="TU5 — ۱.۶ لیتری" /></Field>
          <Field label="گیربکس"><input className={inputCls} value={form.gearbox} onChange={(e) => setForm({ ...form, gearbox: e.target.value })} /></Field>
          <Field label="حجم موتور" hint="برای مقایسه خودروها"><input className={inputCls} value={form.engineVolume} onChange={(e) => setForm({ ...form, engineVolume: e.target.value })} placeholder="۱.۶ لیتر" /></Field>
          <Field label="قدرت موتور"><input className={inputCls} value={form.power} onChange={(e) => setForm({ ...form, power: e.target.value })} placeholder="۱۰۵ اسب بخار" /></Field>
          <Field label="گشتاور"><input className={inputCls} value={form.torque} onChange={(e) => setForm({ ...form, torque: e.target.value })} placeholder="۱۴۲ نیوتن‌متر" /></Field>
          <Field label="مصرف سوخت ترکیبی"><input className={inputCls} value={form.fuelConsumption} onChange={(e) => setForm({ ...form, fuelConsumption: e.target.value })} placeholder="۶.۴ لیتر در ۱۰۰ کیلومتر" /></Field>
          <Field label="شتاب ۰ تا ۱۰۰"><input className={inputCls} value={form.acceleration} onChange={(e) => setForm({ ...form, acceleration: e.target.value })} placeholder="۱۱.۴ ثانیه" /></Field>
          <Field label="حداکثر سرعت"><input className={inputCls} value={form.topSpeed} onChange={(e) => setForm({ ...form, topSpeed: e.target.value })} placeholder="۱۹۰ کیلومتر بر ساعت" /></Field>
          <Field label="حجم باک"><input className={inputCls} value={form.tankCapacity} onChange={(e) => setForm({ ...form, tankCapacity: e.target.value })} placeholder="۵۰ لیتر" /></Field>
          <Field label="حجم صندوق عقب"><input className={inputCls} value={form.trunkVolume} onChange={(e) => setForm({ ...form, trunkVolume: e.target.value })} placeholder="۲۴۵ لیتر" /></Field>
        </div>
      </Modal>
    </section>
  );
}
