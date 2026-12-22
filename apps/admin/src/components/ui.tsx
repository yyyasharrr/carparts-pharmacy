"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, type LucideIcon } from "lucide-react";

export const inputCls =
  "w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm leading-6 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:ring-emerald-900/40";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold sm:text-xl">{title}</h2>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-7 text-neutral-500 dark:text-neutral-400">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: LucideIcon;
}) {
  return (
    <Card className="p-4">
      {Icon ? <Icon className="h-5 w-5 text-emerald-600" /> : null}
      <p className="mt-3 break-words text-start text-base font-extrabold sm:text-lg">{value}</p>
      <p className="mt-0.5 text-start text-xs text-neutral-500 dark:text-neutral-400">{label}</p>
      {sub ? <p className="mt-1 text-[11px] text-neutral-400">{sub}</p> : null}
    </Card>
  );
}

const TONE_MAP: Array<[string, string]> = [
  ["فعال", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["منتشر", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["موفق", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["تأیید", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["پرداخت‌شده", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["تحویل", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["متصل", "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"],
  ["جدید", "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200"],
  ["در حال بررسی", "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"],
  ["در انتظار", "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"],
  ["آماده پردازش", "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200"],
  ["آماده ارسال", "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200"],
  ["ارسال‌شده", "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200"],
  ["ناموفق", "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200"],
  ["مسدود", "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200"],
  ["ردشده", "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200"],
  ["لغو", "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"],
  ["منقضی", "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"],
  ["بسته", "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"],
  ["غیرفعال", "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"],
  ["قطع", "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"],
];

export function Badge({ children }: { children: ReactNode }) {
  const text = typeof children === "string" ? children : "";
  const tone =
    TONE_MAP.find(([key]) => text.includes(key))?.[1] ??
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}
    >
      {children}
    </span>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-neutral-400">{hint}</span> : null}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  wide,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="بستن" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-neutral-900 ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
          <h3 className="text-base font-extrabold">{title}</h3>
          <button onClick={onClose} aria-label="بستن پنجره" className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-start gap-2 border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "تأیید",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button className={btnDanger} onClick={() => { onConfirm(); onClose(); }}>
            {confirmLabel}
          </button>
          <button className={btnGhost} onClick={onClose}>
            انصراف
          </button>
        </>
      }
    >
      <p className="text-sm leading-7 text-neutral-600 dark:text-neutral-300">{description}</p>
    </Modal>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 px-4 py-10 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
      {text}
    </div>
  );
}

export function TableWrap({ children, minWidth = "720px" }: { children: ReactNode; minWidth?: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <table className="w-full text-start text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export const thCls =
  "whitespace-nowrap bg-neutral-50 px-4 py-3 text-start text-xs font-bold text-neutral-500 dark:bg-neutral-800/60 dark:text-neutral-300";
export const tdCls = "whitespace-nowrap px-4 py-3 align-middle";

export function Tabs({ tabs }: { tabs: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  const bestHref = tabs
    .filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-neutral-800 dark:bg-neutral-900">
      {tabs.map((tab) => {
        const isActive = bestHref === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-emerald-600 text-white"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

export function BarChart({
  data,
  color = "#059669",
}: {
  data: Array<{ label: string; value: number }>;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-44 items-end gap-2 px-1 pt-4 sm:gap-3" dir="rtl">
      {data.map((d) => (
        <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
          <span className="max-w-full truncate text-[10px] text-neutral-400" title={d.label}>
            {d.value ? d.value.toLocaleString("fa-IR") : ""}
          </span>
          <div
            className="w-full max-w-12 rounded-t-lg"
            style={{ height: `${Math.max((d.value / max) * 110, d.value ? 6 : 2)}px`, background: color, opacity: d.value ? 1 : 0.25 }}
          />
          <span className="max-w-full truncate text-[11px] text-neutral-500" title={d.label}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
