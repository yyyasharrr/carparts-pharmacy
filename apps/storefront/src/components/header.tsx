"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Car, ChevronDown, Flame, Loader2, Search, ShoppingCart, X } from "lucide-react";
import { apiClient, type CartDto, type HomeDto, type SearchResultDto } from "../lib/api";
import { formatToman } from "../lib/format";
import { CART_EVENT, getGarageSlug, setGarageSlug, useGarageSlug } from "../lib/garage";

const POPULAR = ["لنت ترمز", "باتری", "فیلتر روغن", "شمع موتور", "کیت کلاچ", "تسمه تایم"];

export function Header({
  texts,
  vehicles,
  theme,
}: {
  texts: HomeDto["texts"];
  vehicles: HomeDto["vehicles"];
  theme: HomeDto["theme"];
}) {
  const pathname = usePathname();
  const garageSlug = useGarageSlug();
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ query: string; data: SearchResultDto } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const searchRefDesktop = useRef<HTMLDivElement>(null);
  const searchRefMobile = useRef<HTMLDivElement>(null);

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
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
      const t = e.target as Node;
      const inside =
        (searchRefDesktop.current && searchRefDesktop.current.contains(t)) ||
        (searchRefMobile.current && searchRefMobile.current.contains(t));
      if (!inside) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const searchHref = `/products?q=${encodeURIComponent(query.trim())}`;
  const trimmedQuery = query.trim();
  const visibleResults = results && results.query === trimmedQuery ? results.data : null;
  const primarySoft = /^#[0-9a-f]{6}$/i.test(theme.primary) ? `${theme.primary}1f` : null;

  const navItems: Array<{ href: string; label: string; active: boolean }> = [
    { href: "/", label: "صفحه اصلی", active: pathname === "/" },
    { href: "/products", label: "محصولات", active: pathname?.startsWith("/products") ?? false },
    { href: "/wholesale", label: "همکاری عمده", active: pathname === "/wholesale" },
    { href: "/#faq", label: "پرسش‌های متداول", active: false },
  ];

  const navLinkCls = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition ${
      active
        ? "font-extrabold"
        : "font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
    }`;
  const navLinkStyle = (active: boolean) =>
    active && primarySoft ? { backgroundColor: primarySoft, color: theme.primary } : undefined;

  const dropdown: ReactNode = searchOpen ? (
    <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-3 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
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
      ) : searchBusy && !visibleResults ? (
        <p className="flex items-center gap-2 px-2 py-3 text-sm text-neutral-400">
          <Loader2 className="h-4 w-4 animate-spin" /> در حال جست‌وجو…
        </p>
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
  ) : null;

  const renderSearch = (ref: RefObject<HTMLDivElement | null>) => (
    <div ref={ref} className="relative min-w-0">
      <div className="flex h-11 items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 pe-1 ps-3 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-600/10 dark:border-neutral-700 dark:bg-neutral-800 dark:focus-within:bg-neutral-900">
        <Search className="h-5 w-5 shrink-0 text-neutral-400" />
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
          placeholder="جست‌وجوی قطعه، شماره فنی، OEM…"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-neutral-400"
          aria-label="جست‌وجوی قطعه"
        />
        {searchBusy && trimmedQuery.length >= 2 ? (
          <Loader2 className="mx-1 h-4 w-4 shrink-0 animate-spin text-neutral-400" />
        ) : query ? (
          <button onClick={() => setQuery("")} className="shrink-0 rounded-full p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200" aria-label="پاک کردن جست‌وجو">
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
          className="shrink-0 rounded-full px-4 py-2 text-sm font-bold text-white transition hover:brightness-110 sm:px-5"
          style={{ background: theme.button }}
        >
          جست‌وجو
        </button>
      </div>
      {dropdown}
    </div>
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md transition-shadow dark:border-neutral-800 dark:bg-neutral-900/95 ${
        scrolled ? "shadow-[0_10px_36px_rgba(0,0,0,0.10)]" : "shadow-[0_1px_14px_rgba(0,0,0,0.05)]"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* ردیف اصلی: لوگو، جست‌وجو، سبد خرید */}
        <div className="flex items-center gap-3 py-3 sm:gap-5">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label={texts.storeName}>
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ background: theme.primary }}
            >
              <Car className="h-6 w-6" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base font-black tracking-tight text-neutral-900 sm:text-lg dark:text-white">
                {texts.storeName}
              </span>
              <span className="hidden text-[11px] font-medium text-neutral-400 sm:block">قطعات یدکی خودرو</span>
            </span>
          </Link>

          <div className="hidden min-w-0 flex-1 md:block">
            <div className="mx-auto w-full max-w-xl">{renderSearch(searchRefDesktop)}</div>
          </div>

          <div className="ms-auto shrink-0 md:ms-0">
            <Link
              href="/cart"
              className="relative inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 sm:px-4"
              style={{ background: theme.button }}
              aria-label={`سبد خرید${cartCount > 0 ? ` — ${cartCount.toLocaleString("fa-IR")} قلم` : ""}`}
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="hidden sm:inline">سبد خرید</span>
              {cartCount > 0 ? (
                <span key={cartCount} className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-black text-white ring-2 ring-white dark:ring-neutral-900">
                  {cartCount.toLocaleString("fa-IR")}
                </span>
              ) : null}
            </Link>
          </div>
        </div>

        {/* جست‌وجوی موبایل */}
        <div className="pb-3 md:hidden">{renderSearch(searchRefMobile)}</div>
      </div>

      {/* ردیف دوم: منوی اصلی + انتخاب خودرو */}
      <div className="border-t border-neutral-100 dark:border-neutral-800">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5 sm:px-6">
          <nav className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" aria-label="منوی اصلی">
            {navItems.map((item) => (
              <Link key={item.label} href={item.href} className={navLinkCls(item.active)} style={navLinkStyle(item.active)} aria-current={item.active ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
            <a href="#contact" className={navLinkCls(false)}>
              تماس با ما
            </a>
          </nav>

          <label className="relative shrink-0" aria-label="انتخاب خودروی من" title="با انتخاب خودرو، قطعه‌های سازگار با آن برایتان برجسته می‌شوند">
            <Car className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700 dark:text-emerald-400" />
            <select
              value={garageSlug}
              onChange={(e) => setGarageSlug(e.target.value)}
              className={`w-40 appearance-none rounded-full border py-1.5 pl-8 pr-9 text-[13px] text-neutral-800 outline-none transition focus:border-emerald-500 sm:w-48 lg:w-56 dark:text-neutral-100 ${
                garageSlug
                  ? "border-emerald-400 bg-emerald-50 font-bold text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
                  : "border-neutral-200 bg-neutral-50 font-medium dark:border-neutral-700 dark:bg-neutral-800"
              }`}
            >
              <option value="">خودروی من</option>
              {vehicles.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.make} {v.model}{v.trim ? ` — ${v.trim}` : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          </label>
        </div>
      </div>
    </header>
  );
}
