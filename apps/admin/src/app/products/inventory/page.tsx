"use client";

import { useState } from "react";
import { AlertTriangle, ArrowDownUp, PackageCheck, Upload } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman, productWholesaleStock, unitWholesaleStock } from "@/lib/data";
import { NumberInput } from "@/components/number-input";
import { Badge, btnGhost, btnPrimary, Card, EmptyState, Field, Modal, PageHeader, StatCard, TableWrap, Tabs, tdCls, thCls, inputCls } from "@/components/ui";

const TABS = [
  { href: "/products", label: "محصولات" },
  { href: "/products/categories", label: "دسته‌بندی‌ها" },
  { href: "/products/fitment", label: "فیت‌منت خودروها" },
  { href: "/products/packs", label: "پک‌ها" },
  { href: "/products/inventory", label: "انبار و ایمپورت" },
];

const IMPORT_SAMPLE = [
  { name: "وایر شمع پژو ۴۰۵ تقویت‌شده", brand: "مهرکام", sku: "DK-IGN-405W", price: 6900000, stock: 40, unit: "عدد", packName: "", perUnit: 1, status: "آماده ثبت" },
  { name: "فیلتر بنزین پراید", brand: "سرکان", sku: "DK-FLT-PRF", price: 11400000, stock: 15, unit: "کارتن ۱۲ عددی", packName: "کارتن", perUnit: 12, status: "آماده ثبت (فروش کارتنی)" },
  { name: "لنت ترمز جلو پژو ۲۰۶ تیپ ۵", brand: "تکستار", sku: "DK-BRK-206", price: 18900000, stock: 10, unit: "عدد", packName: "", perUnit: 1, status: "تکراری — به‌روزرسانی موجودی" },
];

export default function InventoryPage() {
  const { data, add, update, log } = useAdminData();
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [productId, setProductId] = useState(data.products[0]?.id ?? "");
  const [unitKey, setUnitKey] = useState("base|retail");
  const [delta, setDelta] = useState(10);
  const [reason, setReason] = useState("رسید خرید از تأمین‌کننده");
  const [imported, setImported] = useState(false);

  const low = data.products.filter((p) => p.status === "فعال" && (p.stock <= p.lowThreshold || productWholesaleStock(p) <= p.lowThreshold));
  const lowPacks = data.products.flatMap((p) => (p.saleUnits ?? []).filter((u) => u.stock <= 2 || unitWholesaleStock(u) <= 2).map((unit) => ({ product: p, unit })));
  const stockValuePurchase = data.products.reduce((s, p) => s + p.stock * p.purchasePrice + productWholesaleStock(p) * p.purchasePrice + (p.saleUnits ?? []).reduce((ss, u) => ss + u.stock * u.perUnit * p.purchasePrice + unitWholesaleStock(u) * u.perUnit * p.purchasePrice, 0), 0);
  const totalUnits = data.products.reduce((s, p) => s + p.stock + productWholesaleStock(p), 0);
  const packUnitCount = data.products.reduce((s, p) => s + (p.saleUnits?.length ?? 0), 0);
  const selectedProduct = data.products.find((p) => p.id === productId) ?? null;
  const [poolKey, poolName] = unitKey.split("|");
  const isWholesalePool = poolName === "wholesale";
  const selectedUnit = poolKey === "base" ? null : selectedProduct?.saleUnits?.find((u) => u.id === poolKey) ?? null;

  const applyAdjust = () => {
    const product = data.products.find((p) => p.id === productId);
    if (!product) return;
    const d = Number(delta) || 0;
    const poolLabel = isWholesalePool ? "عمده" : "خرده";
    if (selectedUnit) {
      const cur = isWholesalePool ? unitWholesaleStock(selectedUnit) : selectedUnit.stock;
      const newUnitStock = Math.max(0, cur + d);
      const actual = newUnitStock - cur;
      update("products", product.id, {
        saleUnits: (product.saleUnits ?? []).map((u) => (u.id === selectedUnit.id ? { ...u, ...(isWholesalePool ? { wholesaleStock: newUnitStock } : { stock: newUnitStock }) } : u)),
      });
      add("movements", {
        id: nextId("m"), title: reason, productName: `${product.name} (${selectedUnit.name} ${formatNum(selectedUnit.perUnit)} عددی — ${poolLabel})`, delta: actual, unit: `${selectedUnit.name} ${formatNum(selectedUnit.perUnit)} عددی ${poolLabel}`,
        warehouse: "انبار مرکزی", date: "هم‌اکنون", ref: `ADJ-${Math.floor(100 + Math.random() * 900)}`,
      } as unknown as Record<string, unknown>);
      log(`${reason} برای «${product.name}» — واحد ${selectedUnit.name} (${poolLabel}) (${actual > 0 ? "+" : ""}${formatNum(actual)})`, "موجودی");
    } else {
      const cur = isWholesalePool ? productWholesaleStock(product) : product.stock;
      const newStock = Math.max(0, cur + d);
      const actual = newStock - cur;
      update("products", product.id, isWholesalePool ? { wholesaleStock: newStock } : { stock: newStock });
      add("movements", {
        id: nextId("m"), title: reason, productName: `${product.name} (${poolLabel})`, delta: actual, unit: `عدد ${poolLabel}`,
        warehouse: "انبار مرکزی", date: "هم‌اکنون", ref: `ADJ-${Math.floor(100 + Math.random() * 900)}`,
      } as unknown as Record<string, unknown>);
      log(`${reason} برای «${product.name}» — موجودی ${poolLabel} (${actual > 0 ? "+" : ""}${formatNum(actual)} عدد)`, "موجودی");
    }
    setAdjustOpen(false);
  };
  const applyImport = () => {
    for (const row of IMPORT_SAMPLE) {
      const existing = data.products.find((p) => p.sku === row.sku);
      const isPack = row.unit !== "عدد";
      if (existing) {
        if (isPack) {
          const units = existing.saleUnits ?? [];
          const idx = units.findIndex((u) => u.name === row.packName && u.perUnit === row.perUnit);
          const nextUnits = idx >= 0
            ? units.map((u, i) => (i === idx ? { ...u, stock: u.stock + row.stock } : u))
            : [...units, { id: nextId("su"), name: row.packName, perUnit: row.perUnit, stock: row.stock, wholesaleStock: row.stock, retailPrice: row.price, wholesalePrice: Math.round(row.price * 0.88) }];
          update("products", existing.id, { saleUnits: nextUnits });
        } else {
          update("products", existing.id, { stock: existing.stock + row.stock });
        }
        add("movements", { id: nextId("m"), title: "به‌روزرسانی موجودی از ایمپورت کاتالوگ", productName: existing.name, delta: row.stock, unit: row.unit, warehouse: "انبار مرکزی", date: "هم‌اکنون", ref: "IMP-2406" } as unknown as Record<string, unknown>);
      } else {
        add("products", {
          id: nextId("p"), name: row.name, brand: row.brand, category: "موتور", sku: row.sku,
          partNumber: "", oem: [], barcode: "", retailPrice: isPack ? 0 : row.price, wholesalePrice: isPack ? 0 : Math.round(row.price * 0.88),
          purchasePrice: Math.round(row.price * 0.7), stock: isPack ? 0 : row.stock, wholesaleStock: isPack ? 0 : row.stock, lowThreshold: 10, status: "فعال",
          condition: "نو", warranty: "گارانتی اصالت و سلامت فیزیکی", compatibleVehicleIds: [], hue: 190,
          ...(isPack ? { saleUnits: [{ id: nextId("su"), name: row.packName, perUnit: row.perUnit, stock: row.stock, wholesaleStock: row.stock, retailPrice: row.price, wholesalePrice: Math.round(row.price * 0.88) }] } : {}),
        } as unknown as Record<string, unknown>);
        add("movements", { id: nextId("m"), title: "ثبت اولیه از ایمپورت کاتالوگ", productName: row.name, delta: row.stock, unit: row.unit, warehouse: "انبار مرکزی", date: "هم‌اکنون", ref: "IMP-2406" } as unknown as Record<string, unknown>);
      }
    }
    log("ثبت ایمپورت کاتالوگ نمونه (IMP-2406)", "موجودی");
    setImported(true);
  };
  return (
    <section className="space-y-4">
      <Tabs tabs={TABS} />
      <PageHeader
        title="انبار، موجودی و ایمپورت کاتالوگ"
        description="رسید و حواله، هشدار کمبود، تعدیل موجودی با سند و گردش انبار. ویزارد ایمپورت واقعی فایل در فاز اتصال API فعال می‌شود؛ موجودی خرده و عمده هر واحد فروش (عدد، بسته، کارتن و…) جدا از یکدیگر ثبت و تعدیل می‌شود و واحد آن در گردش انبار مشخص است. اینجا جریان ویزارد شبیه‌سازی شده است."
        action={<button className={btnPrimary} onClick={() => setAdjustOpen(true)}><ArrowDownUp className="h-4 w-4" /> ثبت رسید/حواله و تعدیل</button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="کل موجودی (عدد)" value={formatNum(totalUnits)} sub={`${formatNum(packUnitCount)} واحد فروش بسته‌ای با موجودی جدا`} />
        <StatCard label="ارزش موجودی به قیمت خرید" value={formatToman(stockValuePurchase)} />
        <StatCard label="اقلام کم‌موجود یا ناموجود" value={formatNum(low.length + lowPacks.length)} icon={AlertTriangle} sub="شامل واحدهای بسته‌ای هم می‌شود" />
        <StatCard label="گردش‌های ثبت‌شده انبار" value={formatNum(data.movements.length)} icon={PackageCheck} />
      </div>

      {low.length + lowPacks.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-900/10">
          <p className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-200"><AlertTriangle className="h-5 w-5" /> هشدار کمبود موجودی</p>
          <ul className="mt-2 space-y-1 text-sm text-amber-800 dark:text-amber-200">
            {low.map((p) => <li key={p.id}>{p.name} — موجودی خرده: {formatNum(p.stock)} عدد، عمده: {formatNum(productWholesaleStock(p))} عدد (آستانه هشدار: {formatNum(p.lowThreshold)})</li>)}
            {lowPacks.map(({ product, unit }) => <li key={`${product.id}-${unit.id}`}>{product.name} — واحد «{unit.name} {formatNum(unit.perUnit)} عددی»: خرده {formatNum(unit.stock)}، عمده {formatNum(unitWholesaleStock(unit))} {unit.name} (موجودی بسته‌ای، جدا از عددی)</li>)}
          </ul>
        </Card>
      )}

      <Card className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">ویزارد ایمپورت کاتالوگ تأمین‌کننده</h3>
          <Badge>{imported ? "ایمپورت انجام شد" : "پیش‌نمایش قبل از ثبت"}</Badge>
        </div>
        <p className="text-sm leading-7 text-neutral-500">
          فایل Excel/CSV تأمین‌کننده پس از نگاشت ستون‌ها و تشخیص تکراری (SKU/OEM) این پیش‌نمایش را می‌سازد. ردیف تکراری، موجودی همان کالا را به‌روزرسانی می‌کند و بقیه به‌عنوان محصول جدید ثبت می‌شوند — همه‌چیز به‌صورت یک دسته قابل Rollback.
        </p>
        <TableWrap minWidth="760px">
          <thead><tr><th className={thCls}>نام کالا</th><th className={thCls}>برند</th><th className={thCls}>SKU</th><th className={thCls}>قیمت خرده هر واحد</th><th className={thCls}>واحد فروش</th><th className={thCls}>موجودی واحد</th><th className={thCls}>وضعیت ردیف</th></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {IMPORT_SAMPLE.map((r) => (
              <tr key={r.sku}>
                <td className={tdCls}>{r.name}</td><td className={tdCls}>{r.brand}</td>
                <td className={tdCls}><span dir="ltr">{r.sku}</span></td>
                <td className={tdCls}>{formatToman(r.price)}</td><td className={tdCls}><Badge>{r.unit}</Badge></td><td className={tdCls}>{formatNum(r.stock)}</td>
                <td className={tdCls}><Badge>{r.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
        <button className={btnPrimary} onClick={applyImport} disabled={imported}>
          <Upload className="h-4 w-4" /> {imported ? "ایمپورت نمونه ثبت شد" : "ثبت ایمپورت نمونه"}
        </button>
      </Card>

      <div>
        <h3 className="mb-2 font-bold">آخرین گردش‌های انبار</h3>
        {data.movements.length === 0 ? <EmptyState text="گردش انباری ثبت نشده است." /> : (
          <TableWrap minWidth="760px">
            <thead><tr><th className={thCls}>عملیات</th><th className={thCls}>کالا</th><th className={thCls}>انبار</th><th className={thCls}>تغییر موجودی</th><th className={thCls}>سند</th><th className={thCls}>زمان</th></tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {data.movements.map((m) => (
                <tr key={m.id}>
                  <td className={tdCls}>{m.title}</td><td className={tdCls}>{m.productName}</td><td className={tdCls}>{m.warehouse}</td>
                  <td className={tdCls}><span className={m.delta >= 0 ? "font-bold text-emerald-600" : "font-bold text-red-600"}>{m.delta >= 0 ? "+" : ""}{formatNum(m.delta)}</span> <span className="text-xs text-neutral-400">{m.unit ?? "عدد"}</span></td>
                  <td className={tdCls}><span dir="ltr">{m.ref}</span></td><td className={tdCls}>{m.date}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>

      <Modal open={adjustOpen} onClose={() => setAdjustOpen(false)} title="ثبت رسید، حواله یا تعدیل موجودی"
        footer={<><button className={btnPrimary} onClick={applyAdjust}>ثبت در انبار</button><button className={btnGhost} onClick={() => setAdjustOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="کالا">
            <select className={inputCls} value={productId} onChange={(e) => { setProductId(e.target.value); setUnitKey("base|retail"); }}>
              {data.products.map((p) => <option key={p.id} value={p.id}>{p.name} — خرده: {formatNum(p.stock)} | عمده: {formatNum(productWholesaleStock(p))}</option>)}
            </select>
          </Field>
          <Field label="واحد و کانال موجودی" hint="موجودی خرده و عمده هر واحد فروش جدا ثبت می‌شود؛ رسید هر کانال را در ردیف خودش ثبت کنید">
            <select className={inputCls} value={unitKey} onChange={(e) => setUnitKey(e.target.value)}>
              <option value="base|retail">عدد (پایه) — خرده: {formatNum(selectedProduct?.stock ?? 0)} عدد</option>
              <option value="base|wholesale">عدد (پایه) — عمده: {formatNum(selectedProduct ? productWholesaleStock(selectedProduct) : 0)} عدد</option>
              {(selectedProduct?.saleUnits ?? []).flatMap((u) => [
                <option key={`${u.id}-r`} value={`${u.id}|retail`}>{u.name} {formatNum(u.perUnit)} عددی — خرده: {formatNum(u.stock)} {u.name}</option>,
                <option key={`${u.id}-w`} value={`${u.id}|wholesale`}>{u.name} {formatNum(u.perUnit)} عددی — عمده: {formatNum(unitWholesaleStock(u))} {u.name}</option>,
              ])}
            </select>
          </Field>
          <Field label="دلیل عملیات">
            <select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}>
              <option>رسید خرید از تأمین‌کننده</option>
              <option>حواله خروج (فروش دستی/نمایندگی)</option>
              <option>تعدیل موجودی با سند مدیر انبار</option>
              <option>برگشت از سالن / تعمیر</option>
            </select>
          </Field>
          <Field label={selectedUnit ? `تغییر موجودی ${selectedUnit.name} — ${isWholesalePool ? "عمده" : "خرده"}` : `تغییر موجودی عددی — ${isWholesalePool ? "عمده" : "خرده"}`} hint="عدد منفی برای حواله و خروج وارد کنید">
            <NumberInput min={-99999} value={delta} onChange={(raw) => setDelta(Number(raw))} />
          </Field>
        </div>
      </Modal>
    </section>
  );
}
