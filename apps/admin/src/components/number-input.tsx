"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const DIGIT_RE = /[0-9۰-۹٠-٩]/;

function toLatin(s: string): string {
  return s
    .replace(/[۰-۹]/g, (c) => String(FA_DIGITS.indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String(AR_DIGITS.indexOf(c)));
}

/** نگه‌داشتن فقط ارقام (لاتین) و علامت منفی احتمالی؛ خروجی رشته خام برای ذخیره */
export function sanitizeNumber(raw: string): string {
  const t = raw.trim();
  const neg = t.startsWith("-") || t.startsWith("−");
  const digits = toLatin(t).replace(/[^0-9]/g, "");
  return (neg ? "-" : "") + digits;
}

/** قالب‌بندی با جداکننده هزارگان و رقم فارسی؛ مثلاً 18900000 ← ۱۸٬۹۰۰٬۰۰۰ */
export function formatFaNumber(raw: string | number): string {
  const s = sanitizeNumber(String(raw ?? ""));
  if (s === "-") return "-";
  const neg = s.startsWith("-");
  const digits = neg ? s.slice(1) : s;
  if (!digits) return "";
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  const fa = grouped.replace(/[0-9]/g, (c) => FA_DIGITS[Number(c)]);
  return neg ? "-" + fa : fa;
}

function countDigits(s: string): number {
  return (toLatin(s).match(/[0-9]/g) ?? []).length;
}

interface NumberInputProps {
  /** مقدار خام عددی (لاتین)؛ رشته یا عدد */
  value: number | string;
  /** مقدار خام لاتین برگردانده می‌شود؛ وقتی خالی است "" */
  onChange: (raw: string) => void;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  disabled?: boolean;
  stepper?: boolean;
  className?: string;
  id?: string;
}

/**
 * اینپوت عددی فارسی: جداکننده هزارگان هنگام تایپ، دکمه‌های ＋/− واقعی
 * (بدون فلش‌های پیش‌فرض مرورگر) و پشتیبانی از عدد منفی و کلیدهای جهت‌دار.
 */
export function NumberInput({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  placeholder,
  disabled,
  stepper = true,
  className = "",
  id,
}: NumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);
  const focusedRef = useRef(false);
  const [local, setLocal] = useState<string>(() => formatFaNumber(value ?? ""));

  // همگام‌سازی با مقدار بیرونی وقتی کاربر در حال تایپ نیست
  useEffect(() => {
    if (!focusedRef.current) setLocal(formatFaNumber(value ?? ""));
  }, [value]);

  // بازگرداندن مکان نما بعد از قالب‌بندی مجدد (بر اساس شمارش ارقام قبل از نما)
  useLayoutEffect(() => {
    const el = inputRef.current;
    const n = caretRef.current;
    caretRef.current = null;
    if (!el || n === null || document.activeElement !== el) return;
    const v = el.value;
    let pos = v.length;
    if (n === 0) {
      pos = v.startsWith("-") ? 1 : 0;
    } else {
      let seen = 0;
      for (let i = 0; i < v.length; i++) {
        if (DIGIT_RE.test(v[i])) {
          seen++;
          if (seen === n) {
            pos = i + 1;
            break;
          }
        }
      }
    }
    try {
      el.setSelectionRange(pos, pos);
    } catch {
      /* ignore */
    }
  });

  const numeric = (() => {
    const s = sanitizeNumber(String(value ?? ""));
    if (s === "" || s === "-") return 0;
    const n = parseInt(s, 10);
    return Number.isNaN(n) ? 0 : n;
  })();

  const bump = (dir: 1 | -1) => {
    let next = numeric + dir * step;
    next = Math.max(min, Math.min(max, next));
    setLocal(formatFaNumber(String(next)));
    onChange(String(next));
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(el.value.length, el.value.length);
        } catch {
          /* ignore */
        }
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const sel = el.selectionStart ?? el.value.length;
    caretRef.current = countDigits(el.value.slice(0, sel));
    const raw = sanitizeNumber(el.value);
    setLocal(formatFaNumber(raw));
    onChange(raw === "-" ? "" : raw);
  };

  const btnCls =
    "flex w-10 shrink-0 items-center justify-center text-neutral-500 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400";

  return (
    <div
      className={`flex h-[46px] w-full items-stretch overflow-hidden rounded-xl border border-neutral-300 bg-white focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100 dark:border-neutral-700 dark:bg-neutral-900 dark:focus-within:ring-emerald-900/40 ${className}`}
    >
      {stepper ? (
        <button
          type="button"
          aria-label="افزایش مقدار"
          onClick={() => bump(1)}
          disabled={disabled || numeric >= max}
          className={`${btnCls} border-l border-neutral-200 dark:border-neutral-800`}
        >
          <Plus className="h-4 w-4" />
        </button>
      ) : null}
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={local}
        placeholder={placeholder}
        disabled={disabled}
        onChange={handleChange}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          setLocal(formatFaNumber(value ?? ""));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            bump(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            bump(-1);
          }
        }}
        className="min-w-0 flex-1 bg-transparent px-2 text-center text-sm leading-6 outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-600"
      />
      {stepper ? (
        <button
          type="button"
          aria-label="کاهش مقدار"
          onClick={() => bump(-1)}
          disabled={disabled || numeric <= min}
          className={`${btnCls} border-r border-neutral-200 dark:border-neutral-800`}
        >
          <Minus className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
