"use client";

import { useState } from "react";
import { History, Rocket, RotateCcw, Save } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum } from "@/lib/data";
import { Badge, btnGhost, btnPrimary, Card, EmptyState, Field, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function CmsVersionsPage() {
  const { data, setCms, log } = useAdminData();
  const versions = data.cms.versions;
  const [label, setLabel] = useState("");
  const [compareA, setCompareA] = useState(versions[0]?.id ?? "");
  const [compareB, setCompareB] = useState(versions[1]?.id ?? "");

  const saveDraft = () => {
    const name = label.trim() || `پیش‌نویس ${formatNum(versions.length + 1)}`;
    setCms({ versions: [{ id: nextId("v"), label: name, status: "پیش‌نویس", date: "هم‌اکنون", by: "مدیر کل" }, ...versions] });
    log(`ذخیره پیش‌نویس CMS: «${name}»`, "محتوای سایت");
    setLabel("");
  };

  const publish = (id: string) => {
    setCms({ versions: versions.map((v) => v.id === id ? { ...v, status: "منتشرشده" as const, date: "هم‌اکنون" } : v) });
    log("انتشار نسخه CMS در سایت", "محتوای سایت");
  };

  const rollback = (id: string) => {
    const source = versions.find((v) => v.id === id);
    if (!source) return;
    setCms({
      versions: [
        { id: nextId("v"), label: `بازگردانی به «${source.label}»`, status: "منتشرشده", date: "هم‌اکنون", by: "مدیر کل" },
        ...versions,
      ],
    });
    log(`بازگردانی محتوای سایت به نسخه «${source.label}»`, "محتوای سایت");
  };

  const versionById = (id: string) => versions.find((v) => v.id === id);

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader title="مدیریت نسخه‌های محتوای سایت" description="تغییرات CMS ابتدا در پیش‌نویس ذخیره می‌شوند؛ انتشار، سایت را روی آن نسخه می‌برد و نسخه قبلی برای مقایسه و بازگردانی در تاریخچه می‌ماند." />

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-56 flex-1">
          <Field label="نام پیش‌نویس جدید">
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="مثلاً: پیش‌نویس کمپین تابستان" onKeyDown={(e) => e.key === "Enter" && saveDraft()} />
          </Field>
        </div>
        <button className={btnPrimary} onClick={saveDraft}><Save className="h-4 w-4" /> ذخیره وضعیت فعلی به‌عنوان پیش‌نویس</button>
      </Card>

      {versions.length === 0 ? <EmptyState text="هنوز نسخه‌ای ثبت نشده است." /> : (
        <div className="space-y-2">
          {versions.map((v) => (
            <Card key={v.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"><History className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{v.label}</span>
                <span className="block text-xs text-neutral-400">{v.date} — توسط {v.by}</span>
              </span>
              <Badge>{v.status}</Badge>
              {v.status === "پیش‌نویس" && (
                <button className={btnPrimary} onClick={() => publish(v.id)}><Rocket className="h-4 w-4" /> انتشار در سایت</button>
              )}
              {v.status === "منتشرشده" && (
                <button className={btnGhost} onClick={() => rollback(v.id)}><RotateCcw className="h-4 w-4" /> بازگردانی به این نسخه</button>
              )}
            </Card>
          ))}
        </div>
      )}

      <Card className="space-y-3 p-4 sm:p-5">
        <h3 className="font-bold">مقایسه دو نسخه</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نسخه اول">
            <select className={inputCls} value={compareA} onChange={(e) => setCompareA(e.target.value)}>
              {versions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </Field>
          <Field label="نسخه دوم">
            <select className={inputCls} value={compareB} onChange={(e) => setCompareB(e.target.value)}>
              {versions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          {[versionById(compareA), versionById(compareB)].map((v, i) => (
            <div key={v?.id ?? i} className="rounded-xl bg-neutral-50 p-3.5 dark:bg-neutral-800">
              <p className="font-bold">{i === 0 ? "نسخه اول" : "نسخه دوم"}: {v?.label ?? "—"}</p>
              <p className="mt-1 text-neutral-500">وضعیت: {v?.status ?? "—"} — زمان: {v?.date ?? "—"} — توسط: {v?.by ?? "—"}</p>
              <p className="mt-1 text-neutral-400">تفکیک دقیق تغییرات هر سکشن (هیرو، بنر، متن و ظاهر) پس از اتصال API نسخه‌ها با اسنپ‌شات کامل محتوای هر نسخه نمایش داده می‌شود؛ در حال حاضر مقایسه بر اساس فراداده نسخه‌هاست.</p>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
