"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { HomeDto } from "../lib/api";

export function Faq({ items }: { items: HomeDto["faqs"] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      {items.map((f) => {
        const isOpen = open === f.id;
        return (
          <div key={f.id} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
            <button
              onClick={() => setOpen(isOpen ? null : f.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start font-bold hover:bg-neutral-50 dark:hover:bg-neutral-800"
              aria-expanded={isOpen}
            >
              <span>{f.question}</span>
              <ChevronDown className={`h-5 w-5 shrink-0 text-neutral-400 transition ${isOpen ? "rotate-180" : ""}`} />
            </button>
            {isOpen ? <p className="border-t border-neutral-100 px-4 py-3 text-sm leading-7 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">{f.answer}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
