"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { btnPrimary, Card, Field, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function CmsTextsPage() {
  const { data, hydrated, setCms, log } = useAdminData();
  const [form, setForm] = useState(data.cms.texts);
  const [saved, setSaved] = useState(false);

  const [textsSource, setTextsSource] = useState(data.cms.texts);
  if (data.cms.texts !== textsSource) {
    setTextsSource(data.cms.texts);
    if (hydrated) setForm(data.cms.texts);
  }

  const save = () => {
    setCms({ texts: form });
    log("ذخیره متن‌های سایت (پیش‌نویس CMS)", "محتوای سایت");
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="مدیریت متن‌های سایت" description="متن‌های ثابت هدر، فوتر و صفحات؛ اطلاعات تماس از تنظیمات فروشگاه تغذیه می‌شود تا یک منبع واحد داشته باشیم." />

      <Card className="space-y-3 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نام فروشگاه"><input className={inputCls} value={form.storeName} onChange={set("storeName")} /></Field>
          <Field label="شماره تماس"><input className={inputCls} value={form.phone} onChange={set("phone")} /></Field>
          <Field label="ایمیل"><input className={inputCls} dir="ltr" value={form.email} onChange={set("email")} /></Field>
          <Field label="آدرس فروشگاه"><input className={inputCls} value={form.address} onChange={set("address")} /></Field>
        </div>
        <Field label="متن صفحه «درباره ما»"><textarea className={inputCls} rows={4} value={form.about} onChange={set("about")} /></Field>
        <Field label="متن راهنمای صفحه «تماس با ما»"><textarea className={inputCls} rows={2} value={form.contactText} onChange={set("contactText")} /></Field>
        <Field label="متن فوتر و حقوق"><textarea className={inputCls} rows={2} value={form.footer} onChange={set("footer")} /></Field>
        <div className="flex flex-wrap items-center gap-3">
          <button className={btnPrimary} onClick={save}><Save className="h-4 w-4" /> ذخیره در پیش‌نویس CMS</button>
          {saved && <span className="text-sm font-medium text-emerald-600">در پیش‌نویس ذخیره شد؛ برای نمایش به مشتری باید از بخش «نسخه‌ها» منتشر شود.</span>}
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <h3 className="font-bold">پیش‌نمایش فوتر سایت</h3>
        <div className="mt-3 rounded-2xl bg-neutral-900 px-4 py-5 text-center text-white">
          <p className="font-extrabold">{form.storeName}</p>
          <p className="mt-1 text-sm text-neutral-300">{form.phone} — {form.address}</p>
          <p className="mt-2 text-xs leading-6 text-neutral-400">{form.footer}</p>
        </div>
      </Card>
    </section>
  );
}
