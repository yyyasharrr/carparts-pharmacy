/** ریال صحیح دیتابیس (BigInt) به عدد JSON. مبلغ‌های فروشگاه خیلی کمتر از مرز دقت Number هستند. */
export function rial(value: bigint): number {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new RangeError("مبلغ از محدوده‌ی مجاز بزرگ‌تر است.");
  return n;
}
