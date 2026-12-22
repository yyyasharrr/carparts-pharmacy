"use client";

import { useEffect, useState } from "react";
import { Car, Check, ChevronDown, RotateCcw, Wrench } from "lucide-react";
import { apiClient, type ProductPageDto, type VehicleDto } from "../lib/api";
import { formatNum } from "../lib/format";
import { setGarageSlug, useGarageSlug } from "../lib/garage";
import { ProductCard } from "./product-card";

export function Garage({ vehicles }: { vehicles: VehicleDto[] }) {
  const slug = useGarageSlug();
  const [loaded, setLoaded] = useState<{ slug: string; items: ProductPageDto["items"]; total: number } | null>(null);
  const [loadError, setLoadError] = useState<{ slug: string; message: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    apiClient<ProductPageDto>(`/v1/products?vehicle=${encodeURIComponent(slug)}&pageSize=8`)
      .then((r) => {
        if (!alive) return;
        setLoaded({ slug, items: r.items, total: r.total });
      })
      .catch((e) => {
        if (alive) setLoadError({ slug, message: e instanceof Error ? e.message : "خطا در دریافت قطعه‌های سازگار" });
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  const selected = vehicles.find((v) => v.slug === slug);
  const items = loaded && loaded.slug === slug ? loaded.items : [];
  const total = loaded && loaded.slug === slug ? loaded.total : 0;
  const error = loadError && loadError.slug === slug ? loadError.message : "";
  const busy = Boolean(slug) && (!loaded || loaded.slug !== slug) && !error;

  return (
    <section id="garage" className="overflow-hidden rounded-[1.75rem] bg-neutral-950 text-white shadow-xl">
      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[340px_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
            <Wrench className="h-4 w-4 text-amber-400" /> خودروی من
          </p>
          <h2 className="mt-3 text-2xl font-black leading-snug">فقط قطعه‌هایی را ببینید که به خودروی شما می‌خورند</h2>
          <p className="mt-2 text-sm leading-7 text-white/65">
            خودرو را یک‌بار انتخاب کنید؛ در همه صفحه‌ها قطعه‌های سازگار با نشان مشخص نمایش داده می‌شوند و در جست‌وجو اولویت می‌گیرند.
          </p>
          <label className="relative mt-5 block">
            <Car className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-400" />
            <select
              value={slug}
              onChange={(e) => setGarageSlug(e.target.value)}
              className="w-full appearance-none rounded-2xl border border-white/20 bg-white/10 py-3 pl-10 pr-11 font-bold outline-none focus:border-emerald-400 [&>option]:text-neutral-900"
              aria-label="انتخاب خودرو"
            >
              <option value="">خودروی خود را انتخاب کنید</option>
              {vehicles.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.make} {v.model}{v.trim ? ` — ${v.trim}` : ""} ({formatNum(v.productCount)} قطعه)
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-white/60" />
          </label>
          {selected ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1.5 font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                <Check className="h-3.5 w-3.5" /> {selected.make} {selected.model}
                {selected.years ? ` · ${selected.years}` : ""}
              </span>
              <button onClick={() => setGarageSlug("")} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 font-bold hover:bg-white/20">
                <RotateCcw className="h-3.5 w-3.5" /> تغییر خودرو
              </button>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {vehicles.slice(0, 6).map((v) => (
                <button
                  key={v.slug}
                  onClick={() => setGarageSlug(v.slug)}
                  className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/15 transition hover:bg-emerald-600"
                >
                  {v.make} {v.model}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          {!slug ? (
            <div className="flex h-full min-h-44 items-center justify-center rounded-3xl border border-dashed border-white/20 bg-white/5 p-6 text-center">
              <div>
                <Car className="mx-auto h-10 w-10 text-white/40" />
                <p className="mt-3 font-bold">هنوز خودرویی انتخاب نشده است</p>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-white/55">
                  از فهرست روبه‌رو خودرو را انتخاب کنید تا قطعه‌های سازگار اینجا نمایش داده شوند.
                </p>
              </div>
            </div>
          ) : busy ? (
            <p className="py-10 text-center text-sm text-white/60">در حال یافتن قطعه‌های سازگار…</p>
          ) : error ? (
            <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{error}</p>
          ) : items.length ? (
            <>
              <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2 pt-1">
                {items.map((p) => (
                  <div key={p.slug} className="w-56 shrink-0 sm:w-60">
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-white/55">
                {formatNum(total)} قطعه سازگار با {selected?.make} {selected?.model} در کاتالوگ فعال است.
              </p>
            </>
          ) : (
            <p className="rounded-2xl bg-white/5 px-4 py-6 text-center text-sm text-white/65">
              برای این خودرو هنوز قطعه‌ای ثبت نشده است؛ خودروی دیگری را انتخاب کنید یا در همه محصولات جست‌وجو کنید.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
