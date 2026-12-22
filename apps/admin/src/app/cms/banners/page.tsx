"use client";

import { useState } from "react";
import { Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { type Banner } from "@/lib/data";
import { Badge, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

const PLACEMENTS = ["زیر هیرو", "بین سکشن محصولات", "کنار دسته‌بندی‌ها", "بالای فوتر", "صفحه دسته‌بندی"];
type Form = Omit<Banner, "id">;
const emptyForm = (): Form => ({ title: "", placement: PLACEMENTS[0], buttonText: "", link: "/", from: "", to: "", active: true, hue: 205 });

export default function BannersPage() {
  const { data, setCms, log } = useAdminData();
  const banners = data.cms.banners;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const saveAll = (next: Banner[], action: string) => { setCms({ banners: next }); log(action, "محتوای سایت"); };

  const save = () => {
    if (!form.title.trim()) return;
    saveAll([{ id: nextId("b"), ...form }, ...banners], `ساخت بنر «${form.title}»`);
    setForm(emptyForm());
    setOpen(false);
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="مدیریت بنرها" description="بنرها فقط در جایگاه‌های از پیش تعریف‌شده سایت نمایش داده می‌شوند و زمان‌بندی انتشار دارند؛ تصویر موبایل جدا از دسکتاپ تنظیم می‌شود."
        action={<button className={btnPrimary} onClick={() => { setForm(emptyForm()); setOpen(true); }}><Plus className="h-4 w-4" /> ساخت بنر جدید</button>} />

      {banners.length === 0 ? <EmptyState text="بنری ثبت نشده است." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {banners.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <div className="relative flex h-32 items-end p-4 text-white" style={{ background: `linear-gradient(120deg, hsl(${b.hue} 65% 42%), hsl(${(b.hue + 45) % 360} 60% 30%))` }}>
                <ImageIcon className="absolute left-3 top-3 h-5 w-5 opacity-70" />
                <div className="min-w-0">
                  <p className="line-clamp-2 font-extrabold">{b.title}</p>
                  <span className="mt-2 inline-block rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-neutral-800">{b.buttonText || "—"}</span>
                </div>
              </div>
              <div className="space-y-1.5 p-3.5 text-xs leading-5 text-neutral-500">
                <p>جایگاه: <b className="text-neutral-800 dark:text-neutral-100">{b.placement}</b></p>
                <p>مقصد: <span dir="ltr">{b.link}</span></p>
                <p>باز انتشار: {b.from || "—"} تا {b.to || "—"}</p>
                <div className="flex items-center justify-between pt-1">
                  <button onClick={() => saveAll(banners.map((x) => x.id === b.id ? { ...x, active: !x.active } : x), `تغییر وضعیت بنر «${b.title}»`)}><Badge>{b.active ? "فعال" : "غیرفعال"}</Badge></button>
                  <button className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(b.id)} aria-label={`حذف بنر ${b.title}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="ساخت بنر جدید"
        footer={<><button className={btnPrimary} onClick={save}>ثبت بنر</button><button className={btnGhost} onClick={() => setOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="عنوان بنر *"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="جایگاه نمایش">
            <select className={inputCls} value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}>
              {PLACEMENTS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="متن دکمه"><input className={inputCls} value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} /></Field>
          <Field label="لینک مقصد"><input className={inputCls} dir="ltr" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} /></Field>
          <Field label="شروع انتشار (شمسی)"><input className={inputCls} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} placeholder="۱۴۰۵/۰۳/۰۱" /></Field>
          <Field label="پایان انتشار (شمسی)"><input className={inputCls} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} placeholder="۱۴۰۵/۰۳/۳۱" /></Field>
          <Field label="رنگ بنر" hint="تصویر دسکتاپ و موبایل در نسخه نهایی از کتابخانه رسانه انتخاب می‌شود">
            <input type="range" min={0} max={360} value={form.hue} onChange={(e) => setForm({ ...form, hue: Number(e.target.value) })} className="w-full accent-emerald-600" />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-emerald-600" /> بنر فعال باشد</label>
        </div>
      </Modal>

      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} title="حذف بنر" description="این بنر از سایت حذف شود؟" confirmLabel="حذف بنر"
        onConfirm={() => { if (deleteId) saveAll(banners.filter((b) => b.id !== deleteId), "حذف بنر"); }} />
    </section>
  );
}
