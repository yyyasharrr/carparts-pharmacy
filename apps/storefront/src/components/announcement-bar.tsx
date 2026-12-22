"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import type { HomeDto } from "../lib/api";
import { toLatinDigits } from "../lib/format";

export function AnnouncementBar({
  announcements,
  texts,
  theme,
}: {
  announcements: HomeDto["announcements"];
  texts: HomeDto["texts"];
  theme: HomeDto["theme"];
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (announcements.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % announcements.length), 3500);
    return () => clearInterval(t);
  }, [announcements.length]);

  const current = announcements[index % Math.max(announcements.length, 1)];
  const tel = `tel:${toLatinDigits(texts.phone).replace(/[^0-9+]/g, "")}`;

  return (
    <div
      className="text-white"
      style={{ background: `linear-gradient(90deg, ${theme.primary}, ${theme.accent})` }}
    >
      <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-xs sm:px-6 sm:text-[13px]">
        <span className="min-w-0 flex-1 truncate text-center font-medium sm:text-start">
          {current ? (
            <a href={current.href} className="hover:underline">
              {current.text}
            </a>
          ) : (
            <span>ارسال سریع به سراسر کشور با گارانتی اصالت کالا</span>
          )}
        </span>
        <a href={tel} className="hidden shrink-0 items-center gap-1.5 font-bold hover:underline sm:inline-flex">
          <Phone className="h-3.5 w-3.5" />
          <span dir="ltr">{texts.phone}</span>
        </a>
      </div>
    </div>
  );
}
