"use client";
import { fuzzyMatch, fuzzyScore } from "@/lib/search";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Building2,
  Calculator,
  ChevronLeft,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  Menu,
  Moon,
  Package,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Sun,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { ADMIN_SECTIONS, sectionForPath } from "@/lib/nav";
import { useAdminData } from "@/lib/store";
import { productWholesaleStock,  formatNum } from "@/lib/data";

const SECTION_ICONS: Record<string, LucideIcon> = {
  "/": LayoutDashboard,
  "/products": Package,
  "/orders": ShoppingCart,
  "/returns": RotateCcw,
  "/support": LifeBuoy,
  "/customers": Users,
  "/wholesale": Building2,
  "/finance": Calculator,
  "/cms": LayoutTemplate,
  "/settings": Settings,
};

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = sectionForPath(pathname);
  return (
    <nav className="flex flex-col gap-1 p-3" aria-label="بخش‌های پنل">
      {ADMIN_SECTIONS.map((section) => {
        const Icon = SECTION_ICONS[section.href] ?? LayoutDashboard;
        const isActive = active.href === section.href;
        return (
          <Link
            key={section.href}
            href={section.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              isActive
                ? "bg-emerald-600 font-semibold text-white shadow-sm"
                : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
            }`}
          >
            <span className={`w-6 text-center text-[11px] font-bold tabular-nums ${isActive ? "text-emerald-100" : "text-neutral-400"}`}>
              {section.num}
            </span>
            <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
            <span className="flex-1">{section.label}</span>
            {isActive ? <ChevronLeft className="h-4 w-4 shrink-0" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-light.png" alt="داروخانه خودرو" className="h-12 w-auto max-w-full object-contain dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-dark.png" alt="داروخانه خودرو" className="hidden h-12 w-auto max-w-full object-contain dark:block" />
      <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">پنل مدیریت فروشگاه</p>
    </div>
  );
}

interface SearchHit { group: string; label: string; sub: string; href: string }

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data } = useAdminData();
  const active = sectionForPath(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const savedDark = useSyncExternalStore(
    () => () => {},
    () => { try { return localStorage.getItem("dk-theme") === "dark"; } catch { return false; } },
    () => false,
  );
  const [darkOverride, setDarkOverride] = useState<boolean | null>(null);
  const dark = darkOverride ?? savedDark;
  const setDarkFlag = (v: boolean | ((prev: boolean) => boolean)) =>
    setDarkOverride(typeof v === "function" ? v(dark) : v);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setNotifOpen(false);
    setSearchOpen(false);
    setMobileSearchOpen(false);
  }

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("dk-theme", dark ? "dark" : "light"); } catch { /* ignore */ }
  }, [dark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        (searchRef.current ?? mobileSearchRef.current)?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim();
  const hits: SearchHit[] = q
    ? [
        ...data.products.filter((p) => fuzzyMatch(q, `${p.name} ${p.brand} ${p.partNumber} ${p.sku} ${p.oem.join(" ")}`)).sort((a, b) => fuzzyScore(q, `${b.name} ${b.brand} ${b.partNumber}`) - fuzzyScore(q, `${a.name} ${a.brand} ${a.partNumber}`)).slice(0, 3)
          .map((p) => ({ group: "محصول", label: p.name, sub: `${p.sku} — موجودی ${formatNum(p.stock)}`, href: "/products" })),
        ...data.orders.filter((o) => fuzzyMatch(q, `${o.number} ${o.customerName} ${o.phone}`)).sort((a, b) => fuzzyScore(q, `${b.number} ${b.customerName}`) - fuzzyScore(q, `${a.number} ${a.customerName}`)).slice(0, 3)
          .map((o) => ({ group: "سفارش", label: o.number, sub: `${o.customerName} — ${o.status}`, href: "/orders" })),
        ...data.customers.filter((c) => fuzzyMatch(q, `${c.name} ${c.businessName ?? ""} ${c.phone}`)).sort((a, b) => fuzzyScore(q, `${b.name} ${b.businessName ?? ""}`) - fuzzyScore(q, `${a.name} ${a.businessName ?? ""}`)).slice(0, 2)
          .map((c) => ({ group: "مشتری", label: c.name, sub: c.phone, href: "/customers" })),
        ...data.tickets.filter((t) => fuzzyMatch(q, `${t.subject} ${t.customerName}`)).sort((a, b) => fuzzyScore(q, `${b.subject} ${b.customerName}`) - fuzzyScore(q, `${a.subject} ${a.customerName}`)).slice(0, 2)
          .map((t) => ({ group: "تیکت", label: t.subject, sub: t.customerName, href: "/support" })),
      ]
    : [];

  const notifications: Array<{ title: string; desc: string; href: string }> = [
    ...data.orders.filter((o) => o.status === "جدید").map((o) => ({ title: `سفارش جدید ${o.number}`, desc: o.customerName, href: "/orders" })),
    ...data.products.filter((p) => p.status === "فعال" && (p.stock <= p.lowThreshold || productWholesaleStock(p) <= p.lowThreshold)).slice(0, 3)
      .map((p) => ({ title: `کمبود موجودی: ${p.name}`, desc: `خرده: ${formatNum(p.stock)} | عمده: ${formatNum(productWholesaleStock(p))}`, href: "/products" })),
    ...data.tickets.filter((t) => t.status === "جدید").map((t) => ({ title: `تیکت جدید: ${t.subject}`, desc: t.customerName, href: "/support" })),
    ...data.returns.filter((r) => r.status === "جدید").map((r) => ({ title: `مرجوعی جدید ${r.orderNumber}`, desc: r.productName, href: "/returns" })),
  ];

  const searchBox = (ref: typeof searchRef, mobile = false) => (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
      <input
        ref={ref}
        type="search"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }}
        onFocus={() => setSearchOpen(true)}
        placeholder="جست‌وجو در محصول، سفارش، مشتری…"
        className="w-full rounded-xl border border-neutral-300 bg-neutral-50 py-2.5 ps-11 pe-4 text-sm outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-800"
        aria-label="جست‌وجوی سراسری پنل"
      />
      {searchOpen && q && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
          {hits.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-neutral-400">نتیجه‌ای برای «{q}» پیدا نشد</p>
          ) : hits.map((hit, i) => (
            <Link
              key={`${hit.group}-${i}`}
              href={hit.href}
              onClick={() => { setSearchOpen(false); setQuery(""); }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                {hit.group}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{hit.label}</span>
                <span className="block truncate text-xs text-neutral-400">{hit.sub}</span>
              </span>
            </Link>
          ))}
          {mobile ? null : (
            <p className="px-3 py-2 text-[11px] text-neutral-400">نکته: جست‌وجو در داده‌های فعلی پنل انجام می‌شود و با اتصال API سراسری می‌شود.</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-50">
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-72 flex-col border-l border-neutral-200 bg-white lg:flex dark:border-neutral-800 dark:bg-neutral-900">
        <Brand />
        <div className="flex-1 overflow-y-auto"><SidebarNav /></div>
        <p className="border-t border-neutral-200 px-5 py-3 text-[11px] leading-5 text-neutral-400 dark:border-neutral-800">
          داروخانه خودرو — پنل اختصاصی (پنل‌اول)
        </p>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button aria-label="بستن منو" className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-neutral-900">
            <Brand />
            <div className="flex-1 overflow-y-auto"><SidebarNav onNavigate={() => setMobileOpen(false)} /></div>
          </aside>
        </div>
      )}

      <div className="min-w-0 lg:ms-72">
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95">
          <div className="flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-6">
            <button className="shrink-0 rounded-lg p-2 hover:bg-neutral-100 lg:hidden dark:hover:bg-neutral-800" onClick={() => setMobileOpen(true)} aria-label="باز کردن منو">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-lg">{active.label}</h1>
              <p className="hidden truncate text-xs text-neutral-500 sm:block dark:text-neutral-400">داروخانه خودرو / {active.label}</p>
            </div>

            <div className="mx-auto hidden w-full max-w-md md:block">{searchBox(searchRef)}</div>

            <div className="ms-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <button className="rounded-xl p-2.5 hover:bg-neutral-100 md:hidden dark:hover:bg-neutral-800" aria-label="جست‌وجوی سراسری" onClick={() => setMobileSearchOpen((v) => !v)}>
                <Search className="h-5 w-5" />
              </button>

              <div className="relative">
                <button className="relative rounded-xl p-2.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" aria-label="اعلان‌ها" onClick={() => setNotifOpen((v) => !v)}>
                  <Bell className="h-5 w-5" />
                  {notifications.length > 0 && (
                    <span className="absolute left-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {formatNum(notifications.length)}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute left-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                    <p className="px-3 py-2 text-sm font-bold">اعلان‌ها</p>
                    {notifications.length === 0 ? (
                      <p className="px-3 py-4 text-center text-sm text-neutral-400">اعلان جدیدی نیست</p>
                    ) : notifications.slice(0, 8).map((n, i) => (
                      <Link key={i} href={n.href} className="block rounded-xl px-3 py-2.5 hover:bg-neutral-50 dark:hover:bg-neutral-800">
                        <span className="block truncate text-sm font-medium">{n.title}</span>
                        <span className="block truncate text-xs text-neutral-400">{n.desc}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <button className="rounded-xl p-2.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => setDarkFlag((v) => !v)} aria-label="تغییر تم روشن و تیره">
                {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <div className="hidden items-center gap-2 rounded-xl p-1.5 sm:flex">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">م</span>
                <span className="hidden text-start xl:block">
                  <span className="block text-sm font-semibold leading-4">مدیر کل</span>
                  <span className="block text-[11px] text-neutral-500">پروفایل من</span>
                </span>
              </div>
              {mobileOpen && (
                <button className="rounded-lg p-2 hover:bg-neutral-100 lg:hidden dark:hover:bg-neutral-800" onClick={() => setMobileOpen(false)} aria-label="بستن منو">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
          {mobileSearchOpen && <div className="px-3 pb-3 md:hidden">{searchBox(mobileSearchRef, true)}</div>}
        </header>

        <main className="mx-auto w-full max-w-7xl min-w-0 p-3 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
