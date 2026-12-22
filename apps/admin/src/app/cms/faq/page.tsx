"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CircleHelp, Plus, Trash2 } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { Badge, btnPrimary, Card, EmptyState, Field, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function FaqPage() {
  const { data, setCms, log } = useAdminData();
  const faqs = data.cms.faqs;
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  const saveAll = (next: typeof faqs, action: string) => { setCms({ faqs: next }); log(action, "محتوای سایت"); };

  const add = () => {
    if (!q.trim() || !a.trim()) return;
    saveAll([{ id: nextId("f"), question: q.trim(), answer: a.trim(), active: true }, ...faqs], `افزودن سؤال متداول «${q.trim()}»`);
    setQ(""); setA("");
  };

  const move = (id: string, dir: 1 | -1) => {
    const idx = faqs.findIndex((f) => f.id === id);
    const target = idx + dir;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    [next[idx], next[target]] = [next[target], next[idx]];
    saveAll(next, "جابه‌جایی ترتیب پرسش‌های متداول");
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="پرسش‌های متداول (FAQ)" description="سؤال و پاسخ‌های صفحه پرسش‌های متداول سایت؛ ترتیب نمایش و فعال بودن هر سؤال از همین‌جا کنترل می‌شود." />

      <Card className="space-y-3 p-4 sm:p-5">
        <Field label="سؤال جدید *"><input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلاً: هزینه ارسال به شهرستان چقدر است؟" /></Field>
        <Field label="پاسخ *"><textarea className={inputCls} rows={3} value={a} onChange={(e) => setA(e.target.value)} /></Field>
        <button className={btnPrimary} onClick={add}><Plus className="h-4 w-4" /> افزودن سؤال</button>
      </Card>

      {faqs.length === 0 ? <EmptyState text="پرسش متداولی ثبت نشده است." /> : (
        <div className="space-y-2">
          {faqs.map((f) => (
            <Card key={f.id} className="p-3.5">
              <div className="flex items-start gap-2">
                <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <button className="block w-full text-start font-bold" onClick={() => setOpenId(openId === f.id ? null : f.id)}>{f.question}</button>
                  {openId === f.id && <p className="mt-1.5 text-sm leading-7 text-neutral-600 dark:text-neutral-300">{f.answer}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(f.id, -1)} aria-label="انتقال سؤال به بالا"><ArrowUp className="h-4 w-4" /></button>
                  <button className="rounded-lg p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(f.id, 1)} aria-label="انتقال سؤال به پایین"><ArrowDown className="h-4 w-4" /></button>
                  <button onClick={() => saveAll(faqs.map((x) => x.id === f.id ? { ...x, active: !x.active } : x), `تغییر وضعیت نمایش سؤال «${f.question}»`)}><Badge>{f.active ? "فعال" : "غیرفعال"}</Badge></button>
                  <button className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => saveAll(faqs.filter((x) => x.id !== f.id), "حذف پرسش متداول")} aria-label="حذف سؤال"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
