"use client";
import { fuzzyMatch } from "@/lib/search";

import { useMemo, useState } from "react";
import { Car, Pencil, Plus, Trash2, X } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman, productImages, productVideos, productWholesaleStock, unitWholesaleStock, type Product, type SaleUnit } from "@/lib/data";
import {
  Badge, btnDanger, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field,
  Modal, PageHeader, TableWrap, Tabs, tdCls, thCls, inputCls,
} from "@/components/ui";
import { NumberInput } from "@/components/number-input";
import { ProductMediaEditor, ProductVideo } from "@/components/product-media";

const TABS = [
  { href: "/products", label: "محصولات" },
  { href: "/products/categories", label: "دسته‌بندی‌ها" },
  { href: "/products/fitment", label: "فیت‌منت خودروها" },
  { href: "/products/packs", label: "پک‌ها" },
  { href: "/products/inventory", label: "انبار و ایمپورت" },
];

type ProductForm = Omit<Product, "id">;

const emptyForm = (): ProductForm => ({
  name: "", brand: "", category: "سیستم ترمز", sku: "", partNumber: "", oem: [], barcode: "",
  retailPrice: 0, wholesalePrice: 0, purchasePrice: 0, stock: 0, lowThreshold: 5, saleUnits: [],
  status: "فعال", condition: "نو", warranty: "گارانتی اصالت و سلامت فیزیکی",
  compatibleVehicleIds: [], hue: 205, image: "", video: "", images: [], videos: [], wholesaleStock: 0,
});

export default function ProductsPage() {
  const { data, add, update, remove, log } = useAdminData();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("همه");
  const [stockFilter, setStockFilter] = useState("همه");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [oemText, setOemText] = useState("");
  const [detail, setDetail] = useState<Product | null>(null);
  const [detailImgIdx, setDetailImgIdx] = useState(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(data.products.map((p) => p.category))], [data.products]);
  const filtered = data.products.filter((p) => {
    const q = query.trim();
    const matchQ = !q || fuzzyMatch(q, `${p.name} ${p.brand} ${p.sku} ${p.partNumber} ${p.oem.join(" ")}`);
    const matchCat = cat === "همه" || p.category === cat;
    const matchStock =
      stockFilter === "همه" ||
      (stockFilter === "کم‌موجود" && ((p.stock > 0 && p.stock <= p.lowThreshold) || (productWholesaleStock(p) > 0 && productWholesaleStock(p) <= p.lowThreshold))) ||
      (stockFilter === "ناموجود" && p.stock === 0 && productWholesaleStock(p) === 0) ||
      (stockFilter === "فعال" && p.status === "فعال");
    return matchQ && matchCat && matchStock;
  });

  const openAdd = () => { setEditingId(null); setForm(emptyForm()); setOemText(""); setFormOpen(true); };
  const openEdit = (p: Product) => {
    setEditingId(p.id);
    // قیمت‌ها در فرم به تومان نمایش و وارد می‌شوند؛ ذخیره‌سازی داخلی ریال است
    setForm({
      ...p,
      retailPrice: Math.round(p.retailPrice / 10),
      wholesalePrice: Math.round(p.wholesalePrice / 10),
      purchasePrice: Math.round(p.purchasePrice / 10),
      wholesaleStock: p.wholesaleStock ?? p.stock,
      saleUnits: (p.saleUnits ?? []).map((u) => ({ ...u, wholesaleStock: u.wholesaleStock ?? u.stock, retailPrice: Math.round(u.retailPrice / 10), wholesalePrice: Math.round(u.wholesalePrice / 10) })),
      images: productImages(p),
      videos: productVideos(p),
    });
    setOemText(p.oem.join("، "));
    setFormOpen(true);
  };

  const formUnits = form.saleUnits ?? [];
  const setUnit = (id: string, patch: Partial<SaleUnit>) =>
    setForm({ ...form, saleUnits: formUnits.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
  const addUnit = () =>
    setForm({ ...form, saleUnits: [...formUnits, { id: nextId("su"), name: "بسته", perUnit: 1, stock: 0, wholesaleStock: 0, retailPrice: 0, wholesalePrice: 0 }] });
  const removeUnit = (id: string) => setForm({ ...form, saleUnits: formUnits.filter((u) => u.id !== id) });

  const save = () => {
    const galleryImages = [...new Set((form.images ?? []).map((x) => x.trim()).filter(Boolean))];
    const galleryVideos = [...new Set((form.videos ?? []).map((x) => x.trim()).filter(Boolean))];
    const payload: ProductForm = {
      ...form,
      images: galleryImages,
      videos: galleryVideos,
      image: galleryImages[0] ?? "",
      video: galleryVideos[0] ?? "",
      oem: oemText.split(/[,،]/).map((s) => s.trim()).filter(Boolean),
      retailPrice: (Number(form.retailPrice) || 0) * 10,
      wholesalePrice: (Number(form.wholesalePrice) || 0) * 10,
      purchasePrice: (Number(form.purchasePrice) || 0) * 10,
      stock: Number(form.stock) || 0,
      wholesaleStock: Number(form.wholesaleStock) || 0,
      lowThreshold: Number(form.lowThreshold) || 0,
      saleUnits: (form.saleUnits ?? [])
        .map((u) => ({
          ...u,
          name: u.name.trim(),
          perUnit: Number(u.perUnit) || 0,
          stock: Number(u.stock) || 0,
          wholesaleStock: Number(u.wholesaleStock) || 0,
          retailPrice: (Number(u.retailPrice) || 0) * 10,
          wholesalePrice: (Number(u.wholesalePrice) || 0) * 10,
        }))
        .filter((u) => u.name && u.perUnit > 0),
    };
    if (!payload.name.trim()) return;
    if (editingId) {
      update("products", editingId, payload as unknown as Record<string, unknown>);
      log(`ویرایش محصول «${payload.name}»`, "محصولات");
    } else {
      add("products", { id: nextId("p"), ...payload } as unknown as Record<string, unknown>);
      log(`افزودن محصول «${payload.name}»`, "محصولات");
    }
    setFormOpen(false);
  };

  const detailProduct = detail ? data.products.find((p) => p.id === detail.id) ?? null : null;

  return (
    <section className="space-y-4">
      <Tabs tabs={TABS} />
      <PageHeader
        title="محصولات و موجودی"
        description="مدیریت کاتالوگ قطعات، قیمت خرده و عمده، موجودی و سازگاری با خودرو. برای مشاهده جزئیات روی نام محصول کلیک کنید."
        action={<button className={btnPrimary} onClick={openAdd}><Plus className="h-4 w-4" /> افزودن محصول</button>}
      />

      <Card className="grid items-end gap-3 p-4 md:grid-cols-4">
        <Field label="جست‌وجو (نام، برند، SKU، شماره فنی یا OEM)">
          <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="مثلاً: ۲۰۶ یا 4253.34" />
        </Field>
        <Field label="دسته‌بندی">
          <select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}>
            <option>همه</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="فیلتر موجودی/وضعیت">
          <select className={inputCls} value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
            <option>همه</option><option>کم‌موجود</option><option>ناموجود</option><option>فعال</option>
          </select>
        </Field>
        <div className="flex items-end">
          <p className="text-sm text-neutral-500">{formatNum(filtered.length)} محصول از {formatNum(data.products.length)} محصول</p>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState text="محصولی با این فیلترها پیدا نشد. جست‌وجو یا فیلتر دسته‌بندی را تغییر دهید." />
      ) : (
        <TableWrap minWidth="920px">
          <thead>
            <tr>
              <th className={thCls}>محصول</th><th className={thCls}>قیمت خرده</th><th className={thCls}>قیمت عمده</th>
              <th className={thCls}>قیمت خرید</th><th className={thCls}>موجودی</th><th className={thCls}>وضعیت</th><th className={thCls}>سازگاری</th><th className={thCls}>عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <td className={tdCls}>
                  <button onClick={() => { setDetail(p); setDetailImgIdx(0); }} className="flex min-w-56 items-center gap-3 text-start">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-white" style={{ background: `hsl(${p.hue} 55% 42%)` }}>
                      {(p.images?.[0] ?? p.image) ? <img src={p.images?.[0] ?? p.image} alt="" className="h-full w-full object-cover" /> : <Car className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-xs text-neutral-400">{p.brand} — {p.sku} — {p.category}</span>
                    </span>
                  </button>
                </td>
                <td className={tdCls}>{formatToman(p.retailPrice)}</td>
                <td className={tdCls}>{formatToman(p.wholesalePrice)}</td>
                <td className={tdCls}>{formatToman(p.purchasePrice)}</td>
                <td className={tdCls}>
                  <span className="flex items-center gap-2">
                    {formatNum(p.stock)} خرده
                    {p.stock === 0 && productWholesaleStock(p) === 0 ? <Badge>ناموجود</Badge> : p.stock <= p.lowThreshold || productWholesaleStock(p) <= p.lowThreshold ? <Badge>کم‌موجودی</Badge> : null}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-neutral-400">عمده: {formatNum(productWholesaleStock(p))} عدد</span>
                  {p.saleUnits && p.saleUnits.length > 0 ? (
                    <span className="mt-1 block text-[11px] leading-5 text-neutral-400">
                      فروش بسته‌ای: {p.saleUnits.map((u) => `${u.name} ×${formatNum(u.perUnit)} — خرده ${formatNum(u.stock)}، عمده ${formatNum(unitWholesaleStock(u))} ${u.name}`).join("، ")}
                    </span>
                  ) : null}
                </td>
                <td className={tdCls}>
                  <button
                    onClick={() => { update("products", p.id, { status: p.status === "فعال" ? "غیرفعال" : "فعال" }); log(`تغییر وضعیت محصول «${p.name}»`, "محصولات"); }}
                    aria-label={`تغییر وضعیت ${p.name}`}
                  >
                    <Badge>{p.status}</Badge>
                  </button>
                </td>
                <td className={tdCls}>{formatNum(p.compatibleVehicleIds.length)} خودرو</td>
                <td className={tdCls}>
                  <span className="flex gap-1">
                    <button className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => openEdit(p)} aria-label="ویرایش محصول"><Pencil className="h-4 w-4" /></button>
                    <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(p.id)} aria-label="حذف محصول"><Trash2 className="h-4 w-4" /></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      {/* جزئیات محصول */}
      <Modal open={!!detailProduct} onClose={() => setDetail(null)} title={detailProduct?.name ?? ""} wide>
        {detailProduct && (
          <div className="space-y-4">
            {productImages(detailProduct).length === 0 && (
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex aspect-square items-center justify-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, hsl(${detailProduct.hue} 60% ${55 - i * 7}%), hsl(${(detailProduct.hue + 40) % 360} 55% 35%))` }}>
                    <Car className="h-7 w-7 opacity-80" />
                  </div>
                ))}
              </div>
            )}
            {(productImages(detailProduct).length > 0 || productVideos(detailProduct).length > 0) && (
              <div className="space-y-3">
                {productImages(detailProduct).length > 0 && (
                  <>
                    <img src={productImages(detailProduct)[Math.min(detailImgIdx, productImages(detailProduct).length - 1)]} alt={detailProduct.name} className="aspect-[16/9] w-full rounded-2xl object-cover" />
                    {productImages(detailProduct).length > 1 && (
                      <div className="flex flex-wrap gap-2">
                        {productImages(detailProduct).map((src, i) => (
                          <button key={i} type="button" onClick={() => setDetailImgIdx(i)} aria-label={`تصویر ${i + 1}`} className={`overflow-hidden rounded-xl transition ${i === Math.min(detailImgIdx, productImages(detailProduct).length - 1) ? "ring-2 ring-emerald-500" : "opacity-70 hover:opacity-100"}`}>
                            <img src={src} alt="" className="h-14 w-20 object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {productVideos(detailProduct).map((v, i) => (
                  <ProductVideo key={i} url={v} className="rounded-2xl" />
                ))}
              </div>
            )}
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <p><span className="text-neutral-400">برند: </span>{detailProduct.brand}</p>
              <p><span className="text-neutral-400">دسته: </span>{detailProduct.category}</p>
              <p><span className="text-neutral-400">کد کالا (SKU): </span><span dir="ltr">{detailProduct.sku}</span></p>
              <p><span className="text-neutral-400">شماره فنی: </span><span dir="ltr">{detailProduct.partNumber}</span></p>
              <p><span className="text-neutral-400">بارکد: </span><span dir="ltr">{detailProduct.barcode}</span></p>
              <p><span className="text-neutral-400">وضعیت کالا: </span>{detailProduct.condition} — {detailProduct.warranty}</p>
            </div>
            {detailProduct.oem.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-bold">شماره‌های OEM و جایگزین</p>
                <div className="flex flex-wrap gap-2">
                  {detailProduct.oem.map((o) => (
                    <span key={o} className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold dark:bg-neutral-800" dir="ltr">{o}</span>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-bold">خودروهای سازگار (فیت‌منت)</p>
              {detailProduct.compatibleVehicleIds.length === 0 ? (
                <p className="text-sm text-neutral-400">برای این محصول هنوز خودروی سازگار ثبت نشده است.</p>
              ) : (
                <ul className="space-y-1.5">
                  {detailProduct.compatibleVehicleIds.map((vid) => {
                    const v = data.vehicles.find((x) => x.id === vid);
                    return <li key={vid} className="rounded-xl bg-neutral-50 px-3 py-2 text-sm dark:bg-neutral-800">{v ? `${v.brand} ${v.model} ${v.trim} — ${v.engine} (${v.year})` : vid}</li>;
                  })}
                </ul>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">قیمت خرده</p><p className="mt-1 text-sm font-bold">{formatToman(detailProduct.retailPrice)}</p></div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">قیمت عمده</p><p className="mt-1 text-sm font-bold">{formatToman(detailProduct.wholesalePrice)}</p></div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">موجودی خرده</p><p className="mt-1 text-sm font-bold">{formatNum(detailProduct.stock)} عدد</p></div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">موجودی عمده</p><p className="mt-1 text-sm font-bold">{formatNum(productWholesaleStock(detailProduct))} عدد</p></div>
            </div>
            {detailProduct.saleUnits && detailProduct.saleUnits.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-bold">واحدهای فروش بسته‌ای — موجودی و قیمت جدا از فروش عددی</p>
                <TableWrap minWidth="560px">
                  <thead><tr><th className={thCls}>واحد فروش</th><th className={thCls}>تعداد در واحد</th><th className={thCls}>موجودی خرده واحد</th><th className={thCls}>موجودی عمده واحد</th><th className={thCls}>قیمت خرده واحد</th><th className={thCls}>قیمت عمده واحد</th></tr></thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {detailProduct.saleUnits.map((u) => (
                      <tr key={u.id}>
                        <td className={tdCls}><span className="font-semibold">{u.name}</span></td>
                        <td className={tdCls}>{formatNum(u.perUnit)}</td>
                        <td className={tdCls}>{formatNum(u.stock)} {u.name}{u.stock === 0 ? " — ناموجود" : ""}</td>
                        <td className={tdCls}>{formatNum(unitWholesaleStock(u))} {u.name}{unitWholesaleStock(u) === 0 ? " — ناموجود" : ""}</td>
                        <td className={tdCls}>{formatToman(u.retailPrice)}</td>
                        <td className={tdCls}>{formatToman(u.wholesalePrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button className={btnPrimary} onClick={() => { setDetail(null); openEdit(detailProduct); }}>ویرایش محصول</button>
              <button className={btnGhost} onClick={() => setDetail(null)}>بستن</button>
            </div>
          </div>
        )}
      </Modal>

      {/* فرم افزودن/ویرایش */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingId ? "ویرایش محصول" : "افزودن محصول جدید"} wide
        footer={<><button className={btnPrimary} onClick={save}>ذخیره محصول</button><button className={btnGhost} onClick={() => setFormOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نام محصول *"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثلاً: لنت ترمز جلو پژو ۲۰۶" /></Field>
          <Field label="برند تولیدکننده"><input className={inputCls} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></Field>
          <Field label="دسته‌بندی">
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {[...new Set([...data.categories.map((c) => c.name), ...categories])].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="وضعیت کالا">
            <select className={inputCls} value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value as Product["condition"] })}>
              <option>نو</option><option>استوک</option>
            </select>
          </Field>
          <Field label="کد کالا (SKU)"><input className={inputCls} dir="ltr" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></Field>
          <Field label="شماره فنی قطعه"><input className={inputCls} dir="ltr" value={form.partNumber} onChange={(e) => setForm({ ...form, partNumber: e.target.value })} /></Field>
          <Field label="شماره‌های OEM / جایگزین" hint="با ویرگول جدا کنید">
            <input className={inputCls} dir="ltr" value={oemText} onChange={(e) => setOemText(e.target.value)} placeholder="425334, 4253.33" />
          </Field>
          <Field label="بارکد / GTIN"><input className={inputCls} dir="ltr" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} /></Field>
          <ProductMediaEditor images={form.images ?? []} videos={form.videos ?? []} onImages={(v) => setForm({ ...form, images: v })} onVideos={(v) => setForm({ ...form, videos: v })} />
          <Field label="قیمت خرده (تومان)"><NumberInput step={1000} placeholder="۰" value={form.retailPrice || ""} onChange={(raw) => setForm({ ...form, retailPrice: Number(raw) })} /></Field>
          <Field label="قیمت عمده (تومان)"><NumberInput step={1000} placeholder="۰" value={form.wholesalePrice || ""} onChange={(raw) => setForm({ ...form, wholesalePrice: Number(raw) })} /></Field>
          <Field label="قیمت خرید از تأمین‌کننده (تومان)"><NumberInput step={1000} placeholder="۰" value={form.purchasePrice || ""} onChange={(raw) => setForm({ ...form, purchasePrice: Number(raw) })} /></Field>
          <Field label="موجودی خرده (عدد)" hint="موجودی فروش تکی به مصرف‌کننده"><NumberInput value={form.stock} onChange={(raw) => setForm({ ...form, stock: Number(raw) })} /></Field>
          <Field label="موجودی عمده (عدد)" hint="موجودی فروش به تعمیرگاه و همکار — جدا از خرده"><NumberInput value={form.wholesaleStock ?? 0} onChange={(raw) => setForm({ ...form, wholesaleStock: Number(raw) })} /></Field>
          <Field label="آستانه هشدار کمبود"><NumberInput value={form.lowThreshold} onChange={(raw) => setForm({ ...form, lowThreshold: Number(raw) })} /></Field>
          <Field label="گارانتی"><input className={inputCls} value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} /></Field>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">واحدهای فروش بسته‌ای (اختیاری)</p>
              <button type="button" className={btnGhost} onClick={addUnit}><Plus className="h-4 w-4" /> افزودن واحد فروش</button>
            </div>
            <p className="mt-1 text-xs leading-5 text-neutral-400">برای کالاهایی که به‌صورت بسته یا کارتن فروخته می‌شوند: هر واحد فروش، موجودی و قیمت خرده/عمده جدا از فروش عددی خودش را دارد؛ مثلاً کارتن ۱۲ عددی فیلتر روغن.</p>
            <datalist id="sale-unit-names">
              <option value="بسته" /><option value="کارتن" /><option value="جفت" /><option value="دست" /><option value="باکس" /><option value="مجموعه" />
            </datalist>
            {formUnits.length === 0 ? (
              <p className="mt-2 rounded-xl bg-neutral-50 px-3 py-2.5 text-xs text-neutral-500 dark:bg-neutral-800">هنوز واحد فروش بسته‌ای ثبت نشده است؛ این کالا فقط عددی فروخته می‌شود.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {formUnits.map((u) => (
                  <div key={u.id} className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Field label="نام واحد فروش"><input className={inputCls} list="sale-unit-names" value={u.name} onChange={(e) => setUnit(u.id, { name: e.target.value })} placeholder="بسته / کارتن…" /></Field>
                      <Field label="تعداد در هر واحد"><NumberInput min={1} value={u.perUnit} onChange={(raw) => setUnit(u.id, { perUnit: Number(raw) })} /></Field>
                      <Field label="موجودی خرده هر واحد"><NumberInput value={u.stock} onChange={(raw) => setUnit(u.id, { stock: Number(raw) })} /></Field>
                      <Field label="موجودی عمده هر واحد"><NumberInput value={u.wholesaleStock ?? u.stock} onChange={(raw) => setUnit(u.id, { wholesaleStock: Number(raw) })} /></Field>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Field label="قیمت خرده هر واحد (تومان)"><NumberInput step={1000} placeholder="۰" value={u.retailPrice || ""} onChange={(raw) => setUnit(u.id, { retailPrice: Number(raw) })} /></Field>
                      <Field label="قیمت عمده هر واحد (تومان)"><NumberInput step={1000} placeholder="۰" value={u.wholesalePrice || ""} onChange={(raw) => setUnit(u.id, { wholesalePrice: Number(raw) })} /></Field>
                      <div className="flex items-end">
                        <button type="button" className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-200" onClick={() => removeUnit(u.id)}><Trash2 className="h-4 w-4" /> حذف این واحد</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-medium">خودروهای سازگار (فیت‌منت)</p>
            <div className="grid max-h-44 gap-1.5 overflow-y-auto rounded-xl border border-neutral-200 p-2 sm:grid-cols-2 dark:border-neutral-700">
              {data.vehicles.map((v) => {
                const checked = form.compatibleVehicleIds.includes(v.id);
                return (
                  <label key={v.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800">
                    <input type="checkbox" checked={checked} onChange={() => setForm({ ...form, compatibleVehicleIds: checked ? form.compatibleVehicleIds.filter((x) => x !== v.id) : [...form.compatibleVehicleIds, v.id] })} className="h-4 w-4 accent-emerald-600" />
                    {v.brand} {v.model} {v.trim}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="حذف محصول"
        description="آیا از حذف این محصول مطمئن هستید؟ این عملیات در پنل ثبت می‌شود و محصول از فهرست فروشگاه حذف خواهد شد."
        confirmLabel="حذف محصول"
        onConfirm={() => {
          if (!deleteId) return;
          const target = data.products.find((p) => p.id === deleteId);
          remove("products", deleteId);
          if (target) log(`حذف محصول «${target.name}»`, "محصولات");
        }}
      />
      <span className="hidden"><X className="h-4 w-4" /></span>
      <span className="hidden"><Plus className="h-4 w-4" /><Trash2 className="h-4 w-4" /></span>
    </section>
  );
}
