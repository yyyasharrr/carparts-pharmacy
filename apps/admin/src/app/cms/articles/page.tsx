"use client";

import { useRef, useState } from "react";
import { CalendarDays, Clock3, Eye, ImagePlus, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { ARTICLE_CATEGORIES, formatNum, type Article } from "@/lib/data";
import { fileToDataUrl } from "@/components/chat-upload";
import { Badge, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

const emptyForm = (): Omit<Article, "id" | "date" | "readMinutes"> => ({
  title: "", category: "راهنمای خرید", excerpt: "", body: "", image: "", author: "تیم تحریریه داروخانه خودرو", status: "پیش‌نویس", featured: false,
});

function readMinutesOf(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

function todayFa(): string {
  return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).replace(/\//g, "/");
}

export default function ArticlesPage() {
  const { data, add, update, remove, log } = useAdminData();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Article | null>(null);
  const [imgErr, setImgErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setImgErr("");
    setEditorOpen(true);
  };

  const openEdit = (a: Article) => {
    setEditingId(a.id);
    setForm({ title: a.title, category: a.category, excerpt: a.excerpt, body: a.body, image: a.image ?? "", author: a.author, status: a.status, featured: !!a.featured });
    setImgErr("");
    setEditorOpen(true);
  };

  const save = () => {
    if (!form.title.trim() || !form.body.trim()) return;
    const payload = {
      ...form,
      title: form.title.trim(),
      readMinutes: readMinutesOf(form.body),
    };
    if (editingId) {
      update("articles", editingId, payload as unknown as Record<string, unknown>);
      log(`ویرایش مقاله «${payload.title}»`, "محتوای سایت");
    } else {
      add("articles", { id: nextId("art"), ...payload, date: todayFa() } as unknown as Record<string, unknown>);
      log(`افزودن مقاله «${payload.title}»`, "محتوای سایت");
    }
    setEditorOpen(false);
  };

  const toggleStatus = (a: Article) => {
    const next = a.status === "منتشرشده" ? "پیش‌نویس" : "منتشرشده";
    update("articles", a.id, { status: next });
    log(`${next === "منتشرشده" ? "انتشار" : "برگرداندن به پیش‌نویس"} مقاله «${a.title}»`, "محتوای سایت");
  };

  const pickImage = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setImgErr("فایل انتخاب‌شده تصویر نیست.");
      return;
    }
    const url = await fileToDataUrl(f);
    if (!url) {
      setImgErr("خواندن تصویر ناموفق بود.");
      return;
    }
    setImgErr("");
    setForm({ ...form, image: url });
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader
        title="مقالات سایت"
        description="مقالات آموزشی و راهنمای خرید برای صفحه فروشگاه؛ هر مقاله با وضعیت پیش‌نویس یا منتشرشده، دسته‌بندی آماده و تصویر کنترل می‌شود و مستقیم در سایت نمایش داده می‌شود."
        action={<button className={btnPrimary} onClick={openAdd}><Plus className="h-4 w-4" /> مقاله جدید</button>}
      />

      {data.articles.length === 0 ? (
        <EmptyState text="هنوز مقاله‌ای ثبت نشده است. با دکمه «مقاله جدید» اولین مقاله را بنویسید." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.articles.map((a) => (
            <Card key={a.id} className="overflow-hidden">
              {a.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.image} alt="" className="h-36 w-full object-cover" />
              ) : (
                <div className="flex h-36 w-full items-center justify-center bg-gradient-to-l from-emerald-600 to-teal-700 text-white">
                  <ImagePlus className="h-8 w-8 opacity-70" />
                </div>
              )}
              <div className="p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{a.category}</Badge>
                  <button type="button" onClick={() => toggleStatus(a)} title="تغییر وضعیت انتشار"><Badge>{a.status}</Badge></button>
                  {a.featured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                      <Star className="h-3 w-3" /> ویژه
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-2 font-bold leading-7">{a.title}</p>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">{a.excerpt}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-400">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {a.date}</span>
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {formatNum(a.readMinutes)} دقیقه مطالعه</span>
                  <span>{a.author}</span>
                </p>
                <div className="mt-3 flex items-center gap-1.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                  <button type="button" className={btnGhost} onClick={() => setPreview(a)}>
                    <Eye className="h-4 w-4" /> پیش‌نمایش
                  </button>
                  <button type="button" className={btnGhost} onClick={() => openEdit(a)}>
                    <Pencil className="h-4 w-4" /> ویرایش
                  </button>
                  <button type="button" className="ms-auto rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(a.id)} aria-label={`حذف مقاله ${a.title}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ویرایشگر مقاله */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? "ویرایش مقاله" : "مقاله جدید"}
        wide
        footer={
          <>
            <button className={btnPrimary} onClick={save}>ذخیره مقاله</button>
            <button className={btnGhost} onClick={() => setEditorOpen(false)}>انصراف</button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="عنوان مقاله *">
              <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثلاً: راهنمای انتخاب لنت ترمز مناسب خودرو" />
            </Field>
            <Field label="دسته‌بندی مقاله">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {ARTICLE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="نویسنده">
              <input className={inputCls} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </Field>
            <Field label="وضعیت انتشار">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Article["status"] })}>
                <option>پیش‌نویس</option>
                <option>منتشرشده</option>
              </select>
            </Field>
          </div>
          <Field label="خلاصه مقاله" hint="یک یا دو خط؛ در کارت مقاله و ابتدای صفحه مقاله نمایش داده می‌شود">
            <textarea className={inputCls} rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
          </Field>
          <Field label="متن مقاله *" hint="هر بند را با یک خط خالی جدا کنید؛ زمان مطالعه خودکار محاسبه می‌شود">
            <textarea className={inputCls} rows={9} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={"بند اول مقاله...\n\nبند دوم مقاله..."} />
          </Field>
          <Field label="تصویر شاخص مقاله">
            <div className="flex flex-wrap items-center gap-2">
              {form.image ? (
                <span className="relative h-16 w-24 overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.image} alt="" className="h-full w-full object-cover" />
                  <button type="button" aria-label="حذف تصویر" className="absolute start-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white" onClick={() => setForm({ ...form, image: "" })}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : null}
              <button type="button" className={btnGhost} onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> آپلود تصویر
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void pickImage(e.target.files?.[0]); e.target.value = ""; }} />
              <input
                className={`${inputCls} max-w-sm flex-1`}
                dir="ltr"
                value={form.image && !form.image.startsWith("data:") ? form.image : ""}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="https://example.com/article.jpg"
              />
            </div>
            {imgErr ? <p className="mt-1 text-xs font-semibold text-red-600">{imgErr}</p> : null}
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-emerald-600" />
            مقاله ویژه (نمایش در اسلایدر بالای بخش مقالات سایت)
          </label>
        </div>
      </Modal>

      {/* پیش‌نمایش مقاله مثل صفحه سایت */}
      <Modal open={!!preview} onClose={() => setPreview(null)} title="پیش‌نمایش مقاله در سایت" wide>
        {preview ? (
          <article>
            {preview.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.image} alt="" className="aspect-[16/8] w-full rounded-2xl object-cover" />
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <Badge>{preview.category}</Badge>
              <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {preview.date}</span>
              <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {formatNum(preview.readMinutes)} دقیقه مطالعه</span>
              <span>{preview.author}</span>
            </div>
            <h3 className="mt-2 text-xl font-extrabold leading-9">{preview.title}</h3>
            {preview.excerpt ? <p className="mt-2 font-semibold leading-8 text-neutral-600 dark:text-neutral-300">{preview.excerpt}</p> : null}
            <div className="mt-3 space-y-3">
              {preview.body.split(/\n{2,}/).map((p, i) => (
                <p key={i} className="text-sm leading-8 text-neutral-700 dark:text-neutral-300">{p}</p>
              ))}
            </div>
            <p className="mt-5 border-t border-neutral-100 pt-3 text-[11px] text-neutral-400 dark:border-neutral-800">
              این پیش‌نمایش، همان چیزی است که مشتری در صفحه مقاله سایت می‌بیند.
            </p>
          </article>
        ) : null}
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="حذف مقاله"
        description="مقاله انتخاب‌شده حذف می‌شود و از سایت برداشته خواهد شد. این کار قابل بازگشت نیست."
        confirmLabel="حذف مقاله"
        onConfirm={() => {
          if (deleteId) {
            const target = data.articles.find((a) => a.id === deleteId);
            remove("articles", deleteId);
            if (target) log(`حذف مقاله «${target.title}»`, "محتوای سایت");
          }
          setDeleteId(null);
        }}
      />
    </section>
  );
}
