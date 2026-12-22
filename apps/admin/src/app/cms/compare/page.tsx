"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Car, Trophy } from "lucide-react";
import { useAdminData } from "@/lib/store";
import type { Vehicle } from "@/lib/data";
import { btnGhost, Card, EmptyState, Field, PageHeader, TableWrap, tdCls, thCls, inputCls } from "@/components/ui";
import { CmsTabs } from "@/components/cms-tabs";

const SPEC_DEFS: Array<{ key: keyof Vehicle; label: string; better?: "max" | "min" }> = [
  { key: "power", label: "قدرت موتور", better: "max" },
  { key: "torque", label: "گشتاور", better: "max" },
  { key: "engineVolume", label: "حجم موتور" },
  { key: "engine", label: "نوع موتور" },
  { key: "gearbox", label: "گیربکس" },
  { key: "fuelConsumption", label: "مصرف سوخت ترکیبی", better: "min" },
  { key: "acceleration", label: "شتاب ۰ تا ۱۰۰ کیلومتر", better: "min" },
  { key: "topSpeed", label: "حداکثر سرعت", better: "max" },
  { key: "tankCapacity", label: "حجم باک" },
  { key: "trunkVolume", label: "حجم صندوق عقب", better: "max" },
  { key: "year", label: "سال‌های تولید" },
];

const NUM_MAP: Array<[RegExp, string]> = [
  [/[۰-۹]/g, "۰۱۲۳۴۵۶۷۸۹"],
  [/[٠-٩]/g, "٠١٢٣٤٥٦٧٨٩"],
];

function parseNum(v?: string): number | null {
  if (!v) return null;
  let s = v;
  for (const [re, digits] of NUM_MAP) s = s.replace(re, (c) => String(digits.indexOf(c)));
  s = s.replace(/٬|,/g, "").replace(/٫/g, ".");
  const m = s.match(/\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

const vehicleLabel = (v: Vehicle) => `${v.brand} ${v.model}${v.trim ? ` — ${v.trim}` : ""}`;

export default function ComparePage() {
  const { data } = useAdminData();
  const [picks, setPicks] = useState<string[]>(["", "", ""]);

  const selected = useMemo(() => {
    const seen = new Set<string>();
    const out: Vehicle[] = [];
    for (const id of picks) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const v = data.vehicles.find((x) => x.id === id);
      if (v) out.push(v);
    }
    return out;
  }, [picks, data.vehicles]);

  const setPick = (i: number, v: string) => setPicks((p) => p.map((x, j) => (j === i ? v : x)));

  const verdicts = useMemo(() => {
    if (selected.length < 2) return [];
    const out: Array<{ label: string; winner: Vehicle; value: string }> = [];
    const rules: Array<{ key: keyof Vehicle; label: string; better: "max" | "min" }> = [
      { key: "power", label: "قوی‌ترین موتور", better: "max" },
      { key: "torque", label: "بیشترین گشتاور", better: "max" },
      { key: "fuelConsumption", label: "کم‌مصرف‌ترین", better: "min" },
      { key: "acceleration", label: "شتاب بهتر", better: "min" },
      { key: "trunkVolume", label: "صندوق جادارتر", better: "max" },
    ];
    for (const r of rules) {
      let bestIdx = -1;
      let bestVal: number | null = null;
      selected.forEach((v, i) => {
        const n = parseNum(String(v[r.key] ?? ""));
        if (n === null) return;
        if (bestVal === null || (r.better === "max" ? n > bestVal : n < bestVal)) {
          bestVal = n;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0) out.push({ label: r.label, winner: selected[bestIdx], value: String(selected[bestIdx][r.key] ?? "") });
    }
    return out;
  }, [selected]);

  return (
    <section className="space-y-4">
      <CmsTabs />
      <PageHeader
        title="مقایسه فنی خودروها"
        description="مقایسه جامع و رو‌در‌رو مشخصات فنی خودروها برای صفحه مشتری سایت؛ تا سه خودرو انتخاب کنید، مشخصات متفاوت و گزینه برتر هر بخش خودکار مشخص می‌شود."
      />

      <Card className="grid gap-3 p-4 sm:grid-cols-3">
        {(["خودروی اول", "خودروی دوم", "خودروی سوم (اختیاری)"] as const).map((label, i) => (
          <Field key={label} label={label}>
            <select className={inputCls} value={picks[i]} onChange={(e) => setPick(i, e.target.value)}>
              <option value="">انتخاب خودرو…</option>
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>
              ))}
            </select>
          </Field>
        ))}
        <p className="text-xs leading-6 text-neutral-400 sm:col-span-3">
          مشخصات فنی از کاتالوگ خودروها تأمین می‌شود؛ برای کامل یا ویرایش کردن هر خودرو به «محصولات و موجودی ← فیت‌منت» بروید.
          <Link href="/products/fitment" className="ms-2 inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline">
            <Car className="h-3.5 w-3.5" /> کاتالوگ و فیت‌منت خودروها
          </Link>
        </p>
      </Card>

      {selected.length < 2 ? (
        <EmptyState text="برای شروع مقایسه، دست‌کم دو خودرو انتخاب کنید." />
      ) : selected.length === 1 ? null : (
        <>
          {verdicts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {verdicts.map((v) => (
                <span key={v.label} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                  <Trophy className="h-3.5 w-3.5" />
                  {v.label}: {vehicleLabel(v.winner)} ({v.value})
                </span>
              ))}
            </div>
          )}

          <TableWrap minWidth="720px">
            <thead>
              <tr>
                <th className={thCls}>مشخصات فنی</th>
                {selected.map((v) => (
                  <th key={v.id} className={thCls}>
                    <span className="font-bold">{vehicleLabel(v)}</span>
                    <span className="block text-[11px] font-normal text-neutral-400">{v.year} — {v.engine}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {SPEC_DEFS.map((def) => {
                const values = selected.map((v) => String(v[def.key] ?? "").trim());
                const present = values.filter(Boolean);
                const differs = present.length > 1 && new Set(present).size > 1;
                let bestIdxs = new Set<number>();
                if (def.better && selected.length > 1) {
                  const nums = selected.map((v) => parseNum(String(v[def.key] ?? "")));
                  const valid = nums.filter((n): n is number => n !== null);
                  if (valid.length > 1) {
                    const best = def.better === "max" ? Math.max(...valid) : Math.min(...valid);
                    bestIdxs = new Set(nums.map((n, i) => (n === best ? i : -1)).filter((i) => i >= 0));
                    if (bestIdxs.size === selected.length) bestIdxs = new Set();
                  }
                }
                return (
                  <tr key={def.key} className="align-top">
                    <td className={`${tdCls} font-semibold`}>{def.label}</td>
                    {selected.map((v, i) => (
                      <td
                        key={v.id}
                        className={`${tdCls} ${bestIdxs.has(i) ? "bg-emerald-50 font-bold dark:bg-emerald-900/20" : differs ? "bg-amber-50 font-semibold dark:bg-amber-900/20" : ""}`}
                      >
                        <span className="whitespace-normal">{values[i] || "—"}</span>
                        {bestIdxs.has(i) ? (
                          <span className="mt-1 block w-fit rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">بهترین</span>
                        ) : null}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-100 ring-1 ring-amber-300 dark:bg-amber-900/40" /> مشخصات متفاوت</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-100 ring-1 ring-emerald-300 dark:bg-emerald-900/40" /> گزینه برتر این بخش</span>
            <span>اعداد تقریبی و بر اساس کاتالوگ رسمی/بازار هستند.</span>
          </p>
        </>
      )}

      {selected.length >= 2 ? (
        <div className="flex justify-end">
          <Link href="/products/fitment" className={btnGhost}>مدیریت مشخصات خودروها در فیت‌منت</Link>
        </div>
      ) : null}
    </section>
  );
}
