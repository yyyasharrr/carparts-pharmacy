"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Car, Minus, Plus, ShoppingCart, Trash2, Truck } from "lucide-react";
import { apiClient, type CartDto } from "../../lib/api";
import { formatNum, formatToman } from "../../lib/format";
import { notifyCartChanged } from "../../lib/garage";

export default function CartPage() {
  const [cart, setCart] = useState<CartDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiClient<CartDto>("/v1/cart");
      setCart(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "سبد خرید خوانده نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    apiClient<CartDto>("/v1/cart")
      .then((data) => {
        if (alive) setCart(data);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : "سبد خرید خوانده نشد.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const patchQty = async (id: string, quantity: number) => {
    setBusyId(id);
    setError("");
    try {
      const data = await apiClient<CartDto>(`/v1/cart/items/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
      notifyCartChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "به‌روزرسانی سبد ناموفق بود.");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      const data = await apiClient<CartDto>(`/v1/cart/items/${id}`, { method: "DELETE" });
      setCart(data);
      notifyCartChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف از سبد ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  };

  const threshold = cart?.freeShippingThreshold ?? 0;
  const progress = threshold > 0 && cart ? Math.min(100, Math.round((cart.subtotal / threshold) * 100)) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-black sm:text-3xl">
        <ShoppingCart className="h-7 w-7 text-emerald-700 dark:text-emerald-400" /> سبد خرید
      </h1>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        سبد شما روی سرور نگه‌داری می‌شود و قیمت/موجودی هر ردیف لحظه‌ای از کاتالوگ خوانده می‌شود.
      </p>

      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{error}</p> : null}

      {loading ? (
        <p className="py-16 text-center text-sm text-neutral-400">در حال خواندن سبد…</p>
      ) : !cart || cart.lines.length === 0 ? (
        <div className="mt-8 rounded-[2rem] border border-dashed border-neutral-300 bg-white px-6 py-16 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <ShoppingCart className="mx-auto h-12 w-12 text-neutral-300" />
          <p className="mt-3 text-lg font-extrabold">سبد شما خالی است</p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-neutral-400">
            از صفحه محصولات قطعه موردنیاز را انتخاب کنید؛ اگر خودرو را مشخص کرده باشید، قطعه‌های سازگار برایتان برجسته می‌شوند.
          </p>
          <Link href="/products" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700">
            مشاهده محصولات <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {cart.lines.map((line) => (
              <article key={line.id} className="flex gap-4 rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <Link href={`/products/${encodeURIComponent(line.productSlug)}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-neutral-50 dark:bg-neutral-800">
                  {line.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={line.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-emerald-700 dark:text-emerald-400">
                      <Car className="h-8 w-8 opacity-60" />
                    </span>
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${encodeURIComponent(line.productSlug)}`} className="font-extrabold leading-6 hover:text-emerald-700 dark:hover:text-emerald-400">
                    {line.productName}
                  </Link>
                  <p className="text-xs text-neutral-400">
                    {line.brandName} — {line.unitName}
                    {line.perUnit > 1 ? ` (${formatNum(line.perUnit)} عددی)` : ""}
                  </p>
                  {line.issue === "OUT_OF_STOCK" ? (
                    <p className="mt-1 text-xs font-bold text-red-600">ناموجود شده و در جمع سبد حساب نمی‌شود.</p>
                  ) : line.issue === "NOT_ENOUGH_STOCK" ? (
                    <p className="mt-1 text-xs font-bold text-amber-600">موجودی کمتر از تعداد درخواستی است؛ حداکثر {formatNum(line.maxQuantity)} عدد.</p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center rounded-xl border border-neutral-200 dark:border-neutral-700">
                      <button
                        onClick={() => void patchQty(line.id, Math.max(1, line.quantity - 1))}
                        disabled={busyId === line.id || line.quantity <= 1}
                        className="px-3 py-2 hover:text-emerald-700 disabled:opacity-40"
                        aria-label="کاهش تعداد"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-9 text-center text-sm font-extrabold">{formatNum(line.quantity)}</span>
                      <button
                        onClick={() => void patchQty(line.id, Math.min(line.maxQuantity || line.quantity + 1, line.quantity + 1))}
                        disabled={busyId === line.id || line.quantity >= Math.max(1, line.maxQuantity)}
                        className="px-3 py-2 hover:text-emerald-700 disabled:opacity-40"
                        aria-label="افزایش تعداد"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="text-left">
                      <p className="font-extrabold">{formatToman(line.lineTotal)}</p>
                      <p className="text-[11px] text-neutral-400">هر واحد: {formatToman(line.unitPrice)}</p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => void remove(line.id)}
                  disabled={busyId === line.id}
                  className="self-start rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-40 dark:hover:bg-red-900/20"
                  aria-label="حذف از سبد"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </article>
            ))}
          </div>

          <aside className="h-fit rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 lg:sticky lg:top-40">
            <h2 className="font-extrabold">جمع سبد</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">تعداد اقلام</span>
                <span className="font-bold">{formatNum(cart.itemCount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">جمع قطعه‌ها</span>
                <span className="font-bold">{formatToman(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span>هزینه ارسال</span>
                <span>در مرحله بعد</span>
              </div>
            </div>
            {threshold > 0 ? (
              <div className="mt-5 rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-900/25">
                <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  <Truck className="h-4 w-4" />
                  {cart.subtotal >= threshold
                    ? "سفارش شما مشمول ارسال رایگان است."
                    : `${formatToman(threshold - cart.subtotal)} تا ارسال رایگان فاصله دارید.`}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white dark:bg-neutral-800">
                  <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : null}
            <button disabled className="mt-5 w-full cursor-not-allowed rounded-xl bg-neutral-200 py-3 font-extrabold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              پرداخت آنلاین به‌زودی فعال می‌شود
            </button>
            <p className="mt-3 text-[11px] leading-5 text-neutral-400">
              درگاه پرداخت هنوز به فروشگاه وصل نشده است؛ سبد خرید ذخیره می‌شود اما سفارش نهایی ثبت نمی‌شود تا از ایجاد سفارش پرداخت‌نشده جعلی جلوگیری شود.
            </p>
            <Link href="/products" className="mt-4 flex items-center justify-center gap-1 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400">
              ادامه خرید <ArrowLeft className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
