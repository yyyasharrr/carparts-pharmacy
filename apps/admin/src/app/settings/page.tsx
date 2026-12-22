"use client";
import { fuzzyMatch } from "@/lib/search";

import { useMemo, useState } from "react";
import { AlertTriangle, Ban, CalendarDays, CheckCircle2, Download, Laptop, Plus, RefreshCw, ScrollText, Server, ShieldCheck, XCircle } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum } from "@/lib/data";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";

type Tab = "staff" | "roles" | "store" | "integrations" | "security" | "audit";

const ROLES = ["مدیر فروش و سفارش", "انباردار", "پشتیبان", "حسابدار", "مدیر محتوا"];
const LEVEL_CLS: Record<string, string> = {
  info: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  warn: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  error: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
};
const LEVEL_LABEL: Record<string, string> = { info: "اطلاع", warn: "هشدار", error: "خطا" };
function fmtLogDate(ts: number) { return new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(ts)); }
function fmtLogTime(ts: number) { return new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date(ts)); }

const MODULES = ["نمای کلی", "محصولات و موجودی", "سفارش‌ها و ارسال", "مرجوعی و گارانتی", "پشتیبانی", "مشتریان", "همکاری عمده", "مالی و فاکتورها", "محتوای سایت", "تنظیمات و دسترسی‌ها"];

const INITIAL_PERMS: Record<string, Record<string, boolean>> = {
  "مدیر فروش و سفارش": { "نمای کلی": true, "محصولات و موجودی": true, "سفارش‌ها و ارسال": true, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": true, "همکاری عمده": true, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
  "انباردار": { "نمای کلی": true, "محصولات و موجودی": true, "سفارش‌ها و ارسال": true, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": false, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
  "پشتیبان": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": true, "پشتیبانی": true, "مشتریان": true, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
  "حسابدار": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": true, "پشتیبانی": false, "مشتریان": true, "همکاری عمده": true, "مالی و فاکتورها": true, "محتوای سایت": false, "تنظیمات و دسترسی‌ها": false },
  "مدیر محتوا": { "نمای کلی": true, "محصولات و موجودی": false, "سفارش‌ها و ارسال": false, "مرجوعی و گارانتی": false, "پشتیبانی": false, "مشتریان": false, "همکاری عمده": false, "مالی و فاکتورها": false, "محتوای سایت": true, "تنظیمات و دسترسی‌ها": false },
};

export default function SettingsPage() {
  const { data, add, update, log, setStore, setCms, setPermissions, resetData } = useAdminData();
  const [tab, setTab] = useState<Tab>("staff");
  const [addOpen, setAddOpen] = useState(false);
  const [staffForm, setStaffForm] = useState({ name: "", phone: "", role: "پشتیبان" });
  const [perms, setPerms] = useState<Record<string, Record<string, boolean>>>(() => data.permissions && Object.keys(data.permissions).length ? data.permissions : INITIAL_PERMS);
  const [storeForm, setStoreForm] = useState(data.store);
  // داده از API پس از mount می‌رسد؛ وقتی آبجکت جدید آمد، فرم‌ها را با آن هم‌گام کن
  const [permsSource, setPermsSource] = useState(data.permissions);
  if (data.permissions && data.permissions !== permsSource) {
    setPermsSource(data.permissions);
    setPerms(data.permissions);
  }
  const [storeSource, setStoreSource] = useState(data.store);
  if (data.store !== storeSource) {
    setStoreSource(data.store);
    setStoreForm(data.store);
  }
  const [testingId, setTestingId] = useState<string | null>(null);
  const [sessions, setSessions] = useState([
    { id: "ss1", device: "مرورگر کروم — ویندوز (این نشست)", ip: "185.51.200.14", time: "امروز ۰۸:۰۰", current: true },
    { id: "ss2", device: "مرورگر سافاری — آیفون مدیر فروش", ip: "5.212.44.90", time: "امروز ۰۹:۱۲", current: false },
    { id: "ss3", device: "مرورگر اج — لپ‌تاپ انبار", ip: "5.212.44.91", time: "دیروز ۱۷:۴۰", current: false },
  ]);
  const [auditQuery, setAuditQuery] = useState("");
  const [auditEntity, setAuditEntity] = useState("همه");
  const [auditLevel, setAuditLevel] = useState("همه");
  const [auditSource, setAuditSource] = useState("همه");
  const [resetOpen, setResetOpen] = useState(false);

  const me = data.staff.find((s) => s.id === "s1");
  const auditFiltered = data.audit.filter((a) =>
    (auditEntity === "همه" || a.entity === auditEntity) &&
    (auditLevel === "همه" || (a.level ?? "info") === auditLevel) &&
    (auditSource === "همه" || (auditSource === "سیستم" ? a.actor === "سیستم" : a.actor !== "سیستم")) &&
    (!auditQuery.trim() || fuzzyMatch(auditQuery, `${a.action} ${a.actor} ${a.entity} ${a.details ?? ""}`)),
  );
  const exportAuditCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      ["زمان", "انجام‌دهنده", "رویداد", "بخش", "سطح", "IP", "دستگاه", "توضیحات"],
      ...auditFiltered.map((a) => [a.ts ? `${fmtLogDate(a.ts)} ${fmtLogTime(a.ts)}` : a.time, a.actor, a.action, a.entity, LEVEL_LABEL[a.level ?? "info"], a.ip ?? "", a.device ?? "", a.details ?? ""]),
    ];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "system-log.csv";
    link.click();
    URL.revokeObjectURL(url);
    log(`دریافت خروجی CSV سیستم لاگ (${formatNum(auditFiltered.length)} رکورد)`, "امنیت");
  };
  const auditEntities = useMemo(() => [...new Set(data.audit.map((a) => a.entity))], [data.audit]);

  const saveStaff = () => {
    if (!staffForm.name.trim() || !staffForm.phone.trim()) return;
    add("staff", { id: nextId("s"), ...staffForm, status: "فعال", lastLogin: "هنوز وارد نشده", totp: false } as unknown as Record<string, unknown>);
    log(`افزودن نیروی جدید «${staffForm.name.trim()}» با نقش ${staffForm.role}`, "تنظیمات");
    setStaffForm({ name: "", phone: "", role: "پشتیبان" });
    setAddOpen(false);
  };

  const saveStore = () => {
    setStore(storeForm);
    setCms({ texts: { ...data.cms.texts, storeName: storeForm.name, phone: storeForm.phone, address: storeForm.address, email: storeForm.email } });
    log("به‌روزرسانی تنظیمات فروشگاه", "تنظیمات");
  };

  const testIntegration = (id: string) => {
    setTestingId(id);
    setTimeout(() => {
      update("integrations", id, { status: "متصل", detail: "آخرین تست موفق: هم‌اکنون" });
      log("تست موفق اتصال یکی از سرویس‌های یکپارچه", "تنظیمات");
      setTestingId(null);
    }, 800);
  };

  const tabBtn = (t: Tab, label: string) => (
    <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${tab === t ? "bg-emerald-600 text-white" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}>{label}</button>
  );

  return (
    <section className="space-y-4">
      <PageHeader title="تنظیمات و دسترسی‌ها" description="کارکنان و نقش‌ها، تنظیمات فروشگاه، اتصال سرویس‌های ایرانی، امنیت ورود مدیران و سیستم لاگ و ممیزی." />

      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-neutral-800 dark:bg-neutral-900">
        {tabBtn("staff", "کارکنان")}
        {tabBtn("roles", "نقش‌ها و سطوح دسترسی")}
        {tabBtn("store", "تنظیمات فروشگاه")}
        {tabBtn("integrations", "یکپارچه‌سازی سرویس‌ها")}
        {tabBtn("security", "امنیت")}
        {tabBtn("audit", "سیستم لاگ و ممیزی")}
      </div>

      {tab === "staff" && (
        <div className="space-y-3">
          <div className="flex justify-end"><button className={btnPrimary} onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> افزودن نیروی جدید</button></div>
          <TableWrap minWidth="760px">
            <thead><tr><th className={thCls}>کارمند</th><th className={thCls}>نقش</th><th className={`${thCls} hidden md:table-cell`}>موبایل</th><th className={thCls}>ورود دومرحله‌ای</th><th className={`${thCls} hidden lg:table-cell`}>آخرین ورود</th><th className={thCls}>وضعیت حساب</th><th className={thCls}>عملیات</th></tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {data.staff.map((s) => (
                <tr key={s.id}>
                  <td className={tdCls}><span className="flex items-center gap-2.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">{s.name.slice(0, 1)}</span><span className="font-medium">{s.name}</span></span></td>
                  <td className={tdCls}><Badge>{s.role}</Badge></td>
                  <td className={`${tdCls} hidden md:table-cell`}><span dir="ltr">{s.phone}</span></td>
                  <td className={tdCls}>{s.totp ? <span className="inline-flex items-center gap-1 text-emerald-600"><ShieldCheck className="h-4 w-4" /> فعال</span> : <span className="text-neutral-400">غیرفعال</span>}</td>
                  <td className={`${tdCls} hidden lg:table-cell`}>{s.lastLogin}</td>
                  <td className={tdCls}><Badge>{s.status}</Badge></td>
                  <td className={tdCls}>
                    <button className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800"
                      onClick={() => { update("staff", s.id, { status: s.status === "فعال" ? "غیرفعال" : "فعال" }); log(`${s.status === "فعال" ? "غیرفعال‌کردن" : "فعال‌کردن"} حساب «${s.name}»`, "تنظیمات"); }}>
                      <Ban className="h-3.5 w-3.5" /> {s.status === "فعال" ? "غیرفعال" : "فعال"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </div>
      )}

      {tab === "roles" && (
        <div className="space-y-3">
          <Card className="p-4 sm:p-5">
            <p className="text-sm leading-7 text-neutral-500">مدیرکل به همه بخش‌ها دسترسی کامل دارد. تیک هر خانه یعنی آن نقش به آن بخش دسترسی دارد؛ تغییرات پس از «ذخیره ماتریس دسترسی» اعمال و در گزارش ممیزی ثبت می‌شوند.</p>
          </Card>
          <TableWrap minWidth="900px">
            <thead><tr><th className={thCls}>بخش پنل</th><th className={thCls}>مدیرکل</th>{ROLES.map((r) => <th key={r} className={thCls}>{r}</th>)}</tr></thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {MODULES.map((m) => (
                <tr key={m}>
                  <td className={tdCls}><span className="font-medium">{m}</span></td>
                  <td className={tdCls}><CheckCircle2 className="h-5 w-5 text-emerald-600" /></td>
                  {ROLES.map((r) => (
                    <td key={r} className={tdCls}>
                      <input type="checkbox" aria-label={`دسترسی ${r} به ${m}`} className="h-4.5 w-4.5 accent-emerald-600" checked={!!perms[r]?.[m]}
                        onChange={(e) => setPerms({ ...perms, [r]: { ...perms[r], [m]: e.target.checked } })} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <button className={btnPrimary} onClick={() => { setPermissions(perms); log("به‌روزرسانی ماتریس دسترسی نقش‌ها", "تنظیمات"); }}>ذخیره ماتریس دسترسی</button>
        </div>
      )}

      {tab === "store" && (
        <Card className="space-y-3 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام فروشگاه"><input className={inputCls} value={storeForm.name} onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })} /></Field>
            <Field label="شماره تماس"><input className={inputCls} value={storeForm.phone} onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })} /></Field>
            <Field label="ایمیل"><input className={inputCls} dir="ltr" value={storeForm.email} onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })} /></Field>
            <Field label="واحد پول">
              <select className={inputCls} value={storeForm.currency} onChange={(e) => setStoreForm({ ...storeForm, currency: e.target.value })}>
                <option>ریال (نمایش به تومان)</option><option>تومان</option>
              </select>
            </Field>
            <Field label="منطقه زمانی">
              <select className={inputCls} value={storeForm.timezone} onChange={(e) => setStoreForm({ ...storeForm, timezone: e.target.value })}>
                <option>Asia/Tehran</option><option>Asia/Tehran (رسمی)</option>
              </select>
            </Field>
            <Field label="آدرس فروشگاه"><input className={inputCls} value={storeForm.address} onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })} /></Field>
          </div>
          <button className={btnPrimary} onClick={saveStore}>ذخیره تنظیمات فروشگاه</button>
        </Card>
      )}

      {tab === "integrations" && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.integrations.map((it) => (
            <Card key={it.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold">{it.name}</p>
                  <p className="mt-0.5 text-sm text-neutral-500">{it.description}</p>
                </div>
                {it.status === "متصل" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <XCircle className="h-5 w-5 shrink-0 text-red-500" />}
              </div>
              <p className="mt-2 text-xs text-neutral-400">{it.detail}</p>
              <p className="mt-2"><Badge>{it.status}</Badge></p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={btnGhost} onClick={() => testIntegration(it.id)} disabled={testingId === it.id}>
                  <RefreshCw className={`h-4 w-4 ${testingId === it.id ? "animate-spin" : ""}`} /> {testingId === it.id ? "در حال تست…" : "تست اتصال"}
                </button>
                <button className={btnGhost} onClick={() => { update("integrations", it.id, { status: it.status === "متصل" ? "قطع" : "متصل", detail: it.status === "متصل" ? "توسط مدیر قطع شد" : "توسط مدیر وصل شد" }); log(`${it.status === "متصل" ? "قطع" : "وصل"} یکپارچه‌سازی «${it.name}»`, "تنظیمات"); }}>
                  {it.status === "متصل" ? "قطع اتصال" : "وصل اتصال"}
                </button>
              </div>
            </Card>
          ))}
          <p className="text-xs leading-5 text-neutral-400 md:col-span-2 xl:col-span-3">کلیدهای محرمانه سرویس‌ها فقط سمت سرور (NestJS) نگهداری می‌شوند و در پنل هرگز به‌صورت کامل نمایش داده نمی‌شوند.</p>
        </div>
      )}

      {tab === "security" && (
        <div className="space-y-3">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"><ShieldCheck className="h-6 w-6" /></span>
              <div>
                <p className="font-extrabold">ورود دومرحله‌ای (2FA) حساب مدیر کل</p>
                <p className="text-sm text-neutral-500">برای ورود به پنل علاوه بر رمز/OTP، کد تأیید دومرحله‌ای خواسته می‌شود.</p>
              </div>
            </div>
            <button
              className={`${me?.totp ? "bg-emerald-600 text-white" : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"} rounded-full px-4 py-2 text-sm font-bold`}
              onClick={() => { if (me) { update("staff", me.id, { totp: !me.totp }); log(`${me.totp ? "غیرفعال" : "فعال"}کردن ورود دومرحله‌ای مدیر کل`, "امنیت"); } }}>
              {me?.totp ? "فعال است" : "غیرفعال است"}
            </button>
          </Card>

          <Card className="p-4 sm:p-5">
            <h3 className="font-bold">نشست‌های فعال پرسنل</h3>
            <div className="mt-3 space-y-2">
              {sessions.length === 0 ? <EmptyState text="نشست فعالی وجود ندارد." /> : sessions.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3.5 py-3 text-sm dark:bg-neutral-800">
                  <span className="flex min-w-0 items-center gap-2">
                    <Laptop className="h-5 w-5 shrink-0 text-neutral-400" />
                    <span className="min-w-0"><span className="block truncate font-medium">{s.device}</span><span className="text-xs text-neutral-400"><span dir="ltr">{s.ip}</span> — {s.time}</span></span>
                  </span>
                  {!s.current && (
                    <button className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-200" onClick={() => { setSessions(sessions.filter((x) => x.id !== s.id)); log("لغو نشست پرسنل", "امنیت"); }}>لغو نشست</button>
                  )}
                  {s.current && <Badge>نشست فعلی شما</Badge>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "audit" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([
              { label: "کل رویدادهای ثبت‌شده", value: formatNum(data.audit.length), icon: ScrollText },
              { label: "رویداد امروز", value: formatNum(data.audit.filter((a) => a.ts && new Date(a.ts).toDateString() === new Date().toDateString()).length), icon: CalendarDays },
              { label: "هشدار و خطا", value: formatNum(data.audit.filter((a) => a.level === "warn" || a.level === "error").length), icon: AlertTriangle },
              { label: "رویداد سیستمی", value: formatNum(data.audit.filter((a) => a.actor === "سیستم").length), icon: Server },
            ]).map((s) => (
              <Card key={s.label} className="p-4">
                <s.icon className="h-5 w-5 text-emerald-600" />
                <p className="mt-2 text-lg font-extrabold">{s.value}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{s.label}</p>
              </Card>
            ))}
          </div>
          <Card className="grid gap-3 p-4 md:grid-cols-[1fr_190px_170px_170px]">
            <Field label="جست‌وجو در لاگ">
              <input className={inputCls} value={auditQuery} onChange={(e) => setAuditQuery(e.target.value)} placeholder="شرح رویداد، نام کاربر یا توضیحات…" />
            </Field>
            <Field label="بخش پنل">
              <select className={inputCls} value={auditEntity} onChange={(e) => setAuditEntity(e.target.value)}>
                <option>همه</option>
                {auditEntities.map((e) => <option key={e}>{e}</option>)}
              </select>
            </Field>
            <Field label="سطح رویداد">
              <select className={inputCls} value={auditLevel} onChange={(e) => setAuditLevel(e.target.value)}>
                <option value="همه">همه سطوح</option>
                <option value="info">اطلاع</option>
                <option value="warn">هشدار</option>
                <option value="error">خطا</option>
              </select>
            </Field>
            <Field label="منبع رویداد">
              <select className={inputCls} value={auditSource} onChange={(e) => setAuditSource(e.target.value)}>
                <option value="همه">همه منابع</option>
                <option value="کاربران">کاربران پنل</option>
                <option value="سیستم">خودکار سیستم</option>
              </select>
            </Field>
          </Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-neutral-400">{formatNum(auditFiltered.length)} رکورد در سیستم لاگ</p>
            <button type="button" className={btnGhost} onClick={exportAuditCsv}><Download className="h-4 w-4" /> خروجی CSV لاگ</button>
          </div>
          {auditFiltered.length === 0 ? <EmptyState text="رویدادی با این فیلتر پیدا نشد." /> : (
            <TableWrap minWidth="900px">
              <thead><tr><th className={thCls}>زمان رویداد</th><th className={thCls}>انجام‌دهنده</th><th className={thCls}>شرح رویداد</th><th className={thCls}>بخش</th><th className={thCls}>سطح</th><th className={`${thCls} hidden lg:table-cell`}>منبع (IP / دستگاه)</th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {auditFiltered.map((a) => (
                  <tr key={a.id} className="align-top">
                    <td className={tdCls}><span className="whitespace-nowrap font-medium">{a.ts ? fmtLogDate(a.ts) : a.time}</span>{a.ts ? <span className="block text-[11px] text-neutral-400">{fmtLogTime(a.ts)}</span> : null}</td>
                    <td className={tdCls}><span className="font-medium">{a.actor}</span>{a.actor === "سیستم" ? <span className="mt-0.5 block text-[11px] text-neutral-400">رویداد خودکار</span> : null}</td>
                    <td className={tdCls}><span className="whitespace-normal">{a.action}</span>{a.details ? <span className="mt-0.5 block text-[11px] leading-5 text-neutral-400">{a.details}</span> : null}</td>
                    <td className={tdCls}><Badge>{a.entity}</Badge></td>
                    <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${LEVEL_CLS[a.level ?? "info"]}`}>{LEVEL_LABEL[a.level ?? "info"]}</span></td>
                    <td className={`${tdCls} hidden lg:table-cell`}><span dir="ltr" className="block text-left text-xs">{a.ip ?? "—"}</span>{a.device ? <span className="block text-[11px] text-neutral-400">{a.device}</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
          <p className="text-xs leading-6 text-neutral-400">همه عملیات مهم پنل — ورود، تغییر وضعیت سفارش و تیکت، تعدیل موجودی، چاپ اسناد، تراکنش‌های مالی، انتشار محتوا و تغییر تنظیمات — به‌صورت خودکار در سیستم لاگ ثبت می‌شود. لاگ‌ها فقط‌خواندنی‌اند و قابل حذف یا ویرایش نیستند؛ نگهداری پیش‌فرض ۱۸۰ روز است و پس از آن بایگانی خودکار انجام می‌شود.</p>
        </div>
      )}

      <Card className="border-red-200 bg-red-50 p-4 dark:border-red-900/40 dark:bg-red-900/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-red-800 dark:text-red-200">بازنشانی داده‌های نمایشی پنل</p>
            <p className="mt-1 text-sm leading-6 text-red-700/80 dark:text-red-200/70">همه تغییرات این مرورگر پاک و داده نمونه اولیه برگردانده می‌شود. (در نسخه متصل به دیتابیس واقعی این گزینه وجود ندارد.)</p>
          </div>
          <button className={btnDanger} onClick={() => setResetOpen(true)}>بازنشانی داده نمایشی</button>
        </div>
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="افزودن نیروی جدید به پنل"
        footer={<><button className={btnPrimary} onClick={saveStaff}>ثبت کارمند</button><button className={btnGhost} onClick={() => setAddOpen(false)}>انصراف</button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نام و نام خانوادگی *"><input className={inputCls} value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} /></Field>
          <Field label="شماره موبایل *"><input className={inputCls} dir="ltr" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} placeholder="09…" /></Field>
          <Field label="نقش سازمانی">
            <select className={inputCls} value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
              <option>مدیرکل</option>
              {ROLES.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
        </div>
      </Modal>

      <ConfirmModal open={resetOpen} onClose={() => setResetOpen(false)} title="بازنشانی داده‌های نمایشی" description="همه تغییرات این مرورگر پاک می‌شود و داده نمونه اولیه برمی‌گردد. ادامه می‌دهید؟" confirmLabel="بازنشانی کن"
        onConfirm={() => { resetData(); setStoreForm(seedStore()); setPerms(INITIAL_PERMS); }} />
    </section>
  );
}

function seedStore() {
  return {
    name: "داروخانه خودرو",
    phone: "۰۲۱-۹۱۰۰۹۱۰۰",
    address: "تهران، خیابان چراغ برق، پاساژ قطعه، طبقه دوم، واحد ۱۲",
    email: "info@darokhane-khodro.ir",
    currency: "ریال (نمایش به تومان)",
    timezone: "Asia/Tehran",
  };
}
