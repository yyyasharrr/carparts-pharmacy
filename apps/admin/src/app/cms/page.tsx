"use client";

import Link from "next/link";
import { ArrowLeft, History, LayoutTemplate, Megaphone, Palette, RectangleHorizontal, Type, CircleHelp } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { formatNum } from "@/lib/data";
import { Badge, Card, PageHeader } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

export default function CmsOverviewPage() {
  const { data } = useAdminData();
  const published = data.cms.versions.find((v) => v.status === "منتشرشده");
  const cards = [
    { href: "/cms/hero", title: "استودیوی هیرو", desc: `${formatNum(data.cms.heroSlides.filter((s) => s.active).length)} اسلاید فعال`, icon: LayoutTemplate },
    { href: "/cms/banners", title: "مدیریت بنرها", desc: `${formatNum(data.cms.banners.filter((b) => b.active).length)} بنر فعال`, icon: RectangleHorizontal },
    { href: "/cms/announcement", title: "نوار تبلیغاتی هدر", desc: `${formatNum(data.cms.announcements.filter((a) => a.active).length)} پیام فعال`, icon: Megaphone },
    { href: "/cms/homepage", title: "چیدمان صفحه اصلی", desc: `${formatNum(data.cms.homepageSections.filter((s) => s.enabled).length)} سکشن فعال`, icon: LayoutTemplate },
    { href: "/cms/texts", title: "متن‌های سایت", desc: "هدر، فوتر، درباره ما و تماس", icon: Type },
    { href: "/cms/faq", title: "پرسش‌های متداول", desc: `${formatNum(data.cms.faqs.filter((f) => f.active).length)} سؤال فعال`, icon: CircleHelp },
    { href: "/cms/theme", title: "رنگ و ظاهر", desc: "رنگ‌های مجاز و پیش‌نمایش زنده", icon: Palette },
    { href: "/cms/versions", title: "مدیریت نسخه‌ها", desc: published ? `منتشرشده: ${published.label}` : "نسخه منتشرشده‌ای نیست", icon: History },
  ];

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader
        title="مدیریت محتوای سایت (CMS Studio)"
        description="ویرایشگر کنترل‌شده: فقط محتوای از پیش تعریف‌شده تغییر می‌کند؛ ساخت سکشن دلخواه و ویرایش HTML/CSS وجود ندارد. همه تغییرات ابتدا پیش‌نویس می‌شوند و با انتشار، نسخه قبلی در تاریخچه می‌ماند."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="block">
            <Card className="h-full p-4 transition hover:border-emerald-500">
              <c.icon className="h-6 w-6 text-emerald-600" />
              <p className="mt-3 font-bold">{c.title}</p>
              <p className="mt-1 flex items-center justify-between gap-2 text-sm text-neutral-500">
                <span className="min-w-0 truncate">{c.desc}</span>
                <ArrowLeft className="h-4 w-4 shrink-0" />
              </p>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="font-bold">نسخه منتشرشده فعلی سایت</p>
          <p className="mt-1 text-sm text-neutral-500">{published ? `${published.label} — ${published.date} — توسط ${published.by}` : "—"}</p>
        </div>
        <Badge>{published ? "در حال نمایش به مشتریان" : "بدون نسخه منتشرشده"}</Badge>
      </Card>
    </section>
  );
}
