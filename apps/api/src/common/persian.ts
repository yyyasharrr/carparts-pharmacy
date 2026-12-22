const DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** ارقام فارسی و عربی به لاتین */
export function toLatinDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = DIGITS.indexOf(d);
    return String(fa >= 0 ? fa : ARABIC_DIGITS.indexOf(d));
  });
}

// حرف‌های هم‌صدا یک شکل می‌گیرند تا «صبا/سبا» و «تسمه/طسمه» یکی دیده شوند.
const PHONETIC: Record<string, string> = {
  ا: "a", آ: "a", أ: "a", إ: "a", ٱ: "a", ع: "a", ء: "", ب: "b", پ: "p", ت: "t", ط: "t",
  ث: "s", س: "s", ص: "s", ج: "j", چ: "ch", ح: "h", ه: "h", ة: "h", ۀ: "h", خ: "kh", د: "d",
  ذ: "z", ز: "z", ض: "z", ظ: "z", ژ: "z", ر: "r", ش: "sh", ف: "f", ق: "q", غ: "q",
  ک: "k", ك: "k", گ: "g", ل: "l", م: "m", ن: "n", و: "v", ؤ: "v", ی: "i", ي: "i", ى: "i", ئ: "i",
};

/**
 * شکل جست‌وجوپذیر متن: فقط حرف و رقم لاتین با یک فاصله.
 * نقطه، خط تیره و ممیز داخل کدها حذف می‌شوند، پس «4253.34»، «۴۲۵۳-۳۴» و «425334» یکی هستند.
 * خروجی ASCII است تا ایندکس trigram مستقل از locale دیتابیس کار کند.
 */
export function toSearchText(input: string): string {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/(?<=[\p{L}\p{N}])[-./_](?=[\p{L}\p{N}])/gu, "")
    .replace(/[\u0600-\u06FF]/g, (ch) => PHONETIC[ch] ?? " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** نامک آدرس: حرف و رقم (فارسی یا لاتین) با خط تیره */
export function toSlug(input: string): string {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** شماره تلفن ایران به شکل 0XXXXXXXXXX؛ در صورت نامعتبر بودن null */
export function normalizePhone(input: string): string | null {
  const digits = toLatinDigits(input).replace(/[^\d+]/g, "").replace(/^(\+98|0098|98)(?=\d{10}$)/, "0");
  return /^0\d{10}$/.test(digits) ? digits : null;
}

const jalaliParts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** تاریخ شمسی تهران به شکل «1405/10/01»؛ مقایسه رشته‌ای آن ترتیب زمانی درست می‌دهد. */
export function toJalali(date: Date): string {
  const parts = Object.fromEntries(jalaliParts.formatToParts(date).map((p) => [p.type, p.value]));
  return `${parts.year}/${parts.month}/${parts.day}`;
}
