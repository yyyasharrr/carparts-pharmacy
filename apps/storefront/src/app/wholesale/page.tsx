"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, CheckCircle2, FileText, Handshake, ShieldCheck, Truck } from "lucide-react";
import { apiClient } from "../../lib/api";
import { toLatinDigits } from "../../lib/format";

const phoneSchema = z
  .string()
  .transform((v) => toLatinDigits(v).replace(/[^0-9]/g, ""))
  .pipe(z.string().regex(/^0\d{10}$/, "شماره تماس باید ۱۱ رقم باشد و با ۰ شروع شود"));

const schema = z.object({
  businessName: z.string().trim().min(2, "نام تعمیرگاه یا فروشگاه را بنویسید"),
  ownerName: z.string().trim().min(2, "نام و نام خانوادگی را بنویسید"),
  phone: phoneSchema,
  city: z.string().trim().min(2, "شهر را بنویسید"),
});

type FormValues = z.infer<typeof schema>;

export default function WholesalePage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError("");
    try {
      await apiClient("/v1/wholesale-applications", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSent(true);
      reset();
    } catch (e) {
      setServerError(e instanceof Error ? e.message : "ثبت درخواست ناموفق بود.");
    }
  };

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-neutral-700 dark:bg-neutral-800";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1fr_440px]">
        <section>
          <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
            <Handshake className="h-4 w-4" /> همکاری عمده (B2B)
          </p>
          <h1 className="mt-4 text-3xl font-black leading-snug sm:text-4xl">قیمت عمده با یک ورود، بدون فروش نسیه</h1>
          <p className="mt-3 max-w-2xl leading-8 text-neutral-600 dark:text-neutral-300">
            تعمیرگاه‌ها، فروشگاه‌های قطعه و ناوگان‌ها می‌توانند درخواست همکاری ثبت کنند. پس از بررسی مدارک، حساب عمده فعال می‌شود و قیمت‌های عمده و واحدهای فروش بسته‌ای (بسته، کارتن و…) برای شما نمایش داده خواهد شد. پرداخت همه سفارش‌های عمده پیش از ارسال انجام می‌شود.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: FileText, title: "بررسی مدارک", text: "جواز کسب یا مدارک محل فعالیت در پنل بررسی می‌شود." },
              { icon: ShieldCheck, title: "پرداخت پیش از ارسال", text: "پرداخت آنلاین یا حواله بانکی؛ بدون اعتبار و نسیه." },
              { icon: Truck, title: "ارسال بین‌شهری", text: "ارسال با باربری و تیپاکس به سراسر کشور." },
            ].map((c) => (
              <div key={c.title} className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <c.icon className="h-7 w-7 text-emerald-700 dark:text-emerald-400" />
                <h2 className="mt-3 font-extrabold">{c.title}</h2>
                <p className="mt-1 text-sm leading-6 text-neutral-500 dark:text-neutral-400">{c.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-3xl bg-neutral-950 p-6 text-white sm:p-7">
            <h2 className="flex items-center gap-2 text-xl font-black">
              <Building2 className="h-6 w-6 text-amber-400" /> شرایط همکاری
            </h2>
            <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-7 text-white/75">
              <li>ثبت درخواست با شماره تماس معتبر؛ درخواست تکراری با همان شماره دوباره ثبت نمی‌شود.</li>
              <li>پس از تأیید، تخفیف پایه حساب عمده در پنل مدیریت تعیین و در حساب شما اعمال می‌شود.</li>
              <li>قیمت و موجودی عمده هر واحد فروش جدا از خرده محاسبه می‌شود؛ موجودی بسته و کارتن از انبار خوانده می‌شود.</li>
            </ul>
          </div>
        </section>

        <section className="h-fit rounded-[1.75rem] border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 lg:sticky lg:top-40">
          {sent ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
              <h2 className="mt-4 text-xl font-black">درخواست شما ثبت شد</h2>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-7 text-neutral-500">
                کارشناسان ما پس از بررسی، برای تکمیل مدارک با شما تماس می‌گیرند. نتیجه بررسی در پنل همکاری عمده ثبت می‌شود.
              </p>
              <button
                onClick={() => setSent(false)}
                className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                ثبت درخواست دیگر
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <h2 className="text-xl font-black">ثبت درخواست همکاری عمده</h2>
              <p className="mt-1 text-sm leading-6 text-neutral-500">اطلاعات تماس کافی است؛ مدارک پس از تماس کارشناس دریافت می‌شود.</p>

              <label className="mt-5 block text-sm font-bold">
                نام تعمیرگاه یا فروشگاه *
                <input {...register("businessName")} className={inputCls} placeholder="تعمیرگاه حسینی" />
                {errors.businessName ? <span className="mt-1 block text-xs font-medium text-red-600">{errors.businessName.message}</span> : null}
              </label>
              <label className="mt-4 block text-sm font-bold">
                نام و نام خانوادگی *
                <input {...register("ownerName")} className={inputCls} placeholder="علی حسینی" />
                {errors.ownerName ? <span className="mt-1 block text-xs font-medium text-red-600">{errors.ownerName.message}</span> : null}
              </label>
              <label className="mt-4 block text-sm font-bold">
                شماره تماس *
                <input {...register("phone")} className={inputCls} dir="ltr" inputMode="tel" placeholder="09123456789" />
                {errors.phone ? <span className="mt-1 block text-xs font-medium text-red-600">{errors.phone.message}</span> : null}
              </label>
              <label className="mt-4 block text-sm font-bold">
                شهر *
                <input {...register("city")} className={inputCls} placeholder="تهران" />
                {errors.city ? <span className="mt-1 block text-xs font-medium text-red-600">{errors.city.message}</span> : null}
              </label>

              {serverError ? <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{serverError}</p> : null}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? "در حال ثبت…" : "ثبت درخواست همکاری"}
              </button>
              <p className="mt-3 text-center text-[11px] leading-5 text-neutral-400">
                با ثبت فرم، درخواست در پنل مدیریت بخش «همکاری عمده» قرار می‌گیرد.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
