"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Car, ChevronDown, Flame, Heart, Search, ShoppingCart, X } from "lucide-react";
import { apiClient, type CartDto, type HomeDto, type SearchResultDto } from "../lib/api";
import { formatToman } from "../lib/format";
import { CART_EVENT, getGarageSlug, setGarageSlug, useGarageSlug } from "../lib/garage";

const POPULAR = ["لنت ترمز", "باتری", "فیلتر روغن", "شمع موتور", "کیت کلاچ", "تسمه تایم"];

export function Header({
  texts,
  vehicles,
}: {
  texts: HomeDto["texts"];
  vehicles: HomeDto["vehicles"];
}) {
  const garageSlug = useGarageSlug();
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ query: string; data: SearchResultDto } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      apiClient<CartDto>("/v1/cart")
        .then((c) => {
          if (alive) setCartCount(c.itemCount);
        })
        .catch(() => undefined);
    void load();
    const onCart = () => void load();
    window.addEventListener(CART_EVENT, onCart);
    window.addEventListener("focus", onCart);
    return () => {
      alive = false;
      window.removeEventListener(CART_EVENT, onCart);
      window.removeEventListener("focus", onCart);
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let cancelled = false;
    const t = setTimeout(() => {
      const vehicle = getGarageSlug();
      setSearchBusy(true);
      apiClient<SearchResultDto>(`/v1/search?q=${encodeURIComponent(q)}${vehicle ? `&vehicle=${encodeURIComponent(vehicle)}` : ""}`)
        .then((r) => {
          if (!cancelled) setResults({ query: q, data: r });
        })
        .catch(() => {
          if (!cancelled) setResults({ query: q, data: { products: [], total: 0, categories: [], vehicles: [] } });
        })
        .finally(() => {
          if (!cancelled) setSearchBusy(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const selectedVehicle = vehicles.find((v) => v.slug === garageSlug);
  const searchHref = `/products?q=${encodeURIComponent(query.trim())}`;
  const trimmedQuery = query.trim();
  const visibleResults = results && results.query === trimmedQuery ? results.data : null;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 shadow-[0_1px_12px_rgba(0,0,0,0.04)] backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 sm:px-6">
        <nav className="hidden items-center gap-5 text-sm font-medium text-neutral-600 lg:flex dark:text-neutral-300" aria-label="منوی اصلی">
          <Link href="/" className="hover:text-emerald-700 dark:hover:text-emerald-400">صفحه اصلی</Link>
          <Link href="/products" className="hover:text-emerald-700 dark:hover:text-emerald-400">محصولات</Link>
          <Link href="/wholesale" className="hover:text-emerald-700 dark:hover:text-emerald-400">همکاری عمده</Link>
          <Link href="/#faq" className="hover:text-emerald-700 dark:hover:text-emerald-400">پرسش‌های متداول</Link>
          <a href="#contact" className="hover:text-emerald-700 dark:hover:text-emerald-400">تماس با ما</a>
        </nav>
        <Link href="/" className="col-span-3 flex items-center justify-center gap-2.5 sm:col-span-1" aria-label={texts.storeName}>
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Car className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-black tracking-tight text-neutral-900 dark:text-white">{texts.storeName}</span>
            <span className="block text-[10px] font-medium text-neutral-400">قطعات یدکی خودرو</span>
          </span>
        </Link>
        <div className="col-start-3 flex items-center justify-end gap-1 sm:gap-2">
          <span className="hidden rounded-xl p-2 text-neutral-400 md:inline-flex" title="علاقه‌مندی‌ها به‌زودی">
            <Heart className="h-5 w-5" />
          </span>
          <Link
            href="/cart"
            className="relative inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700"
            aria-label="سبد خرید"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="hidden sm:inline">سبد خرید</span>
            {cartCount > 0 ? (
              <span className="absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-black text-white">
                {cartCount.toLocaleString("fa-IR")}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 pb-3 sm:px-6 lg:flex-row lg:items-center">
        <div ref={searchRef} className="relative min-w-0 flex-1">
          <div className="flex overflow-hidden rounded-full border-2 border-emerald-600/80 bg-white focus-within:border-emerald-600 dark:bg-neutral-900">
            <Search className="mr-3 mt-3 h-5 w-5 shrink-0 text-neutral-400" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim().length >= 2) {
                  setSearchOpen(false);
                  router.push(searchHref);
                }
                if (e.key === "Escape") setSearchOpen(false);
              }}
              placeholder="جست‌وجو در قطعه، شماره فنی، OEM یا خودرو…"
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm outline-none placeholder:text-neutral-400"
              aria-label="جست‌وجوی قطعه"
            />
            {query ? (
              <button onClick={() => setQuery("")} className="px-2 text-neutral-400 hover:text-neutral-700" aria-label="پاک کردن جست‌وجو">
                <X className="h-4 w-4" />
              </button>
            ) : null}
            <button
              onClick={() => {
                if (query.trim().length >= 2) {
                  setSearchOpen(false);
                  router.push(searchHref);
                }
              }}
              className="shrink-0 bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 sm:px-5"
            >
              جست‌وجو
            </button>
          </div>

          {searchOpen ? (
            <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
              {trimmedQuery.length < 2 ? (
                <div>
                  <p className="flex items-center gap-1.5 px-1 text-xs font-bold text-neutral-500">
                    <Flame className="h-4 w-4 text-amber-500" /> جست‌وجوهای پرتکرار
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {POPULAR.map((t) => (
                      <button
                        key={t}
                        onClick={() => setQuery(t)}
                        className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium hover:bg-emerald-50 hover:text-emerald-700 dark:bg-neutral-800 dark:hover:bg-emerald-900/40"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchBusy ? (
                <p className="px-2 py-3 text-sm text-neutral-400">در حال جست‌وجو…</p>
              ) : visibleResults && visibleResults.total > 0 ? (
                <div className="space-y-3">
                  <div>
                    {visibleResults.products.slice(0, 5).map((p) => (
                      <Link
                        key={p.slug}
                        href={`/products/${encodeURIComponent(p.slug)}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                      >
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.images[0]} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40">
                            <Car className="h-5 w-5" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{p.name}</span>
                          <span className="block truncate text-[11px] text-neutral-400">
                            {p.brand.name} — {p.sku}
                            {garageSlug && p.vehicles.some((v) => v.slug === garageSlug) ? " — سازگار با خودروی شما" : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {p.units[0] ? formatToman(p.units[0].price) : ""}
                        </span>
                      </Link>
                    ))}
                  </div>
                  {visibleResults.categories.length || visibleResults.vehicles.length ? (
                    <div className="flex flex-wrap gap-1.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                      {visibleResults.categories.map((c) => (
                        <Link key={c.slug} href={`/products?category=${encodeURIComponent(c.slug)}`} onClick={() => setSearchOpen(false)} className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-200">
                          دسته: {c.name}
                        </Link>
                      ))}
                      {visibleResults.vehicles.map((v) => (
                        <button
                          key={v.slug}
                          onClick={() => {
                            setGarageSlug(v.slug);
                            setSearchOpen(false);
                          }}
                          className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:bg-amber-900/40 dark:text-amber-200"
                        >
                          خودروی من: {v.title}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <Link href={searchHref} onClick={() => setSearchOpen(false)} className="flex items-center gap-1 px-2 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400">
                    مشاهده همه نتایج ({visibleResults.total.toLocaleString("fa-IR")}) <ArrowLeft className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <p className="px-2 py-3 text-sm text-neutral-500">قطعه‌ای با این عبارت پیدا نشد؛ شماره فنی یا OEM را هم امتحان کنید.</p>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <label className="relative flex-1 lg:flex-none" aria-label="انتخاب خودرو">
            <Car className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700 dark:text-emerald-400" />
            <select
              value={garageSlug}
              onChange={(e) => setGarageSlug(e.target.value)}
              className="w-full appearance-none rounded-full border border-neutral-200 bg-neutral-50 py-2.5 pl-8 pr-9 text-sm font-medium outline-none focus:border-emerald-500 lg:w-56 dark:border-neutral-700 dark:bg-neutral-800"
            >
              <option value="">خودروی من را انتخاب کنید</option>
              {vehicles.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.make} {v.model}{v.trim ? ` — ${v.trim}` : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          </label>
          {selectedVehicle ? (
            <span className="hidden shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 xl:inline dark:bg-emerald-900/40 dark:text-emerald-300">
              {selectedVehicle.make} {selectedVehicle.model}
            </span>
          ) : null}
        </div>
      </div>

      <nav className="no-scrollbar flex gap-5 overflow-x-auto border-t border-neutral-100 px-4 py-2 text-[13px] font-medium text-neutral-500 lg:hidden dark:border-neutral-800 dark:text-neutral-400" aria-label="منوی موبایل">
        <Link href="/" className="shrink-0 hover:text-emerald-700">صفحه اصلی</Link>
        <Link href="/products" className="shrink-0 hover:text-emerald-700">محصولات</Link>
        <Link href="/wholesale" className="shrink-0 hover:text-emerald-700">همکاری عمده</Link>
        <Link href="/#faq" className="shrink-0 hover:text-emerald-700">پرسش‌های متداول</Link>
        <a href="#contact" className="shrink-0 hover:text-emerald-700">تماس با ما</a>
      </nav>
    </header>
  );
}
