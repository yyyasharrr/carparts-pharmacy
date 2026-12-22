"use client";

import { useState } from "react";
import { Car, Save } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { btnPrimary, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

const PRESETS = [
  { label: "سبز داروخانه (پیش‌فرض)", primary: "#059669", accent: "#f59e0b", button: "#059669", background: "#ffffff" },
  { label: "آبی صنعتی", primary: "#2563eb", accent: "#f97316", button: "#2563eb", background: "#ffffff" },
  { label: "قرمز اسپرت", primary: "#dc2626", accent: "#111827", button: "#dc2626", background: "#ffffff" },
  { label: "ذغالی لوکس", primary: "#111827", accent: "#eab308", button: "#111827", background: "#fafafa" },
];

export default function ThemePage() {
  const { data, setCms, log } = useAdminData();
  const [theme, setTheme] = useState(data.cms.theme);
  const [saved, setSaved] = useState(false);

  const setColor = (key: keyof typeof theme) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setTheme({ ...theme, [key]: e.target.value });

  const save = () => {
    setCms({ theme });
    log("ذخیره رنگ و ظاهر سایت در پیش‌نویس CMS", "محتوای سایت");
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="مدیریت رنگ و ظاهر" description="فقط توکن‌های مجاز ظاهر سایت (رنگ اصلی، تأکیدی، دکمه و پس‌زمینه) قابل تغییرند؛ ساختار و CSS آزاد دست‌کاری نمی‌شود." />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => setTheme({ primary: p.primary, accent: p.accent, button: p.button, background: p.background })}
                className="flex items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800">
                <span className="flex -space-x-1.5" dir="ltr">
                  <span className="h-4 w-4 rounded-full border border-white" style={{ background: p.primary }} />
                  <span className="h-4 w-4 rounded-full border border-white" style={{ background: p.accent }} />
                </span>
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="رنگ اصلی سایت">
              <div className="flex gap-2"><input type="color" value={theme.primary} onChange={setColor("primary")} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-neutral-300 bg-transparent p-1 dark:border-neutral-700" /><input className={inputCls} dir="ltr" value={theme.primary} onChange={setColor("primary")} /></div>
            </Field>
            <Field label="رنگ تأکیدی (Accent)">
              <div className="flex gap-2"><input type="color" value={theme.accent} onChange={setColor("accent")} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-neutral-300 bg-transparent p-1 dark:border-neutral-700" /><input className={inputCls} dir="ltr" value={theme.accent} onChange={setColor("accent")} /></div>
            </Field>
            <Field label="رنگ دکمه‌ها">
              <div className="flex gap-2"><input type="color" value={theme.button} onChange={setColor("button")} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-neutral-300 bg-transparent p-1 dark:border-neutral-700" /><input className={inputCls} dir="ltr" value={theme.button} onChange={setColor("button")} /></div>
            </Field>
            <Field label="پس‌زمینه سایت">
              <div className="flex gap-2"><input type="color" value={theme.background} onChange={setColor("background")} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-neutral-300 bg-transparent p-1 dark:border-neutral-700" /><input className={inputCls} dir="ltr" value={theme.background} onChange={setColor("background")} /></div>
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button className={btnPrimary} onClick={save}><Save className="h-4 w-4" /> ذخیره در پیش‌نویس</button>
            {saved && <span className="text-sm font-medium text-emerald-600">ذخیره شد؛ انتشار از بخش «نسخه‌ها» انجام می‌شود.</span>}
          </div>
        </Card>

        <div>
          <p className="mb-2 text-center text-xs text-neutral-400">پیش‌نمایش زنده ظاهر سایت</p>
          <div className="overflow-hidden rounded-3xl border border-neutral-300 shadow-sm" style={{ background: theme.background }}>
            <div className="flex items-center justify-between px-4 py-3" style={{ background: theme.primary }}>
              <span className="flex items-center gap-2 font-extrabold text-white"><Car className="h-5 w-5" /> داروخانه خودرو</span>
              <span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: theme.accent }}>پیشنهاد امروز</span>
            </div>
            <div className="space-y-3 p-4">
              <p className="text-base font-extrabold text-neutral-900">لنت ترمز جلو پژو ۲۰۶ تیپ ۵</p>
              <p className="text-sm leading-6 text-neutral-500">قطعه اصلی با گارانتی اصالت — سازگار با خودروی شما</p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-xl px-4 py-2 text-sm font-bold text-white" style={{ background: theme.button }}>افزودن به سبد</span>
                <span className="rounded-xl border px-4 py-2 text-sm font-bold" style={{ borderColor: theme.primary, color: theme.primary }}>مشاهده جزئیات</span>
              </div>
              <div className="h-2 w-24 rounded-full" style={{ background: theme.accent }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
