"use client";

import { useEffect, useState } from "react";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { Badge, btnPrimary, Card, EmptyState, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function AnnouncementPage() {
  const { data, setCms, log } = useAdminData();
  const items = data.cms.announcements;
  const active = items.filter((a) => a.active);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (active.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % active.length), 3000);
    return () => clearInterval(t);
  }, [active.length]);

  const current = active[index % Math.max(active.length, 1)];

  const add = () => {
    if (!text.trim()) return;
    setCms({ announcements: [{ id: nextId("an"), text: text.trim(), link: link.trim() || "/", active: true }, ...items] });
    log(`ایجاد پیام تبلیغاتی «${text.trim()}»`, "محتوای سایت");
    setText(""); setLink("");
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="نوار تبلیغاتی بالای هدر" description="پیام‌های چرخشی بالای سایت؛ مشتری هر چند ثانیه پیام بعدی را می‌بیند. رنگ و سبک نوار از تنظیمات ظاهر کنترل می‌شود." />

      <div className="overflow-hidden rounded-2xl bg-emerald-700 text-white shadow-sm">
        <p className="flex items-center justify-center gap-2 px-4 py-3 text-center text-sm font-semibold">
          <Megaphone className="h-4 w-4 shrink-0" />
          <span className="min-w-0 truncate">{current ? current.text : "پیام فعالی برای نمایش وجود ندارد"}</span>
        </p>
      </div>
      <p className="text-center text-xs text-neutral-400">پیش‌نمایش زنده نوار بالای هدر — پیام‌ها خودکار می‌چرخند.</p>

      <Card className="grid gap-3 p-4 md:grid-cols-[1fr_240px_auto] md:items-end">
        <input className={inputCls} value={text} onChange={(e) => setText(e.target.value)} placeholder="متن پیام تبلیغاتی جدید…" onKeyDown={(e) => e.key === "Enter" && add()} aria-label="متن پیام تبلیغاتی" />
        <input className={inputCls} dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="لینک (مثلاً /faq)" aria-label="لینک پیام" />
        <button className={btnPrimary} onClick={add}><Plus className="h-4 w-4" /> افزودن پیام</button>
      </Card>

      <div className="space-y-2">
        {items.length === 0 ? <EmptyState text="پیامی ثبت نشده است." /> : items.map((a) => (
          <Card key={a.id} className="flex flex-wrap items-center gap-2 p-3.5">
            <Megaphone className="h-5 w-5 shrink-0 text-emerald-600" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{a.text}</span>
              <span className="text-xs text-neutral-400" dir="ltr">{a.link}</span>
            </span>
            <button onClick={() => { setCms({ announcements: items.map((x) => x.id === a.id ? { ...x, active: !x.active } : x) }); log(`تغییر وضعیت پیام تبلیغاتی «${a.text}»`, "محتوای سایت"); }}>
              <Badge>{a.active ? "فعال" : "غیرفعال"}</Badge>
            </button>
            <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => { setCms({ announcements: items.filter((x) => x.id !== a.id) }); log("حذف پیام تبلیغاتی", "محتوای سایت"); }} aria-label="حذف پیام"><Trash2 className="h-4 w-4" /></button>
          </Card>
        ))}
      </div>
    </section>
  );
}
