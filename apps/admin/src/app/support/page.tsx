"use client";

import { useState } from "react";
import { Lock, Paperclip } from "lucide-react";
import { useAdminData } from "@/lib/store";
import { type Ticket } from "@/lib/data";
import { Badge, Card, EmptyState, PageHeader, inputCls } from "@/components/ui";
import { ChatComposer, Lightbox, MsgImages, type ChatMode } from "@/components/chat-upload";

const FILTERS = ["همه", "جدید", "پاسخ‌داده‌نشده", "در حال بررسی", "پاسخ‌داده‌شده", "بسته‌شده"];

export default function SupportPage() {
  const { data, update, log } = useAdminData();
  const [filter, setFilter] = useState("همه");
  const [selectedId, setSelectedId] = useState(data.tickets[0]?.id ?? "");
  const [lightbox, setLightbox] = useState<string | null>(null);

  const filtered = data.tickets.filter((t) =>
    filter === "همه" || t.status === filter ||
    (filter === "پاسخ‌داده‌نشده" && t.messages[t.messages.length - 1]?.from === "customer"),
  );
  const current: Ticket | undefined = data.tickets.find((t) => t.id === selectedId) ?? filtered[0];

  const send = (text: string, images: string[], mode: ChatMode) => {
    if (!current) return;
    update("tickets", current.id, {
      status: mode === "customer" ? "جدید" : mode === "internal" ? current.status : "پاسخ‌داده‌شده",
      messages: [...current.messages, { from: mode, text: text || "تصویر پیوست شد", time: "هم‌اکنون", ...(images.length ? { images } : {}) }],
    });
    log(
      mode === "customer"
        ? `پیام جدید مشتری در تیکت «${current.subject}»${images.length ? ` با ${images.length} تصویر پیوست` : ""}`
        : mode === "internal"
          ? `ثبت یادداشت داخلی برای تیکت «${current.subject}»`
          : `پاسخ پشتیبانی برای تیکت «${current.subject}»${images.length ? ` با ${images.length} تصویر پیوست` : ""}`,
      "پشتیبانی",
    );
  };

  return (
    <section className="space-y-4">
      <PageHeader title="پشتیبانی و تیکت‌ها" description="گفت‌وگوی مشتری، اولویت‌بندی، پیوست‌ها و یادداشت داخلی پرسنل؛ پاسخ از همین‌جا برای مشتری در سایت ارسال می‌شود." />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium ${filter === f ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-300 bg-white hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900"}`}>{f}</button>
        ))}
      </div>

      {filtered.length === 0 ? <EmptyState text="تیکتی با این فیلتر وجود ندارد." /> : (
        <div className="grid items-start gap-3 lg:grid-cols-[360px_1fr]">
          <div className="space-y-2">
            {filtered.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`w-full rounded-2xl border p-3.5 text-start transition ${
                  current?.id === t.id
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-900/15"
                    : "border-neutral-200 bg-white hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800/60"
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0 truncate font-bold">{t.subject}</span>
                  <Badge>{t.status}</Badge>
                </span>
                <span className="mt-1 block truncate text-sm text-neutral-500">{t.customerName} — {t.phone}</span>
                <span className="mt-1.5 flex items-center justify-between text-[11px] text-neutral-400">
                  <span>اولویت: {t.priority}{t.orderNumber ? ` — سفارش ${t.orderNumber}` : ""}</span>
                  <span>{t.createdAt}</span>
                </span>
              </button>
            ))}
          </div>

          {current ? (
            <Card className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 pb-3 dark:border-neutral-800">
                <div className="min-w-0">
                  <h3 className="font-extrabold">{current.subject}</h3>
                  <p className="mt-0.5 text-sm text-neutral-500">{current.customerName} — {current.phone}{current.orderNumber ? ` — سفارش ${current.orderNumber}` : ""}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="اولویت تیکت" className={`${inputCls} w-auto py-1.5`} value={current.priority}
                    onChange={(e) => { update("tickets", current.id, { priority: e.target.value }); log(`تغییر اولویت تیکت «${current.subject}»`, "پشتیبانی"); }}>
                    <option>کم</option><option>عادی</option><option>بالا</option><option>فوری</option>
                  </select>
                  <select aria-label="وضعیت تیکت" className={`${inputCls} w-auto py-1.5`} value={current.status}
                    onChange={(e) => { update("tickets", current.id, { status: e.target.value }); log(`تغییر وضعیت تیکت «${current.subject}» به ${e.target.value}`, "پشتیبانی"); }}>
                    <option>جدید</option><option>در حال بررسی</option><option>پاسخ‌داده‌شده</option><option>بسته‌شده</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 py-4">
                {current.messages.map((m, i) => (
                  <div key={i} className={m.from === "customer" ? "flex justify-start" : "flex justify-end"}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 sm:max-w-[75%] ${
                      m.from === "customer"
                        ? "rounded-br-md bg-neutral-100 dark:bg-neutral-800"
                        : m.from === "internal"
                          ? "border border-dashed border-amber-400 bg-amber-50 dark:bg-amber-900/15"
                          : "rounded-bl-md bg-emerald-600 text-white"
                    }`}>
                      <p className="mb-1 flex items-center gap-1.5 text-[11px] opacity-75">
                        {m.from === "customer" ? "مشتری" : m.from === "agent" ? "پشتیبانی داروخانه خودرو" : <><Lock className="h-3 w-3" /> یادداشت داخلی (فقط پرسنل)</>}
                        <span>— {m.time}</span>
                      </p>
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      <MsgImages images={m.images} onOpen={setLightbox} />
                    </div>
                  </div>
                ))}
              </div>

              {current.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-neutral-200 py-3 dark:border-neutral-800">
                  {current.attachments.map((a) => (
                    <span key={a} className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium dark:bg-neutral-800"><Paperclip className="h-3.5 w-3.5" />{a}</span>
                  ))}
                </div>
              )}

              <div className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <ChatComposer
                  onSend={send}
                  allowCustomer
                  allowInternal
                  placeholder="پاسخ شما برای مشتری در حساب کاربری و پیامک اطلاع‌رسانی نمایش داده می‌شود…"
                />
              </div>
            </Card>
          ) : null}
        </div>
      )}
      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </section>
  );
}
