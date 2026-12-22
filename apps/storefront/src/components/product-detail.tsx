"use client";

import { useMemo, useState } from "react";
import { Car, Check, Minus, Package, Plus, ShoppingCart } from "lucide-react";
import { apiClient, type ProductDetailDto } from "../lib/api";
import { formatNum, formatToman } from "../lib/format";
import { notifyCartChanged } from "../lib/garage";

type Media = { kind: "IMAGE" | "VIDEO"; url: string };

export function ProductGallery({ product }: { product: ProductDetailDto }) {
  const media: Media[] = useMemo(
    () => [
      ...product.images.map((url) => ({ kind: "IMAGE" as const, url })),
      ...product.videos.map((url) => ({ kind: "VIDEO" as const, url })),
    ],
    [product.images, product.videos],
  );
  const [index, setIndex] = useState(0);
  const current = media[index];

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900">
        {current?.kind === "VIDEO" ? (
          <video key={current.url} src={current.url} controls playsInline className="h-full w-full object-contain bg-black" />
        ) : current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.url} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-neutral-100 text-emerald-700 dark:from-emerald-950 dark:to-neutral-800">
            <Car className="h-20 w-20 opacity-50" strokeWidth={1.2} />
          </span>
        )}
      </div>
      {media.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {media.map((m, i) => (
            <button
              key={`${m.url}-${i}`}
              onClick={() => setIndex(i)}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${i === index ? "border-emerald-600" : "border-transparent opacity-70 hover:opacity-100"} bg-neutral-100 dark:bg-neutral-800`}
              aria-label={`رسانه ${i + 1}`}
            >
              {m.kind === "VIDEO" ? (
                <span className="flex h-full items-center justify-center text-xs font-bold">ویدیو</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ProductBuyBox({ product }: { product: ProductDetailDto }) {
  const [unitId, setUnitId] = useState(product.units[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const unit = product.units.find((u) => u.id === unitId) ?? product.units[0];
  const out = !unit || unit.availability === "out";

  const add = async () => {
    if (!unit || busy || out) return;
    setBusy(true);
    setError("");
    try {
      await apiClient("/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({ items: [{ unitId: unit.id, quantity }] }),
      });
      notifyCartChanged();
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "افزودن به سبد ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-xs font-bold text-neutral-400">واحد فروش</p>
      <div className="mt-2 space-y-2">
        {product.units.map((u) => (
          <label
            key={u.id}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 ${u.id === unit?.id ? "border-emerald-600 bg-emerald-50/60 dark:bg-emerald-900/20" : "border-neutral-200 dark:border-neutral-700"} ${u.availability === "out" ? "opacity-50" : ""}`}
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              <input
                type="radio"
                name="unit"
                value={u.id}
                checked={u.id === unit?.id}
                onChange={() => setUnitId(u.id)}
                disabled={u.availability === "out"}
                className="accent-emerald-600"
              />
              {u.name}
              {u.perUnit > 1 ? <span className="text-xs font-medium text-neutral-400">({formatNum(u.perUnit)} عددی)</span> : null}
            </span>
            <span className="text-sm font-extrabold">{formatToman(u.price)}</span>
          </label>
        ))}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-neutral-400">مبلغ قابل پرداخت</p>
          <p className="mt-1 text-2xl font-black">{unit ? formatToman(unit.price * quantity) : "—"}</p>
          <p className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${out ? "text-red-600" : unit?.availability === "low" ? "text-amber-600" : "text-emerald-700 dark:text-emerald-400"}`}>
            {out ? (
              <>
                <Package className="h-4 w-4" /> ناموجود
              </>
            ) : unit?.availability === "low" && unit.remaining !== null ? (
              <>فقط {formatNum(unit.remaining)} عدد مانده است</>
            ) : (
              <>
                <Check className="h-4 w-4" /> موجود در انبار
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="flex items-center rounded-xl border border-neutral-200 dark:border-neutral-700">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-2.5 hover:text-emerald-700 disabled:opacity-40"
            disabled={quantity <= 1}
            aria-label="کاهش تعداد"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-10 text-center font-extrabold">{formatNum(quantity)}</span>
          <button
            onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            className="px-3 py-2.5 hover:text-emerald-700 disabled:opacity-40"
            disabled={quantity >= 50 || out}
            aria-label="افزایش تعداد"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={add}
          disabled={busy || out}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-neutral-300 dark:disabled:bg-neutral-700"
        >
          {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
          {added ? "به سبد اضافه شد" : busy ? "در حال افزودن…" : "افزودن به سبد خرید"}
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-neutral-400">
        قیمت و موجودی هنگام افزودن از سرور بررسی می‌شود. هزینه ارسال در ادامه خرید بر اساس وزن/شهر محاسبه می‌شود، نه در این صفحه.
      </p>
      {error ? <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs leading-5 text-red-700 dark:bg-red-900/20 dark:text-red-300">{error}</p> : null}
    </div>
  );
}
