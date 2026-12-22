"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  LifeBuoy,
  PackageX,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { useAdminData } from "@/lib/store";
import { formatNum, formatToman, productWholesaleStock } from "@/lib/data";
import { BarChart, Card, PageHeader, StatCard, Badge } from "@/components/ui";

export default function DashboardPage() {
  const { data } = useAdminData();
  const paidSum = (orders: typeof data.orders) =>
    orders
      .filter((o) => o.paymentStatus.includes("پرداخت‌شده"))
      .reduce((s, o) => s + o.total, 0);

  const todayOrders = data.orders.filter((o) => o.createdAt.includes("امروز"));
  const lowStock = data.products.filter((p) => p.status === "فعال" && ((p.stock <= p.lowThreshold && p.stock > 0) || (productWholesaleStock(p) <= p.lowThreshold && productWholesaleStock(p) > 0)));
  const outStock = data.products.filter((p) => p.status === "فعال" && p.stock === 0 && productWholesaleStock(p) === 0);

  const byDay = [
    { label: "امروز", value: paidSum(todayOrders) / 10000000 },
    { label: "دیروز", value: paidSum(data.orders.filter((o) => o.createdAt.includes("دیروز"))) / 10000000 },
    { label: "۲ روز پیش", value: paidSum(data.orders.filter((o) => o.createdAt.includes("۲ روز"))) / 10000000 },
    { label: "۳ روز پیش", value: paidSum(data.orders.filter((o) => o.createdAt.includes("۳ روز"))) / 10000000 },
  ];

  const topProducts = (() => {
    const map = new Map<string, { qty: number; revenue: number }>();
    for (const o of data.orders)
      for (const it of o.items) {
        const cur = map.get(it.name) ?? { qty: 0, revenue: 0 };
        cur.qty += it.qty;
        cur.revenue += it.qty * it.price;
        map.set(it.name, cur);
      }
    return [...map.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  })();
  const topMax = Math.max(...topProducts.map((t) => t.revenue), 1);

  const quick = [
    { href: "/orders", label: "مشاهده سفارش‌های جدید" },
    { href: "/products", label: "افزودن محصول و فیت‌منت" },
    { href: "/returns", label: "بررسی درخواست‌های مرجوعی" },
    { href: "/support", label: "پاسخ به تیکت‌های باز" },
    { href: "/wholesale", label: "بررسی درخواست‌های عمده" },
    { href: "/cms", label: "ویرایش محتوای سایت" },
  ];

  return (
    <section className="space-y-4 sm:space-y-5">
      <PageHeader
        title="نمای کلی فروشگاه"
        description="آمار فروش، سفارش‌ها، موجودی و فعالیت‌های اخیر — محاسبه‌شده از داده‌های فعلی پنل."
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="درآمد پرداخت‌شده (همه سفارش‌ها)" value={formatToman(data.orders.filter((o) => o.paymentStatus.includes("پرداخت‌شده")).reduce((s, o) => s + o.total, 0))} icon={Wallet} />
        <StatCard label="سفارش‌های جدید" value={formatNum(data.orders.filter((o) => o.status === "جدید").length)} icon={ShoppingCart} />
        <StatCard label="در انتظار پرداخت" value={formatNum(data.orders.filter((o) => o.status === "در انتظار پرداخت").length)} icon={Wallet} />
        <StatCard label="در حال پردازش" value={formatNum(data.orders.filter((o) => o.status === "آماده پردازش").length)} icon={TrendingUp} />
        <StatCard label="ارسال‌شده" value={formatNum(data.orders.filter((o) => o.status === "ارسال‌شده").length)} icon={Truck} />
        <StatCard label="محصولات کم‌موجودی" value={formatNum(lowStock.length)} sub={lowStock[0]?.name} icon={AlertTriangle} />
        <StatCard label="محصولات ناموجود" value={formatNum(outStock.length)} sub={outStock[0]?.name} icon={PackageX} />
        <StatCard label="مشتریان" value={formatNum(data.customers.length)} icon={Users} />
        <StatCard label="مرجوعی‌های باز" value={formatNum(data.returns.filter((r) => ["جدید", "در انتظار بررسی"].includes(r.status)).length)} icon={RotateCcw} />
        <StatCard label="تیکت‌های باز" value={formatNum(data.tickets.filter((t) => t.status !== "بسته‌شده").length)} icon={LifeBuoy} />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">روند فروش پرداخت‌شده</h3>
            <Badge>میلیون تومان</Badge>
          </div>
          <BarChart data={byDay} />
        </Card>
        <Card className="p-4 sm:p-5">
          <h3 className="font-bold">دسترسی سریع</h3>
          <ul className="mt-3 space-y-1">
            {quick.map((a) => (
              <li key={a.href}>
                <Link href={a.href} className="flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800">
                  {a.label}
                  <ArrowLeft className="h-4 w-4 shrink-0 text-neutral-400" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <h3 className="font-bold">پرفروش‌ترین محصولات</h3>
          <ul className="mt-4 space-y-3">
            {topProducts.map((t) => (
              <li key={t.name}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{t.name}</span>
                  <span className="shrink-0 text-neutral-500">{formatToman(t.revenue)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(t.revenue / topMax) * 100}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-neutral-400">فروش: {formatNum(t.qty)} عدد</p>
              </li>
            ))}
            {topProducts.length === 0 && <p className="text-sm text-neutral-400">هنوز فروشی ثبت نشده است.</p>}
          </ul>
        </Card>

        <Card className="p-4 sm:p-5">
          <h3 className="font-bold">فعالیت‌های اخیر</h3>
          <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
            {data.audit.slice(0, 6).map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5"><span className="block truncate text-sm">{a.action}</span>{a.level === "error" ? <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" /> : a.level === "warn" ? <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" /> : null}</span>
                  <span className="block text-xs text-neutral-400">{a.actor} — {a.entity}</span>
                </span>
                <span className="shrink-0 text-[11px] text-neutral-400">{a.time}</span>
              </li>
            ))}
          </ul>
          {lowStock.length > 0 && (
            <Link href="/products" className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {formatNum(lowStock.length)} محصول در آستانه کمبود موجودی است؛ برای بررسی کلیک کنید.
            </Link>
          )}
        </Card>
      </div>
    </section>
  );
}
