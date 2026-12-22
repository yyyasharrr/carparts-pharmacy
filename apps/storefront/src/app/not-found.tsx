import Link from "next/link";
import { Car } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <Car className="mx-auto h-14 w-14 text-neutral-300" />
      <h1 className="mt-4 text-2xl font-black">این صفحه پیدا نشد</h1>
      <p className="mt-2 text-sm leading-6 text-neutral-400">قطعه یا صفحه موردنظر وجود ندارد یا از کاتالوگ حذف شده است.</p>
      <Link href="/" className="mt-6 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white hover:bg-emerald-700">
        برگشت به صفحه اصلی
      </Link>
    </div>
  );
}
