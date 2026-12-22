export function formatNum(n: number): string {
  return n.toLocaleString("fa-IR");
}

/** مبلغ ریالی API به تومان نمایشی */
export function formatToman(rial: number): string {
  return `${Math.round(rial / 10).toLocaleString("fa-IR")} تومان`;
}

export function digitsFa(s: string): string {
  return s.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}

export function toLatinDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = "۰۱۲۳۴۵۶۷۸۹".indexOf(d);
    return String(fa >= 0 ? fa : "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  });
}
