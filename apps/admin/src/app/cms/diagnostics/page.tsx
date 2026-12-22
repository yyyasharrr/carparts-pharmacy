"use client";

import { useState } from "react";
import { ChevronDown, Eye, ListTree, Plus, Trash2, Wrench } from "lucide-react";
import { useAdminData, nextId } from "@/lib/store";
import { formatNum, type DiagGuide } from "@/lib/data";
import { DiagnosticWizard } from "@/components/diagnostic-wizard";
import { Badge, btnGhost, btnPrimary, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const emptyDiagForm = () => ({
  symptom: "", description: "",
  question: "", optA: "", optB: "",
  diagATitle: "", diagACauses: "", diagASteps: "", diagARelated: "",
  diagBTitle: "", diagBCauses: "", diagBSteps: "", diagBRelated: "",
  difficulty: "متوسط", danger: "متوسط",
});

export default function DiagnosticsPage() {
  const { data, add, remove, update, log } = useAdminData();
  const [previewGuide, setPreviewGuide] = useState<DiagGuide | null>(null);
  const [openTreeId, setOpenTreeId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(emptyDiagForm());

  const toggleActive = (g: DiagGuide) => {
    update("diagnostics", g.id, { active: !g.active });
    log(`${g.active ? "غیرفعال‌کردن" : "فعال‌کردن"} راهنمای عیب‌یابی «${g.symptom}» در سایت`, "محتوای سایت");
  };

  const createGuide = () => {
    if (!form.symptom.trim() || !form.question.trim() || !form.optA.trim() || !form.optB.trim() || !form.diagATitle.trim() || !form.diagBTitle.trim()) return;
    const dA = nextId("dd");
    const dB = nextId("dd");
    const guide: DiagGuide = {
      id: nextId("dg"),
      symptom: form.symptom.trim(),
      description: form.description.trim(),
      active: true,
      startId: "q1",
      questions: [
        {
          id: "q1",
          text: form.question.trim(),
          options: [
            { label: form.optA.trim(), diagnosisId: dA },
            { label: form.optB.trim(), diagnosisId: dB },
          ],
        },
      ],
      diagnoses: [
        { id: dA, title: form.diagATitle.trim(), causes: lines(form.diagACauses), steps: lines(form.diagASteps), relatedProduct: form.diagARelated.trim(), difficulty: form.difficulty, danger: form.danger as "کم" | "متوسط" | "بالا" },
        { id: dB, title: form.diagBTitle.trim(), causes: lines(form.diagBCauses), steps: lines(form.diagBSteps), relatedProduct: form.diagBRelated.trim(), difficulty: form.difficulty, danger: form.danger as "کم" | "متوسط" | "بالا" },
      ],
    };
    add("diagnostics", guide as unknown as Record<string, unknown>);
    log(`افزودن راهنمای عیب‌یابی «${guide.symptom}»`, "محتوای سایت");
    setForm(emptyDiagForm());
    setAddOpen(false);
  };

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader
        title="عیب‌یابی هوشمند (سؤال و جواب)"
        description="راهنمای عیب‌یابی تعاملی در سایت: مشتری علامت را انتخاب می‌کند، به سؤال‌ها پاسخ می‌دهد و در پایان علت، مراحل رفع مشکل و قطعه مرتبط را می‌بیند. ساختار هر راهنما درختی از سؤال‌ها و نتایج است."
        action={<button className={btnPrimary} onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> راهنمای جدید</button>}
      />

      <Card className="border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-900/10">
        <p className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200"><Wrench className="h-4 w-4" /> تجربه مشتری در سایت</p>
        <p className="mt-1 text-sm leading-7 text-emerald-700 dark:text-emerald-300">
          با دکمه «پیش‌نمایش ویزارد» روی هر راهنما، دقیقاً همان تجربه‌ای را ببینید که مشتری در سایت دارد: انتخاب علامت، پاسخ به سؤال‌ها و رسیدن به تشخیص نهایی با علت‌ها و مراحل تعمیر.
        </p>
      </Card>

      {data.diagnostics.length === 0 ? (
        <EmptyState text="راهنمای عیب‌یابی ثبت نشده است. با دکمه «راهنمای جدید» اولین راهنما را بسازید." />
      ) : (
        <div className="space-y-3">
          {data.diagnostics.map((g) => (
            <Card key={g.id} className="p-4">
              <div className="flex flex-wrap items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  <Wrench className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{g.symptom}</p>
                  <p className="mt-0.5 text-sm leading-6 text-neutral-500 dark:text-neutral-400">{g.description}</p>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-neutral-400">
                    <span>{formatNum(g.questions.length)} سؤال</span>
                    <span>{formatNum(g.diagnoses.length)} نتیجه تشخیص</span>
                  </p>
                </div>
                <button type="button" onClick={() => toggleActive(g)} title="فعال/غیرفعال در سایت"><Badge>{g.active ? "فعال در سایت" : "غیرفعال"}</Badge></button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                <button type="button" className={btnPrimary} onClick={() => setPreviewGuide(g)}>
                  <Eye className="h-4 w-4" /> پیش‌نمایش ویزارد مشتری
                </button>
                <button type="button" className={btnGhost} onClick={() => setOpenTreeId(openTreeId === g.id ? null : g.id)}>
                  <ListTree className="h-4 w-4" /> ساختار سؤال‌وجواب
                  <ChevronDown className={`h-4 w-4 transition ${openTreeId === g.id ? "rotate-180" : ""}`} />
                </button>
                <button type="button" className="ms-auto rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => setDeleteId(g.id)} aria-label={`حذف راهنمای ${g.symptom}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {openTreeId === g.id ? (
                <div className="mt-3 space-y-2 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/60">
                  {g.questions.map((q, qi) => (
                    <div key={q.id} className="rounded-lg bg-white p-3 text-sm dark:bg-neutral-900">
                      <p className="font-semibold">سؤال {formatNum(qi + 1)}: {q.text}</p>
                      <ul className="mt-1.5 space-y-1 text-neutral-500 dark:text-neutral-400">
                        {q.options.map((o, oi) => {
                          const nextQ = o.next ? g.questions.find((x) => x.id === o.next) : null;
                          const diag = o.diagnosisId ? g.diagnoses.find((x) => x.id === o.diagnosisId) : null;
                          return (
                            <li key={oi}>← «{o.label}» {nextQ ? `→ سؤال: ${nextQ.text}` : diag ? `→ نتیجه: ${diag.title}` : ""}</li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      {/* پیش‌نمایش ویزارد مشتری */}
      <Modal open={!!previewGuide} onClose={() => setPreviewGuide(null)} title="پیش‌نمایش تجربه مشتری — عیب‌یابی هوشمند">
        {previewGuide ? <DiagnosticWizard key={previewGuide.id} guide={previewGuide} onClose={() => setPreviewGuide(null)} /> : null}
      </Modal>

      {/* ساخت راهنمای جدید */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="راهنمای عیب‌یابی جدید"
        wide
        footer={
          <>
            <button className={btnPrimary} onClick={createGuide}>ساخت راهنما</button>
            <button className={btnGhost} onClick={() => setAddOpen(false)}>انصراف</button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="rounded-xl bg-neutral-100 px-3 py-2 text-xs leading-6 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
            راهنمای پایه با یک سؤال و دو نتیجه ساخته می‌شود؛ سؤال‌ها و نتایج بیشتر را می‌توانید از پایگاه داده/ویرایشگر درختی در فاز بعد اضافه کنید. هر علت و هر مرحله را در یک خط بنویسید.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="علامت خرابی *"><input className={inputCls} value={form.symptom} onChange={(e) => setForm({ ...form, symptom: e.target.value })} placeholder="مثلاً: استارت نمی‌خورد" /></Field>
            <Field label="توضیح کوتاه"><input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="سؤال اول *"><input className={inputCls} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="گزینه اول *"><input className={inputCls} value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} /></Field>
              <Field label="گزینه دوم *"><input className={inputCls} value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} /></Field>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800">
              <p className="text-sm font-bold">نتیجه اول (برای گزینه اول) *</p>
              <Field label="عنوان تشخیص"><input className={inputCls} value={form.diagATitle} onChange={(e) => setForm({ ...form, diagATitle: e.target.value })} /></Field>
              <Field label="علت‌های محتمل (هر خط یک علت)"><textarea className={inputCls} rows={3} value={form.diagACauses} onChange={(e) => setForm({ ...form, diagACauses: e.target.value })} /></Field>
              <Field label="مراحل رفع مشکل (هر خط یک مرحله)"><textarea className={inputCls} rows={3} value={form.diagASteps} onChange={(e) => setForm({ ...form, diagASteps: e.target.value })} /></Field>
              <Field label="قطعه مرتبط"><input className={inputCls} value={form.diagARelated} onChange={(e) => setForm({ ...form, diagARelated: e.target.value })} placeholder="مثلاً: باتری ۶۰ آمپر صبا" /></Field>
            </div>
            <div className="space-y-3 rounded-2xl border border-neutral-200 p-3 dark:border-neutral-800">
              <p className="text-sm font-bold">نتیجه دوم (برای گزینه دوم) *</p>
              <Field label="عنوان تشخیص"><input className={inputCls} value={form.diagBTitle} onChange={(e) => setForm({ ...form, diagBTitle: e.target.value })} /></Field>
              <Field label="علت‌های محتمل (هر خط یک علت)"><textarea className={inputCls} rows={3} value={form.diagBCauses} onChange={(e) => setForm({ ...form, diagBCauses: e.target.value })} /></Field>
              <Field label="مراحل رفع مشکل (هر خط یک مرحله)"><textarea className={inputCls} rows={3} value={form.diagBSteps} onChange={(e) => setForm({ ...form, diagBSteps: e.target.value })} /></Field>
              <Field label="قطعه مرتبط"><input className={inputCls} value={form.diagBRelated} onChange={(e) => setForm({ ...form, diagBRelated: e.target.value })} /></Field>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="سطح دشواری تعمیر">
              <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                <option>آسان</option><option>متوسط</option><option>سخت</option>
              </select>
            </Field>
            <Field label="سطح خطر">
              <select className={inputCls} value={form.danger} onChange={(e) => setForm({ ...form, danger: e.target.value })}>
                <option>کم</option><option>متوسط</option><option>بالا</option>
              </select>
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="حذف راهنمای عیب‌یابی"
        description="این راهنما از سایت حذف می‌شود. این کار قابل بازگشت نیست."
        confirmLabel="حذف راهنما"
        onConfirm={() => {
          if (deleteId) {
            const target = data.diagnostics.find((g) => g.id === deleteId);
            remove("diagnostics", deleteId);
            if (target) log(`حذف راهنمای عیب‌یابی «${target.symptom}»`, "محتوای سایت");
          }
          setDeleteId(null);
        }}
      />
    </section>
  );
}
