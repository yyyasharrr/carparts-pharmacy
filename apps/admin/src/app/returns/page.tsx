"use client";

import { useMemo, useState } from "react";
import { Camera, Eye } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatToman, type ReturnRequest } from "@/lib/data";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, EmptyState, Field, Modal, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";
import { ChatComposer, Lightbox, MsgImages, type ChatMode } from "@/components/chat-upload";

const FILTERS = ["همه", "جدید", "در انتظار بررسی", "تأییدشده", "ردشده", "در انتظار بازپرداخت", "تکمیل‌شده"];

export default function ReturnsPage() {
  const { data, update, log, prependTx } = useAdminData();
  const [filter, setFilter] = useState("همه");
  const [selected, setSelected] = useState<ReturnRequest | null>(null);
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");
  const [disposition, setDisposition] = useState("—");
  const [inspectionNote, setInspectionNote] = useState("");
  const [lightbox, setLightbox] = useState<string | null>(null);

  const filtered = data.returns.filter((r) => filter === "همه" || r.status === filter);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of data.returns) m.set(r.status, (m.get(r.status) ?? 0) + 1);
    return m;
  }, [data.returns]);

  const current = selected ? data.returns.find((r) => r.id === selected.id) ?? null : null;

  const open = (r: ReturnRequest) => {
    setSelected(r);
    setNote(r.managerNote);
    setResult(r.result);
    setDisposition(r.disposition);
    setInspectionNote("");
  };

  const sendMessage = (text: string, images: string[], mode: ChatMode) => {
    if (!current || mode === "internal") return;
    const from = mode === "customer" ? "customer" : "agent";
    const newMessages = [...(current.messages ?? []), { from, text: text || "تصویر پیوست شد", time: "هم‌اکنون", ...(images.length ? { images } : {}) }];
    update("returns", current.id, {
      messages: newMessages,
      // تصاویر مشتری روی درخواست هم به بخش مدارک اضافه می‌شوند تا در بررسی دیده شوند
      ...(mode === "customer" && images.length ? { docs: [...current.docs, ...images] } : {}),
    });
    log(
      mode === "customer"
        ? `پیام مشتری روی درخواست ${current.type} سفارش ${current.orderNumber}${images.length ? ` با ${images.length} تصویر پیوست` : ""}`
        : `پاسخ پشتیبانی روی درخواست ${current.type} سفارش ${current.orderNumber}${images.length ? ` با ${images.length} تصویر پیوست` : ""}`,
      "مرجوعی و گارانتی",
    );
  };

  const saveReview = (status: string) => {
    if (!current) return;
    update("returns", current.id, {
      status,
      managerNote: note,
      result: result || current.result,
      disposition,
      inspection: inspectionNote.trim() ? [...current.inspection, inspectionNote.trim()] : current.inspection,
    });
    log(`ثبت بررسی درخواست ${current.type} سفارش ${current.orderNumber}: ${status}`, "مرجوعی و گارانتی");
  };

  const refund = () => {
    if (!current) return;
    update("returns", current.id, { status: "تکمیل‌شده", managerNote: note, result: result || current.result, disposition });
    prependTx({
      id: nextId("tx"), kind: "بازپرداخت مرجوعی", gateway: "زیبال", orderNumber: current.orderNumber,
      customerName: current.customerName, amount: current.amount, status: "موفق",
      ref: `ZBL-${Math.floor(900000 + Math.random() * 99999)}`, date: "هم‌اکنون",
    } as unknown as Record<string, unknown>);
    log(`ثبت بازپرداخت ${formatToman(current.amount)} برای سفارش ${current.orderNumber}`, "مالی");
  };

  return (
    <section className="space-y-4">
      <PageHeader title="مرجوعی و گارانتی" description="درخواست‌های مشتری از سایت؛ بررسی کالا در انبار، تصمیم مدیر و بازپرداخت — همه با تاریخچه." />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium ${filter === s ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-300 bg-white hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900"}`}>
            {s}
            <span className={`rounded-full px-1.5 text-[11px] ${filter === s ? "bg-white/25" : "bg-neutral-100 dark:bg-neutral-800"}`}>{s === "همه" ? data.returns.length : counts.get(s) ?? 0}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? <EmptyState text="درخواستی با این وضعیت وجود ندارد." /> : (
        <TableWrap minWidth="860px">
          <thead><tr><th className={thCls}>سفارش</th><th className={thCls}>مشتری</th><th className={thCls}>کالا / نوع</th><th className={thCls}>دلیل</th><th className={thCls}>مبلغ</th><th className={thCls}>وضعیت</th><th className={thCls}>زمان</th><th className={thCls}>عملیات</th></tr></thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <td className={tdCls}><span dir="ltr" className="font-bold">{r.orderNumber}</span></td>
                <td className={tdCls}>{r.customerName}</td>
                <td className={tdCls}><span className="block max-w-56 truncate font-medium">{r.productName}</span><span className="text-xs text-neutral-400">{r.type}{(r.messages ?? []).some((m) => m.images?.length) ? " • دارای تصویر مشتری" : ""}</span></td>
                <td className={tdCls}>{r.reason}</td>
                <td className={tdCls}>{formatToman(r.amount)}</td>
                <td className={tdCls}><Badge>{r.status}</Badge></td>
                <td className={tdCls}>{r.createdAt}</td>
                <td className={tdCls}><button className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800" onClick={() => open(r)}><Eye className="h-3.5 w-3.5" /> بررسی</button></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}

      <Modal open={!!current} onClose={() => setSelected(null)} title={current ? `${current.type} سفارش ${current.orderNumber}` : ""} wide
        footer={current ? (
          <>
            <button className={btnPrimary} onClick={() => saveReview("تأییدشده")}>تأیید درخواست</button>
            <button className={btnDanger} onClick={() => saveReview("ردشده")}>رد درخواست</button>
            {(current.status === "تأییدشده" || current.status === "در انتظار بازپرداخت") && (
              <button className={btnPrimary} onClick={refund}>ثبت بازپرداخت {formatToman(current.amount)}</button>
            )}
            <button className={btnGhost} onClick={() => setSelected(null)}>بستن</button>
          </>
        ) : undefined}>
        {current && (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800">
                <p><b>{current.customerName}</b> — سفارش <span dir="ltr">{current.orderNumber}</span></p>
                <p className="mt-1">کالا: {current.productName}</p>
                <p className="mt-1">دلیل: {current.reason}</p>
                <p className="mt-1 leading-6 text-neutral-500">{current.description}</p>
                <p className="mt-1">مبلغ کالای مرجوعی: <b>{formatToman(current.amount)}</b></p>
              </div>
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800 space-y-2">
                <p className="font-bold">تصاویر و مستندات مشتری</p>
                {current.docs.length === 0 ? <p className="text-neutral-400">مستندی ارسال نشده است؛ مشتری می‌تواند از گفت‌وگوی پایین تصویر ارسال کند.</p> : (
                  <span className="flex flex-wrap gap-2">
                    {current.docs.map((d, i) => (d.startsWith("data:image") ? (
                      <button key={i} type="button" onClick={() => setLightbox(d)} aria-label="مشاهده تصویر مشتری" className="overflow-hidden rounded-lg">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={d} alt="تصویر ارسالی مشتری" className="h-16 w-24 border border-neutral-200 object-cover dark:border-neutral-700" />
                      </button>
                    ) : (
                      <span key={d} className="inline-flex items-center gap-1.5 text-sm"><Camera className="h-4 w-4 shrink-0 text-neutral-400" />{d}</span>
                    )))}
                  </span>
                )}
                <p className="font-bold pt-1">تصاویر بررسی انبار</p>
                {current.inspection.length === 0 ? <p className="text-neutral-400">هنوز بررسی انبار ثبت نشده است.</p> : current.inspection.map((d, i) => (d.startsWith("data:image") ? (
                  <button key={i} type="button" onClick={() => setLightbox(d)} aria-label="مشاهده تصویر بررسی انبار" className="block overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d} alt="تصویر بررسی انبار" className="h-16 w-24 border border-neutral-200 object-cover dark:border-neutral-700" />
                  </button>
                ) : <p key={i} className="flex items-center gap-2"><Camera className="h-4 w-4 text-emerald-600" />{d}</p>))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-bold">گفت‌وگوی مشتری روی این درخواست</p>
              <p className="-mt-2 text-xs leading-5 text-neutral-400">مشتری از همین گفت‌وگو عکس کالا/خرابی ارسال می‌کند؛ تصاویر مشتری هم در بخش مدارک بالای صفحه (و بزرگ‌نمایی با کلیک) قابل مشاهده است.</p>
              {(current.messages ?? []).length === 0 ? (
                <p className="rounded-xl bg-neutral-50 px-3.5 py-3 text-sm text-neutral-400 dark:bg-neutral-800">هنوز پیامی در این گفت‌وگو ثبت نشده است.</p>
              ) : (
                <div className="space-y-2.5">
                  {(current.messages ?? []).map((m, i) => (
                    <div key={i} className={m.from === "customer" ? "flex justify-start" : "flex justify-end"}>
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 sm:max-w-[75%] ${m.from === "customer" ? "rounded-br-md bg-neutral-100 dark:bg-neutral-800" : "rounded-bl-md bg-emerald-600 text-white"}`}>
                        <p className="mb-1 text-[11px] opacity-75">{m.from === "customer" ? "مشتری" : "پشتیبانی داروخانه خودرو"} — {m.time}</p>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        <MsgImages images={m.images} onOpen={setLightbox} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <ChatComposer onSend={sendMessage} allowCustomer placeholder="پیام پشتیبان به مشتری درباره این درخواست…" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ثبت مشاهده/عکس بررسی انبار" hint="نام یا توضیح عکس بررسی را وارد کنید تا به پرونده اضافه شود">
                <input className={inputCls} value={inspectionNote} onChange={(e) => setInspectionNote(e.target.value)} placeholder="مثلاً: عکس باز شدن پلمب — امروز ۱۱:۰۰" />
              </Field>
              <Field label="نتیجه بررسی">
                <input className={inputCls} value={result} onChange={(e) => setResult(e.target.value)} placeholder="مثلاً: عیب کارخانه تأیید شد" />
              </Field>
              <Field label="توضیحات مدیر">
                <textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <Field label="تکلیف کالا پس از برگشت">
                <select className={inputCls} value={disposition} onChange={(e) => setDisposition(e.target.value)}>
                  <option>—</option>
                  <option>بازگشت به موجودی قابل فروش</option>
                  <option>ارسال به تأمین‌کننده برای تعویض</option>
                  <option>تعمیر و فروش مجدد</option>
                  <option>خروج از موجودی (اسقاط)</option>
                </select>
              </Field>
            </div>

            <p className="rounded-xl bg-neutral-50 px-3 py-2.5 text-sm dark:bg-neutral-800">
              وضعیت فعلی: <Badge>{current.status}</Badge>
              {current.result && <span className="ms-2">نتیجه ثبت‌شده: {current.result}</span>}
            </p>
            <button className={btnGhost} onClick={() => saveReview(current.status)}>ذخیره توضیحات بدون تغییر وضعیت</button>
          </div>
        )}
      </Modal>
      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </section>
  );
}
