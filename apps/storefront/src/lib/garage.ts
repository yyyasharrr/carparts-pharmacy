"use client";

import { useSyncExternalStore } from "react";

export const GARAGE_KEY = "dk_vehicle_slug";
export const GARAGE_EVENT = "dk-garage-changed";
export const CART_EVENT = "dk-cart-changed";

export function getGarageSlug(): string {
  try {
    const saved = localStorage.getItem(GARAGE_KEY);
    if (saved) return saved;
  } catch {
    /* ignore */
  }
  const match = /(?:^|;\s*)dk_vehicle=([^;]+)/.exec(document.cookie);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function setGarageSlug(slug: string): void {
  try {
    if (slug) localStorage.setItem(GARAGE_KEY, slug);
    else localStorage.removeItem(GARAGE_KEY);
  } catch {
    /* ignore */
  }
  document.cookie = slug
    ? `dk_vehicle=${encodeURIComponent(slug)}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`
    : "dk_vehicle=; path=/; max-age=0; SameSite=Lax";
  window.dispatchEvent(new CustomEvent(GARAGE_EVENT, { detail: slug }));
}

export function notifyCartChanged(): void {
  window.dispatchEvent(new CustomEvent(CART_EVENT));
}

function subscribeGarage(onStoreChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === GARAGE_KEY) onStoreChange();
  };
  window.addEventListener(GARAGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(GARAGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

const SERVER_SNAPSHOT = "";

export function useGarageSlug(): string {
  return useSyncExternalStore(subscribeGarage, getGarageSlug, () => SERVER_SNAPSHOT);
}
