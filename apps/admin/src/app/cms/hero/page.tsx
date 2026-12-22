"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, MonitorPlay, Pencil, Plus, Trash2 } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { type HeroSlide } from "@/lib/data";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

type Form = Omit<HeroSlide, "id">;
const emptyForm = (): Form => ({ title: "", description: "", imageLabel: "", buttonText: "", buttonHref: "/", type: "اسلایدی", active: true });

export default function HeroPage() {
  const { data, setCms, log } = useAdminData();
  const slides = data.cms.heroSlides;
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const saveSlides = (next: HeroSlide[], action: string) => {
    setCms({ heroSlides: next });
    log(action, "محتوای سایت");
  };

  const move = (id: string, dir: 1 | -1) => {
    const idx = slides.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[idx], next[target]] = [next[target], next[idx]];
    saveSlides(next, "جابه‌جایی اسلاید هیرو");
  };

  const save = () => {
    if (!form.title.trim()) return;
    if (editingId) {
      saveSlides(slides.map((s) => s.id === editingId ? { ...s, ...form } : s), `ویرایش اسلاید هیرو «${form.title}»`);
    } else {
      saveSlides([{ id: nextId("h"), ...form }, ...slides], `ساخت اسلاید هیرو «${form.title}»`);
    }
    setOpen(false);
  };

  const openAdd = () => { setEditingId(null); setForm(emptyForm()); setOpen(true); };
  const openEdit = (s: HeroSlide) => { setEditingId(s.id); setForm({ ...s }); setOpen(true); };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="استودیوی هیرو" description="اسلاید یا ویدیوی بالای صفحه اصلی؛ تصویر دسکتاپ و موبایل و دکمه‌ها از همین‌جا کنترل می‌شود. پیش‌نمایش زنده هر اسلاید زیر آن است."
        action={<button className={btnPrimary} onClick={openAdd}><Plus className="h-4 w-4" /> ساخت اسلاید جدید</button>} />

      {slides.length === 0 ? <EmptyState text="اسلایدی ثبت نشده است." /> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {slides.map((s) => (
            <Card key={s.id} className="overflow-hidden">
              <div className="relative flex h-40 items-end bg-gradient-to-l from-emerald-700 via-emerald-600 to-teal-500 p-4 text-white sm:h-48">
                <MonitorPlay className="absolute left-4 top-4 h-6 w-6 opacity-70" />
                <div className="min-w-0">
                  <p className="text-[11px] opacity-80">{s.type} — {s.imageLabel || "بدون تصویر"}</p>
                  <p className="mt-1 truncate text-lg font-extrabold sm:text-xl">{s.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm opacity-90">{s.description}</p>
                  <span className="mt-3 inline-block rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-700">{s.buttonText || "—"}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                <div className="flex items-center gap-1.5">
                  <button className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(s.id, -1)} aria-label="انتقال اسلاید به بالا"><ArrowUp className="h-4 w-4" /></button>
                  <button className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => move(s.id, 1)} aria-label="انتقال اسلاید به پایین"><ArrowDown className="h-4 w-4" /></button>
                  <button className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => openEdit(s)} aria-label="ویرایش اسلاید"><Pencil className="h-4 w-4" /></button>
                  <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(s.id)} aria-label="حذف اسلاید"><Trash2 className="h-4 w-4" /></button>
                </div>
                <button onClick={() => saveSlides(slides.map((x) => x.id === s.id ? { ...x, active: !x.active } : x), `تغییر وضعیت نمایش اسلاید «${s.title}»`)}>
                  <Badge>{s.active ? "فعال" : "غیرفعال"}</Badge>
                </button>
              </div>
              <p className="px-3.5 pb-3.5 text-[11px] text-neutral-400">مقصد دکمه: <span dir="ltr">{s.buttonHref}</span></p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editingId ? "ویرایش اسلاید هیرو" : "ساخت اسلاید جدید"}
        footer={<><button className={btnPrimary} onClick={save}>ذخیره اسلاید</button><button className={btnGhost} onClick={() => setOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="تیتر *"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="نوع هیرو">
            <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as HeroSlide["type"] })}><option>اسلایدی</option><option>ویدیویی</option></select>
          </Field>
          <div className="sm:col-span-2"><Field label="توضیح زیر تیتر"><textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
          <Field label="برچسب تصویر/ویدیو" hint="در نسخه نهایی فایل از آپلودر رسانه انتخاب می‌شود؛ نسخه موبایل جداگانه قابل تنظیم است"><input className={inputCls} value={form.imageLabel} onChange={(e) => setForm({ ...form, imageLabel: e.target.value })} placeholder="تصویر هیرو — نمای انبار" /></Field>
          <Field label="متن دکمه"><input className={inputCls} value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} /></Field>
          <Field label="مقصد دکمه (لینک)"><input className={inputCls} dir="ltr" value={form.buttonHref} onChange={(e) => setForm({ ...form, buttonHref: e.target.value })} /></Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-emerald-600" /> اسلاید فعال باشد</label>
        </div>
      </Modal>

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} title="حذف اسلاید هیرو" description="این اسلاید از هیروی سایت حذف شود؟" confirmLabel="حذف اسلاید"
        onConfirm={() => { if (deleteId) saveSlides(slides.filter((s) => s.id !== deleteId), "حذف اسلاید هیرو"); }} />
      <span className="hidden"><button className={btnDanger} /></span>
    </section>
  );
}
