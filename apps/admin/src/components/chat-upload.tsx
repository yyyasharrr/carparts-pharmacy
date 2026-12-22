"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { btnGhost, btnPrimary, inputCls } from "@/components/ui";

export type ChatMode = "agent" | "customer" | "internal";

/** خواندن فایل تصویر و فشرده‌سازی آن (حداکثر ۱۲۰۰ پیکسل) برای ذخیره به‌صورت data URL */
export async function fileToDataUrl(file: File): Promise<string | null> {
  if (!file.type.startsWith("image/")) return null;
  const readRaw = () =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  if (file.type === "image/svg+xml") return readRaw();
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = url;
    });
    const max = 1200;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return await readRaw();
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return await readRaw();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function MsgImages({ images, onOpen }: { images?: string[]; onOpen: (src: string) => void }) {
  if (!images || images.length === 0) return null;
  return (
    <span className="mt-2 flex flex-wrap gap-2">
      {images.map((src, i) => (
        <button key={i} type="button" onClick={() => onOpen(src)} aria-label="مشاهده تصویر بزرگ" className="overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="تصویر پیوست‌شده در گفت‌وگو" loading="lazy" className="h-28 w-40 border border-black/10 object-cover transition hover:opacity-90 dark:border-white/15" />
        </button>
      ))}
    </span>
  );
}

export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [src, onClose]);

  if (!src) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label="تصویر بزرگ" onClick={onClose}>
      <button aria-label="بستن تصویر" className="absolute left-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/30" onClick={onClose}>
        <X className="h-5 w-5" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="تصویر بزرگ پیوست‌شده" className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

interface ChatComposerProps {
  onSend: (text: string, images: string[], mode: ChatMode) => void;
  placeholder?: string;
  allowCustomer?: boolean;
  allowInternal?: boolean;
}

export function ChatComposer({ onSend, placeholder, allowCustomer = false, allowInternal = false }: ChatComposerProps) {
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [mode, setMode] = useState<ChatMode>("agent");
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const modes: Array<{ id: ChatMode; label: string; activeCls: string }> = [
    { id: "agent", label: "پاسخ پشتیبان", activeCls: "bg-emerald-600 text-white" },
    ...(allowCustomer ? [{ id: "customer" as ChatMode, label: "پیام مشتری (نمای مشتری)", activeCls: "bg-sky-600 text-white" }] : []),
    ...(allowInternal ? [{ id: "internal" as ChatMode, label: "یادداشت داخلی", activeCls: "bg-amber-600 text-white" }] : []),
  ];

  const addFiles = async (files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    for (const f of list) {
      if (images.length >= 6) break;
      const url = await fileToDataUrl(f);
      if (url) setImages((prev) => (prev.length >= 6 ? prev : [...prev, url]));
    }
  };

  const send = () => {
    if (!text.trim() && images.length === 0) return;
    onSend(text.trim(), images, mode);
    setText("");
    setImages([]);
  };

  const ph =
    mode === "customer"
      ? "پیام را از دید مشتری بنویسید؛ در نسخه واقعی مشتری این را از حساب کاربری‌اش در چت ارسال می‌کند…"
      : mode === "internal"
        ? "این یادداشت برای مشتری ارسال نمی‌شود و فقط پرسنل می‌بینند…"
        : placeholder ?? "پیامتان را بنویسید…";

  const sendLabel = mode === "customer" ? "ارسال به‌عنوان مشتری" : mode === "internal" ? "ثبت یادداشت داخلی" : "ارسال پیام";

  return (
    <div className="space-y-3">
      {(allowCustomer || allowInternal) && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="نوع پیام">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${mode === m.id ? m.activeCls : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      <div
        className={`relative rounded-2xl ${drag ? "ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
      >
        {drag && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-emerald-600/15 text-sm font-extrabold text-emerald-700 dark:text-emerald-200">
            رها کنید تا تصویر به پیام پیوست شود
          </div>
        )}
        <textarea
          className={inputCls}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void addFiles(e.clipboardData.files); } }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={ph}
          aria-label="متن پیام"
        />
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <span key={i} className="relative overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="تصویر انتخاب‌شده برای ارسال" className="h-16 w-24 border border-neutral-200 object-cover dark:border-neutral-700" />
              <button
                type="button"
                aria-label="حذف تصویر پیوست"
                onClick={() => setImages(images.filter((_, x) => x !== i))}
                className="absolute left-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" aria-label="انتخاب تصویر برای پیوست"
            onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }} />
          <button type="button" className={btnGhost} onClick={() => inputRef.current?.click()}>
            <ImagePlus className="h-4 w-4" /> افزودن تصویر
          </button>
          <span className="text-[11px] leading-5 text-neutral-400">کشیدن‌ورها، پیست با Ctrl+V یا انتخاب فایل — حداکثر ۶ تصویر در هر پیام؛ تصاویر بزرگ خودکار فشرده می‌شوند.</span>
        </div>
        <button type="button" className={btnPrimary} onClick={send} disabled={!text.trim() && images.length === 0}>
          <Send className="h-4 w-4" /> {sendLabel}
        </button>
      </div>
    </div>
  );
}
