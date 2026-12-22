"use client";

import { ArrowDown, ArrowUp, Smartphone } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { Badge, Card, PageHeader } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function HomepageLayoutPage() {
  const { data, setCms, log } = useAdminData();
  const sections = data.cms.homepageSections;

  const save = (next: typeof sections, action: string) => {
    setCms({ homepageSections: next });
    log(action, "محتوای سایت");
  };

  const move = (key: string, dir: 1 | -1) => {
    const idx = sections.findIndex((s) => s.key === key);
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[idx], next[target]] = [next[target], next[idx]];
    save(next, "جابه‌جایی سکشن صفحه اصلی");
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="چیدمان صفحه اصلی" description="ترتیب و نمایش سکشن‌های موجود صفحه اصلی. سکشن جدید از اینجا ساخته نمی‌شود؛ فقط سکشن‌های از پیش تعریف‌شده جابه‌جا یا مخفی می‌شوند." />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          {sections.map((s, i) => (
            <Card key={s.key} className="flex items-center gap-2 p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs font-bold dark:bg-neutral-800">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{s.label}</span>
                <span className="text-[11px] text-neutral-400">سکشن: <span dir="ltr">{s.key}</span></span>
              </span>
              <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(s.key, -1)} aria-label="انتقال سکشن به بالا"><ArrowUp className="h-4 w-4" /></button>
              <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(s.key, 1)} aria-label="انتقال سکشن به پایین"><ArrowDown className="h-4 w-4" /></button>
              <button onClick={() => save(sections.map((x) => x.key === s.key ? { ...x, enabled: !x.enabled } : x), `${s.enabled ? "مخفی‌کردن" : "نمایش"} سکشن «${s.label}»`)}>
                <Badge>{s.enabled ? "نمایان" : "مخفی"}</Badge>
              </button>
            </Card>
          ))}
        </div>

        <div className="mx-auto w-full max-w-sm">
          <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-xs text-neutral-400"><Smartphone className="h-4 w-4" /> پیش‌نمایش موبایل صفحه اصلی</p>
          <div className="overflow-hidden rounded-[2rem] border-4 border-neutral-800 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="bg-emerald-700 px-4 py-3 text-center text-xs font-bold text-white">نوار تبلیغاتی هدر</div>
            <div className="space-y-2 p-3">
              {sections.filter((s) => s.enabled).map((s, i) => (
                <div key={s.key} className="rounded-xl px-3 py-3 text-center text-xs font-bold text-white" style={{ background: `hsl(${150 + (i * 37) % 120} 55% ${42 + (i % 3) * 6}%)` }}>
                  {s.label}
                  <span className="mx-auto mt-2 block h-1.5 w-16 rounded-full bg-white/40" />
                  <span className="mx-auto mt-1 block h-1.5 w-24 rounded-full bg-white/25" />
                </div>
              ))}
              {sections.every((s) => !s.enabled) && <p className="py-8 text-center text-xs text-neutral-400">همه سکشن‌ها مخفی‌اند</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
