"use client";

import { Tabs } from "@/components/ui";

export const CMS_TABS = [
  { href: "/cms", label: "نمای کلی CMS" },
  { href: "/cms/hero", label: "استودیوی هیرو" },
  { href: "/cms/banners", label: "بنرها" },
  { href: "/cms/announcement", label: "نوار اطلاع‌رسانی" },
  { href: "/cms/homepage", label: "چیدمان صفحه اصلی" },
  { href: "/cms/texts", label: "متن‌های سایت" },
  { href: "/cms/faq", label: "پرسش‌های متداول" },
  { href: "/cms/articles", label: "مقالات" },
  { href: "/cms/diagnostics", label: "عیب‌یابی هوشمند" },
  { href: "/cms/compare", label: "مقایسه خودروها" },
  { href: "/cms/theme", label: "رنگ و ظاهر" },
  { href: "/cms/versions", label: "نسخه‌ها" },
];

export function CmsTabs() {
  return <Tabs tabs={CMS_TABS} />;
}
