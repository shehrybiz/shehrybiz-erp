"use client";

import { useEffect, useState } from "react";

type UseAutoDraftOptions<T> = {
  key: string;
  initial: T;
  debounceMs?: number;
};

function readDraft<T>(storageKey: string, initial: T): T {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return { ...initial, ...JSON.parse(raw) } as T;
  } catch {
    // ignore corrupt drafts
  }
  return initial;
}

export function useAutoDraft<T>({
  key,
  initial,
  debounceMs = 400,
}: UseAutoDraftOptions<T>) {
  const storageKey = `shehrybiz:draft:${key}`;
  const [value, setValue] = useState<T>(() => readDraft(storageKey, initial));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        // quota / private mode
      }
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [value, storageKey, debounceMs]);

  function clearDraft() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setValue(initial);
  }

  return { value, setValue, clearDraft, hydrated: true };
}
