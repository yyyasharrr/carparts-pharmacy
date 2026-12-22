export interface AdminSection {
  num: string;
  href: string;
  label: string;
}

export const ADMIN_SECTIONS: AdminSection[] = [
  { num: "01", href: "/", label: "نمای کلی" },
  { num: "02", href: "/products", label: "محصولات و موجودی" },
  { num: "03", href: "/orders", label: "سفارش‌ها و ارسال" },
  { num: "04", href: "/returns", label: "مرجوعی و گارانتی" },
  { num: "05", href: "/support", label: "پشتیبانی" },
  { num: "06", href: "/customers", label: "مشتریان" },
  { num: "07", href: "/wholesale", label: "همکاری عمده" },
  { num: "08", href: "/finance", label: "مالی و فاکتورها" },
  { num: "09", href: "/cms", label: "محتوای سایت" },
  { num: "10", href: "/settings", label: "تنظیمات و دسترسی‌ها" },
];

export function sectionForPath(pathname: string): AdminSection {
  return (
    ADMIN_SECTIONS.find((s) =>
      s.href === "/" ? pathname === "/" : pathname.startsWith(s.href),
    ) ?? ADMIN_SECTIONS[0]
  );
}
