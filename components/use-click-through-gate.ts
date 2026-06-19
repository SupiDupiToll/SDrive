"use client";

import { useCallback, useState } from "react";

const DEFAULT_UNLOCK_URL = "https://omg10.com/4/11095934";

export function useClickThroughGate(unlockUrl: string = DEFAULT_UNLOCK_URL) {
  const [unlocked, setUnlocked] = useState(false);

  const rememberUnlocked = useCallback(() => {
    setUnlocked(true);
  }, []);

  const resetUnlocked = useCallback(() => {
    setUnlocked(false);
  }, []);

  const openUnlockLink = useCallback(() => {
    window.open(unlockUrl, "_blank", "noopener,noreferrer");
    rememberUnlocked();
  }, [rememberUnlocked, unlockUrl]);

  return {
    openUnlockLink,
    resetUnlocked,
    rememberUnlocked,
    unlocked,
  };
}
