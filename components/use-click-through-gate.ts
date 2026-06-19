"use client";

import { useCallback, useState } from "react";

const DEFAULT_UNLOCK_URL = "https://omg10.com/4/11095934";
const DEFAULT_STORAGE_KEY = "drive-hub:click-through-unlocked";

export function useClickThroughGate(
  storageKey: string = DEFAULT_STORAGE_KEY,
  unlockUrl: string = DEFAULT_UNLOCK_URL,
) {
  const [unlocked, setUnlocked] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    try {
      return window.sessionStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });

  const rememberUnlocked = useCallback(() => {
    setUnlocked(true);

    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }, [storageKey]);

  const openUnlockLink = useCallback(() => {
    window.open(unlockUrl, "_blank", "noopener,noreferrer");
    rememberUnlocked();
  }, [rememberUnlocked, unlockUrl]);

  return {
    openUnlockLink,
    rememberUnlocked,
    unlocked,
  };
}
