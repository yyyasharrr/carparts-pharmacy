"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, Ban, Eye, FileText, Handshake } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, formatToman, type Customer, type WholesaleApplication } from "@/lib/data";
import { NumberInput } from "@/components/number-input";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, EmptyState, Field, Modal, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";

const APP_FILTERS = ["همه", "جدید", "در حال بررسی", "تأییدشده", "ردشده"];

export default function WholesalePage() {
  const { data, update, add, log } = useAdminData();
  const [tab, setTab] = useState<"apps" | "accounts">("apps");
  const [filter, setFilter] = useState("همه");
  const [selected, setSelected] = useState<WholesaleApplication | null>(null);
  const [note, setNote] = useState("");
  const [discount, setDiscount] = useState(10);
  const [accountDetail, setAccountDetail] = useState<Customer | null>(null);
  const [editAccount, setEditAccount] = useState<Customer | null>(null);
  const [editDiscount, setEditDiscount] = useState(0);

  const filteredApps = data.wholesaleApps.filter((a) => filter === "همه" || a.status === filter);
  const wholesaleCustomers = data.customers.filter((c) => c.type === "عمده");
  const appCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of data.wholesaleApps) m.set(a.status, (m.get(a.status) ?? 0) + 1);
    return m;
  }, [data.wholesaleApps]);

  const currentApp = selected ? data.wholesaleApps.find((a) => a.id === selected.id) ?? null : null;
  const currentAccount = accountDetail ? data.customers.find((c) => c.id === accountDetail.id) ?? null : null;
  const editingAccount = editAccount ? data.customers.find((c) => c.id === editAccount.id) ?? null : null;

  const openApp = (a: WholesaleApplication) => {
    setSelected(a);
    setNote(a.note);
    if (a.status === "جدید") update("wholesaleApps", a.id, { status: "در حال بررسی" });
  };

  const approve = () => {
    if (!currentApp) return;
    const exists = data.customers.some((c) => c.phone === currentApp.phone);
    update("wholesaleApps", currentApp.id, { status: "تأییدشده", note });
    if (!exists) {
      add("customers", {
        id: nextId("cu"), name: `${currentApp.ownerName} — ${currentApp.businessName}`, type: "عمده",
        phone: currentApp.phone, email: "", city: currentApp.city, address: currentApp.address,
        status: "فعال", businessName: currentApp.businessName, discountPercent: Number(discount) || 0,
        vehicles: [], joinedAt: "امروز",
      } as unknown as Record<string, unknown>);
    }
    log(`تأیید همکاری عمده «${currentApp.businessName}» و ساخت حساب عمده`, "همکاری عمده");
    setSelected(null);
    setTab("accounts");
  };

  const reject = () => {
    if (!currentApp) return;
    update("wholesaleApps", currentApp.id, { status: "ردشده", note });
    log(`رد درخواست همکاری عمده «${currentApp.businessName}»`, "همکاری عمده");
    setSelected(null);
  };

  const saveAccount = () => {
    if (!editingAccount) return;
    update("customers", editingAccount.id, { discountPercent: Number(editDiscount) || 0 });
    log(`به‌روزرسانی شرایط عمده «${editingAccount.businessName || editingAccount.name}» — تخفیف ${formatNum(editDiscount)}٪`, "همکاری عمده");
    setEditAccount(null);
  };

  return (
    <section className="space-y-4">
      <PageHeader title="همکاری عمده (B2B)" description="درخواست‌های همکاری از سایت، بررسی مدارک، ساخت حساب عمده و فعال‌سازی قیمت و فروش بسته‌ای عمده. پرداخت همه سفارش‌های عمده پیش از ارسال انجام می‌شود؛ فروش نسیه و اعتباری نداریم." />

      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 dark:border-neutral-800 dark:bg-neutral-900">
        <button onClick={() => setTab("apps")} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${tab === "apps" ? "bg-emerald-600 text-white" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}>
          درخواست‌های همکاری ({formatNum(data.wholesaleApps.length)})
        </button>
        <button onClick={() => setTab("accounts")} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${tab === "accounts" ? "bg-emerald-600 text-white" : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"}`}>
          حساب‌های عمده ({formatNum(wholesaleCustomers.length)})
        </button>
      </div>

      {tab === "apps" && (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {APP_FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium ${filter === f ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-300 bg-white hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900"}`}>
                {f}
                <span className={`rounded-full px-1.5 text-[11px] ${filter === f ? "bg-white/25" : "bg-neutral-100 dark:bg-neutral-800"}`}>{f === "همه" ? formatNum(data.wholesaleApps.length) : formatNum(appCounts.get(f) ?? 0)}</span>
              </button>
            ))}
          </div>

          {filteredApps.length === 0 ? <EmptyState text="درخواستی با این وضعیت وجود ندارد." /> : (
            <TableWrap minWidth="820px">
              <thead><tr><th className={thCls}>فروشگاه/شرکت متقاضی</th><th className={thCls}>تماس</th><th className={thCls}>شهر</th><th className={thCls}>مدارک</th><th className={thCls}>وضعیت</th><th className={thCls}>زمان ثبت</th><th className={thCls}>عملیات</th></tr></thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredApps.map((a) => (
                  <tr key={a.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                    <td className={tdCls}><span className="font-semibold">{a.businessName}</span><span className="block text-xs text-neutral-400">{a.ownerName}</span></td>
                    <td className={tdCls}><span dir="ltr">{a.phone}</span></td>
                    <td className={tdCls}>{a.city}</td>
                    <td className={tdCls}>{formatNum(a.docs.length)} مدرک</td>
                    <td className={tdCls}><Badge>{a.status}</Badge></td>
                    <td className={tdCls}>{a.submittedAt}</td>
                    <td className={tdCls}><button className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800" onClick={() => openApp(a)}><Eye className="h-3.5 w-3.5" /> بررسی مدارک</button></td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </div>
      )}

      {tab === "accounts" && (
        <div className="grid gap-3 lg:grid-cols-2">
          {wholesaleCustomers.length === 0 ? <EmptyState text="هنوز حساب عمده‌ای ساخته نشده است؛ از تب درخواست‌ها، یک درخواست را تأیید کنید." /> : wholesaleCustomers.map((c) => {
            const orders = data.orders.filter((o) => o.customerId === c.id);
            const paidTotal = orders.filter((o) => o.paymentStatus.includes("پرداخت‌شده")).reduce((s, o) => s + o.total, 0);
            return (
              <Card key={c.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{c.businessName || c.name}</p>
                    <p className="text-sm text-neutral-500"><span dir="ltr">{c.phone}</span> — {c.city}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge>{c.status === "فعال" ? "حساب فعال" : "مسدود"}</Badge>
                    <button className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" aria-label="تعلیق یا فعال‌سازی حساب عمده"
                      onClick={() => { update("customers", c.id, { status: c.status === "فعال" ? "مسدود" : "فعال" }); log(`${c.status === "فعال" ? "تعلیق" : "فعال‌سازی"} حساب عمده «${c.businessName || c.name}»`, "همکاری عمده"); }}>
                      <Ban className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">تخفیف عمده</p><p className="mt-1 text-sm font-extrabold">{formatNum(c.discountPercent)}٪</p></div>
                  <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">خرید پرداخت‌شده</p><p className="mt-1 break-words text-sm font-extrabold leading-6">{formatToman(paidTotal)}</p></div>
                  <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800"><p className="text-[11px] text-neutral-400">روش پرداخت</p><p className="mt-1 text-sm font-extrabold">پیش‌پرداخت آنلاین</p></div>
                </div>
                <p className="mt-2 text-xs leading-5 text-neutral-400">فروش عمده فقط با پرداخت پیش از ارسال (درگاه یا حواله بانکی) انجام می‌شود؛ سیستم نسیه و بدهی اعتباری وجود ندارد.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className={btnPrimary} onClick={() => { setEditAccount(c); setEditDiscount(c.discountPercent); }}>ویرایش شرایط عمده</button>
                  <button className={btnGhost} onClick={() => setAccountDetail(c)}><Handshake className="h-4 w-4" /> سفارش‌های عمده ({formatNum(orders.length)})</button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* بررسی درخواست */}
      <Modal open={!!currentApp} onClose={() => setSelected(null)} title={currentApp ? `بررسی درخواست «${currentApp.businessName}»` : ""} wide
        footer={currentApp ? (
          <>
            <button className={btnPrimary} onClick={approve}><BadgeCheck className="h-4 w-4" /> تأیید و ساخت حساب عمده</button>
            <button className={btnDanger} onClick={reject}>رد درخواست</button>
            <button className={btnGhost} onClick={() => setSelected(null)}>بستن</button>
          </>
        ) : undefined}>
        {currentApp && (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                <p><b>{currentApp.businessName}</b></p>
                <p className="mt-1">مدیر: {currentApp.ownerName}</p>
                <p>موبایل: <span dir="ltr">{currentApp.phone}</span></p>
                <p>شهر و آدرس: {currentApp.city} — {currentApp.address}</p>
                <p className="mt-1">ثبت‌شده در: {currentApp.submittedAt} — <Badge>{currentApp.status}</Badge></p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                <p className="font-bold">مدارک و مستندات متقاضی</p>
                {currentApp.docs.length === 0 ? <p className="mt-1 text-neutral-400">مدرکی ارسال نشده است؛ قبل از تأیید از متقاضی مدارک کامل بگیرید.</p> : currentApp.docs.map((d) => (
                  <p key={d} className="mt-1.5 flex items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-emerald-600" /><span className="min-w-0 truncate">{d}</span></p>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="تخفیف عمده پایه (درصد)"><NumberInput min={0} max={60} value={discount} onChange={(raw) => setDiscount(Number(raw))} /></Field>
              <div className="rounded-xl bg-neutral-50 p-3 text-sm leading-6 dark:bg-neutral-800">
                <p className="font-bold">روش پرداخت عمده: پیش‌پرداخت</p>
                <p className="mt-1 text-neutral-500">پرداخت با درگاه آنلاین یا حواله بانکی، پیش از ارسال سفارش انجام می‌شود؛ فروش نسیه و اعتباری نداریم.</p>
              </div>
            </div>
            <Field label="یادداشت بررسی / دلیل رد">
              <textarea className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="نتیجه بررسی مدارک و تماس با متقاضی…" />
            </Field>
            <p className="text-xs leading-5 text-neutral-400">با تأیید، حساب عمده با سطح تخفیف انتخاب‌شده ساخته می‌شود و قیمت‌های عمده و واحدهای فروش بسته‌ای برای این مشتری در سایت فعال خواهد شد. پرداخت سفارش‌ها پیش از ارسال انجام می‌شود.</p>
          </div>
        )}
      </Modal>

      {/* ویرایش شرایط حساب عمده */}
      <Modal open={!!editingAccount} onClose={() => setEditAccount(null)} title={editingAccount ? `شرایط عمده «${editingAccount.businessName || editingAccount.name}»` : ""}
        footer={<><button className={btnPrimary} onClick={saveAccount}>ذخیره شرایط عمده</button><button className={btnGhost} onClick={() => setEditAccount(null)}>انصراف</button></>}>
        {editingAccount && (
          <div className="space-y-3">
            <Field label="تخفیف عمده پایه (درصد)"><NumberInput min={0} max={60} value={editDiscount} onChange={(raw) => setEditDiscount(Number(raw))} /></Field>
            <div className="rounded-xl bg-neutral-50 p-3 text-sm leading-6 dark:bg-neutral-800">
              <p className="font-bold">روش پرداخت: پیش‌پرداخت آنلاین / حواله بانکی</p>
              <p className="mt-1 text-neutral-500">برای این حساب سیستم اعتبار و نسیه وجود ندارد؛ هر سفارش عمده پیش از ارسال به‌طور کامل پرداخت می‌شود و در بخش مالی قابل پیگیری است.</p>
            </div>
          </div>
        )}
      </Modal>

      {/* سفارش‌های یک حساب عمده */}
      <Modal open={!!currentAccount} onClose={() => setAccountDetail(null)} title={currentAccount ? `سفارش‌های عمده «${currentAccount.businessName || currentAccount.name}»` : ""} wide>
        {currentAccount && (
          <div className="space-y-2">
            {data.orders.filter((o) => o.customerId === currentAccount.id).length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-400">این حساب هنوز سفارشی ثبت نکرده است.</p>
            ) : data.orders.filter((o) => o.customerId === currentAccount.id).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3.5 py-3 text-sm dark:bg-neutral-800">
                <span><span dir="ltr" className="font-bold">{o.number}</span> — {o.createdAt}</span>
                <span className="flex items-center gap-2">{formatToman(o.total)} <Badge>{o.status}</Badge></span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </section>
  );
}
