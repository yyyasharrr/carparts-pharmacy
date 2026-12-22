"use client";

import { useState } from "react";
import { AlertTriangle, Gauge, RotateCcw, Undo2, Wrench, X } from "lucide-react";
import type { DiagGuide } from "@/lib/data";
import { btnGhost, btnPrimary } from "@/components/ui";

const DANGER_CLS: Record<string, string> = {
  کم: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  متوسط: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  بالا: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
};

/**
 * ویزارد تعاملی عیب‌یابی بر اساس سؤال و جواب؛ در سایت برای مشتری و در پنل برای پیش‌نمایش استفاده می‌شود.
 */
export function DiagnosticWizard({ guide, onClose }: { guide: DiagGuide; onClose?: () => void }) {
  const [stack, setStack] = useState<string[]>([guide.startId]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [diagId, setDiagId] = useState<string | null>(null);

  const currentId = stack[stack.length - 1];
  const node = guide.questions.find((q) => q.id === currentId);
  const diagnosis = guide.diagnoses.find((d) => d.id === diagId);

  const choose = (label: string, next?: string, diagnosisId?: string) => {
    setAnswers((a) => [...a, label]);
    if (diagnosisId) setDiagId(diagnosisId);
    else if (next) setStack((s) => [...s, next]);
  };

  const back = () => {
    if (diagId) {
      setDiagId(null);
      setAnswers((a) => a.slice(0, -1));
      return;
    }
    if (stack.length > 1) {
      setStack((s) => s.slice(0, -1));
      setAnswers((a) => a.slice(0, -1));
    }
  };

  const restart = () => {
    setStack([guide.startId]);
    setAnswers([]);
    setDiagId(null);
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            <Wrench className="h-5 w-5" />
          </span>
          <div>
            <p className="font-bold">عیب‌یابی: {guide.symptom}</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">به سؤال‌ها پاسخ دهید تا علت و راه‌حل مشخص شود</p>
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded-lg p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {answers.length > 0 ? (
        <p className="mt-3 rounded-xl bg-neutral-100 px-3 py-2 text-xs leading-6 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
          پاسخ‌های شما: {answers.join(" ← ")}
        </p>
      ) : null}

      {diagnosis ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/50 dark:bg-emerald-900/10">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold">{diagnosis.title}</h3>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${DANGER_CLS[diagnosis.danger] ?? DANGER_CLS["متوسط"]}`}>
                <AlertTriangle className="h-3.5 w-3.5" /> سطح خطر: {diagnosis.danger}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                <Gauge className="h-3.5 w-3.5" /> دشواری تعمیر: {diagnosis.difficulty}
              </span>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-bold">علت‌های محتمل</p>
            <ul className="space-y-1 text-sm leading-7 text-neutral-600 dark:text-neutral-300">
              {diagnosis.causes.map((c, i) => (
                <li key={i}>• {c}</li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-bold">مراحل رفع مشکل</p>
            <ol className="space-y-1.5 text-sm leading-7 text-neutral-600 dark:text-neutral-300">
              {diagnosis.steps.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="flex h-6 w-6 shrink-0 translate-y-0.5 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>

          {diagnosis.relatedProduct ? (
            <div className="rounded-xl bg-neutral-100 px-3.5 py-3 text-sm dark:bg-neutral-800">
              <span className="font-bold">قطعه مرتبط: </span>
              {diagnosis.relatedProduct}
              <span className="block text-xs text-neutral-400">برای خرید قطعه اصلی با خریدار تماس بگیرید یا از فروشگاه سفارش دهید.</span>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={back}>
              <Undo2 className="h-4 w-4" /> بازگشت به سؤال قبل
            </button>
            <button type="button" className={btnPrimary} onClick={restart}>
              <RotateCcw className="h-4 w-4" /> شروع دوباره عیب‌یابی
            </button>
          </div>
        </div>
      ) : node ? (
        <div className="mt-4">
          <p className="text-xs font-semibold text-neutral-400">سؤال {stack.length} از مسیر عیب‌یابی</p>
          <p className="mt-1 text-base font-bold leading-8">{node.text}</p>
          <div className="mt-3 space-y-2">
            {node.options.map((o, i) => (
              <button key={i} type="button" onClick={() => choose(o.label, o.next, o.diagnosisId)} className={`${btnGhost} w-full justify-start px-4 py-3 text-start text-sm font-semibold`}>
                {o.label}
              </button>
            ))}
          </div>
          {stack.length > 1 ? (
            <button type="button" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-emerald-600" onClick={back}>
              <Undo2 className="h-4 w-4" /> بازگشت به سؤال قبل
            </button>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          ساختار این راهنمای عیب‌یابی ناقص است؛ از مدیریت محتوا بررسی کنید.
        </p>
      )}
    </div>
  );
}
