import { Construction } from "lucide-react";

interface SectionPlaceholderProps {
  title: string;
  description: string;
  items: string[];
  phase: string;
}

export function SectionPlaceholder({
  title,
  description,
  items,
  phase,
}: SectionPlaceholderProps) {
  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-extrabold">{title}</h2>
        <p className="mt-1 text-sm leading-7 text-neutral-600 dark:text-neutral-300">
          {description}
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
          <Construction className="h-4 w-4" />
          {phase}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div
            key={item}
            className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <span className="text-sm font-medium">{item}</span>
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              به‌زودی
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
