"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { seedData, productImages, productVideos, type AdminData } from "./data";

export type CollectionName =
  | "products" | "vehicles" | "categories" | "packs" | "movements"
  | "orders" | "customers" | "tickets" | "returns" | "wholesaleApps"
  | "transactions" | "expenses" | "staff" | "audit" | "integrations" | "articles" | "diagnostics";

interface AdminStore {
  data: AdminData;
  hydrated: boolean;
  update: (collection: CollectionName, id: string, patch: Record<string, unknown>) => void;
  add: (collection: CollectionName, item: Record<string, unknown>) => void;
  remove: (collection: CollectionName, id: string) => void;
  setCms: (patch: Partial<AdminData["cms"]>) => void;
  setStore: (patch: Partial<AdminData["store"]>) => void;
  log: (action: string, entity: string, opts?: { level?: "info" | "warn" | "error"; actor?: string; details?: string }) => void;
  prependTx: (tx: Record<string, unknown>) => void;
  resetData: () => void;
}

const Ctx = createContext<AdminStore | null>(null);
const STORAGE_KEY = "dk-admin-data-v5";

let auditSeq = 1000;
const nextId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${(auditSeq++).toString(36)}`;

const SEED_LOG_OFFSETS: Record<string, number> = {
  a1: 3600000, a2: 4320000, a3: 9000000, a4: 16200000, a5: 16920000, a6: 97200000,
  a7: 97200000, a8: 108000000, a9: 208800000, a10: 205200000, a11: 302400000, a12: 399600000,
};

function relLogTime(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const time = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(d);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diff <= 0) return `امروز ${time}`;
  if (diff === 1) return `دیروز ${time}`;
  return `${new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short" }).format(d)} ${time}`;
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AdminData>(() => seedData());
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let initial: AdminData | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminData;
        if (parsed && Array.isArray(parsed.products) && parsed.cms && parsed.store) {
          initial = parsed;
        }
      }
    } catch {
      /* داده خراب بود؛ همان seed می‌ماند */
    }
    const base = initial ?? seedData();
    const seedDefaults = seedData();
    if (!Array.isArray(base.articles)) base.articles = seedDefaults.articles;
    if (!Array.isArray(base.diagnostics)) base.diagnostics = seedDefaults.diagnostics;
    const mergedVehicles = [...base.vehicles];
    for (const sv of seedDefaults.vehicles) {
      const vi = mergedVehicles.findIndex((v) => v.id === sv.id);
      if (vi >= 0) mergedVehicles[vi] = { ...sv, ...mergedVehicles[vi] };
      else mergedVehicles.push(sv);
    }
    setData({
      ...base,
      vehicles: mergedVehicles,
      products: base.products.map((pr) => {
        const imgs = productImages(pr);
        const vids = productVideos(pr);
        const wStock = pr.wholesaleStock ?? pr.stock;
        const units = (pr.saleUnits ?? []).map((u) => (u.wholesaleStock === undefined ? { ...u, wholesaleStock: u.stock } : u));
        const unitsUnchanged = (pr.saleUnits ?? []).every((u, i) => u === units[i]);
        if (imgs.length === (pr.images?.length ?? 0) && vids.length === (pr.videos?.length ?? 0) && (pr.image ?? "") === (imgs[0] ?? "") && (pr.video ?? "") === (vids[0] ?? "") && pr.wholesaleStock !== undefined && unitsUnchanged) return pr;
        return { ...pr, images: imgs, videos: vids, image: imgs[0] ?? "", video: vids[0] ?? "", wholesaleStock: wStock, saleUnits: units };
      }),
      audit: base.audit.map((e) => (e.ts || !SEED_LOG_OFFSETS[e.id] ? e : { ...e, ts: Date.now() - SEED_LOG_OFFSETS[e.id] })),
    });
    hydratedRef.current = true;
    setHydrated(true);
    try {
      if (!sessionStorage.getItem("dk-login-logged")) {
        sessionStorage.setItem("dk-login-logged", "1");
        const ts = Date.now();
        setData((prev) => ({
          ...prev,
          audit: [
            { id: nextId("a"), actor: "مدیر کل", action: "ورود به پنل مدیریت", entity: "امنیت", time: relLogTime(ts), ts, level: "info" as const, device: navigator.userAgent.includes("Mobi") ? "موبایل" : "دسکتاپ" },
            ...prev.audit,
          ].slice(0, 300),
        }));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* پر بودن حافظه مرورگر */
    }
  }, [data]);

  const log = useCallback((action: string, entity: string, opts?: { level?: "info" | "warn" | "error"; actor?: string; details?: string }) => {
    const ts = Date.now();
    setData((prev) => ({
      ...prev,
      audit: [
        {
          id: nextId("a"),
          actor: opts?.actor ?? "مدیر کل",
          action,
          entity,
          time: relLogTime(ts),
          ts,
          level: opts?.level ?? "info",
          details: opts?.details,
          device: typeof navigator !== "undefined" ? (navigator.userAgent.includes("Mobi") ? "موبایل" : "دسکتاپ") : undefined,
        },
        ...prev.audit,
      ].slice(0, 300),
    }));
  }, []);

  const update = useCallback<AdminStore["update"]>((collection, id, patch) => {
    setData((prev) => ({
      ...prev,
      [collection]: (prev[collection] as unknown as Array<Record<string, unknown>>).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }, []);

  const add = useCallback<AdminStore["add"]>((collection, item) => {
    setData((prev) => ({
      ...prev,
      [collection]: [item, ...(prev[collection] as unknown[])],
    }));
  }, []);

  const remove = useCallback<AdminStore["remove"]>((collection, id) => {
    setData((prev) => ({
      ...prev,
      [collection]: (prev[collection] as unknown as Array<Record<string, unknown>>).filter(
        (item) => item.id !== id,
      ),
    }));
  }, []);

  const setCms = useCallback((patch: Partial<AdminData["cms"]>) => {
    setData((prev) => ({ ...prev, cms: { ...prev.cms, ...patch } }));
  }, []);

  const setStore = useCallback((patch: Partial<AdminData["store"]>) => {
    setData((prev) => ({ ...prev, store: { ...prev.store, ...patch } }));
  }, []);

  const prependTx = useCallback((tx: Record<string, unknown>) => {
    setData((prev) => ({ ...prev, transactions: [tx as never, ...prev.transactions] }));
  }, []);

  const resetData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setData(seedData());
  }, []);

  return (
    <Ctx.Provider
      value={{ data, hydrated, update, add, remove, setCms, setStore, log, prependTx, resetData }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAdminData(): AdminStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdminData باید داخل AdminDataProvider استفاده شود");
  return ctx;
}

export { nextId };
