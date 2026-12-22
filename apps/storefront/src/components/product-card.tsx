"use client";

import { useState } from "react";
import Link from "next/link";
import { Car, Check, Package, ShoppingCart } from "lucide-react";
import { apiClient, type ProductDto } from "../lib/api";
import { formatNum, formatToman } from "../lib/format";
import { notifyCartChanged, useGarageSlug } from "../lib/garage";

export function ProductCard({ product }: { product: ProductDto }) {
  const garageSlug = useGarageSlug();
  const [unitId, setUnitId] = useState(product.units[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const unit = product.units.find((u) => u.id === unitId) ?? product.units[0];
  const fits = Boolean(garageSlug && product.vehicles.some((v) => v.slug === garageSlug));
  const href = `/products/${encodeURIComponent(product.slug)}`;

  const add = async () => {
    if (!unit || busy) return;
    setBusy(true);
    setError("");
    try {
      await apiClient("/v1/cart/items", {
        method: "POST",
        body: JSON.stringify({ items: [{ unitId: unit.id, quantity: 1 }] }),
      });
      notifyCartChanged();
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (e) {
      setError(e instanceof Error ? e.message : "افزودن به سبد ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-neutral-50 dark:bg-neutral-800">
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-neutral-100 text-emerald-700 dark:from-emerald-950 dark:to-neutral-800">
            <Car className="h-14 w-14 opacity-60" strokeWidth={1.4} />
          </span>
        )}
        {fits ? (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white shadow">
            <Check className="h-3 w-3" /> سازگار با خودروی شما
          </span>
        ) : null}
        {product.condition === "USED" ? (
          <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-1 text-[11px] font-bold text-white shadow">
            استوک
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">{product.brand.name}</span>
          <span className="truncate">{product.category.name}</span>
        </div>
        <Link href={href} className="line-clamp-2 min-h-10 font-bold leading-6 hover:text-emerald-700 dark:hover:text-emerald-400">
          {product.name}
        </Link>
        <p className="truncate text-[11px] text-neutral-400">
          {product.vehicles.length
            ? `مناسب: ${product.vehicles.map((v) => v.title).join("، ")}`
            : `کد فنی ${product.partNumber || product.sku}`}
        </p>

        {product.units.length > 1 ? (
          <select
            value={unit?.id ?? ""}
            onChange={(e) => setUnitId(e.target.value)}
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1.5 text-xs outline-none dark:border-neutral-700 dark:bg-neutral-800"
            aria-label="واحد فروش"
          >
            {product.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {formatToman(u.price)}
              </option>
            ))}
          </select>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div>
            {unit?.availability === "out" ? (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-red-600">
                <Package className="h-4 w-4" /> ناموجود
              </span>
            ) : (
              <>
                <span className="block text-base font-extrabold text-neutral-900 dark:text-white">
                  {unit ? formatToman(unit.price) : "—"}
                </span>
                <span className="block text-[11px] text-neutral-400">
                  {unit?.availability === "low" && unit.remaining !== null
                    ? `فقط ${formatNum(unit.remaining)} عدد مانده`
                    : "موجود در انبار"}
                </span>
              </>
            )}
          </div>
          <button
            onClick={add}
            disabled={!unit || unit.availability === "out" || busy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-neutral-300 dark:disabled:bg-neutral-700"
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {added ? "اضافه شد" : "افزودن"}
          </button>
        </div>
        {error ? <p className="text-[11px] leading-5 text-red-600">{error}</p> : null}
      </div>
    </article>
  );
}
