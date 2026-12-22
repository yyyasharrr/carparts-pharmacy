// جستجوی هوشمند فارسی با تحمل غلط املایی:
// - یکسان‌سازی ی/ك عربی، آ/ا، ؤ/و، ئ/ی، ة/ه و ارقام عربی/فارسی
// - حذف اعراب و کشیدگی، بی‌اثر کردن فاصله و نیم‌فاصله
// - برابر گرفتن حروف هم‌آوا (س/ص/ث/ز/ذ/ض/ظ، ت/ط، ه/ح، ق/غ، ع/ا)
// - تطبیق توکنی با فاصله ویرایشی (Damerau-Levenshtein) برای اشتباه تایپی یک‌دوحرفی

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function normalizeFa(input: string): string {
  let s = (input ?? "").toLowerCase();
  s = s
    .replace(/[٠-٩]/g, (c) => String(AR_DIGITS.indexOf(c)))
    .replace(/[۰-۹]/g, (c) => String(FA_DIGITS.indexOf(c)))
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/ـ/g, "")
    .replace(/[\u200C\u200D]/g, " ")
    .replace(/[^0-9a-z\u0600-\u06FF]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

/** کلید مقایسه با برابر گرفتن حروف هم‌آوای رایج در غلط‌های املایی فارسی */
export function fuzzyKey(input: string): string {
  return normalizeFa(input)
    .replace(/[صثزذضظ]/g, "س")
    .replace(/ط/g, "ت")
    .replace(/ح/g, "ه")
    .replace(/غ/g, "ق")
    .replace(/[عء]/g, "ا");
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // جابه‌جایی دو حرف مجاور
      }
    }
  }
  return d[m][n];
}

function tokenMatches(qTok: string, tTok: string): boolean {
  if (qTok === tTok) return true;
  if (tTok.startsWith(qTok) || qTok.startsWith(tTok)) return Math.min(qTok.length, tTok.length) >= 2;
  const maxLen = Math.max(qTok.length, tTok.length);
  const allowed = maxLen >= 7 ? 2 : qTok.length >= 3 ? 1 : 0;
  if (allowed === 0) return false;
  return editDistance(qTok, tTok) <= allowed;
}

/** آیا متن، کوئری را با تحمل غلط املایی شامل می‌شود؟ */
export function fuzzyMatch(query: string, text: string): boolean {
  const q = normalizeFa(query);
  if (!q) return true;
  const t = normalizeFa(text);
  if (t.includes(q)) return true;
  if (t.replace(/ /g, "").includes(q.replace(/ /g, ""))) return true;

  const qk = fuzzyKey(query);
  const tk = fuzzyKey(text);
  if (tk.includes(qk)) return true;
  if (tk.replace(/ /g, "").includes(qk.replace(/ /g, ""))) return true;

  const tTokens = tk.split(" ").filter(Boolean);
  const qTokens = qk.split(" ").filter(Boolean);
  if (qTokens.length === 0) return true;
  return qTokens.every((qt) => tTokens.some((tt) => tokenMatches(qt, tt)));
}

/** امتیاز رتبه‌بندی نتایج: تطبیق دقیق بالاتر از تطبیق با غلط املایی */
export function fuzzyScore(query: string, text: string): number {
  if (!fuzzyMatch(query, text)) return -1;
  const q = normalizeFa(query);
  const t = normalizeFa(text);
  if (t === q) return 100;
  const idx = t.indexOf(q);
  if (idx >= 0) return 90 - Math.min(40, idx);
  const qk = fuzzyKey(query);
  const tk = fuzzyKey(text);
  if (tk.includes(qk)) return 70;
  return 40;
}
