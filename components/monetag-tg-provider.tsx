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
import { useTelegram } from "@/components/telegram-provider";

const TG_ZONE_ID = process.env.NEXT_PUBLIC_MONETAG_TG_ZONE_ID ?? "";
const SDK_FN_NAME = TG_ZONE_ID ? `show_${TG_ZONE_ID}` : "";

interface MonetagTGContextValue {
  ready: boolean;
  showInterstitial: () => Promise<void>;
  showRewardedPopup: () => Promise<void>;
  showAllFormats: () => Promise<void>;
  setupAutoInterstitial: (intervalMinutes: number) => void;
  clearAutoInterstitial: () => void;
}

const MonetagTGContext = createContext<MonetagTGContextValue>({
  ready: false,
  showInterstitial: async () => {},
  showRewardedPopup: async () => {},
  showAllFormats: async () => {},
  setupAutoInterstitial: () => {},
  clearAutoInterstitial: () => {},
});

export function useMonetagTG() {
  return useContext(MonetagTGContext);
}

type ShowFn = (options?: unknown) => Promise<unknown>;

function getShowFn(): ShowFn | null {
  if (typeof window !== "undefined" && SDK_FN_NAME) {
    const w = window as unknown as Record<string, unknown>;
    const fn = w[SDK_FN_NAME];
    if (typeof fn === "function") {
      return fn as ShowFn;
    }
  }
  return null;
}

export function MonetagTGProvider({ children }: { children: ReactNode }) {
  const { isInTelegram } = useTelegram();
  const [ready, setReady] = useState(false);
  const autoIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scriptLoaded = useRef(false);

  useEffect(() => {
    if (!isInTelegram || !TG_ZONE_ID || scriptLoaded.current) return;
    scriptLoaded.current = true;

    const existing = document.querySelector(
      `script[data-zone="${TG_ZONE_ID}"]`,
    );
    if (existing) {
      setReady(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "//libtl.com/sdk.js";
    script.dataset.zone = TG_ZONE_ID;
    script.dataset.sdk = SDK_FN_NAME;
    script.async = true;

    script.onload = () => setReady(true);
    script.onerror = () => setReady(false);

    document.head.appendChild(script);
  }, [isInTelegram]);

  useEffect(() => {
    return () => {
      if (autoIntervalRef.current) {
        clearInterval(autoIntervalRef.current);
      }
    };
  }, []);

  const showInterstitial = useCallback(async (): Promise<void> => {
    const fn = getShowFn();
    if (!fn) return;
    await fn().catch(() => {});
  }, []);

  const showRewardedPopup = useCallback(async (): Promise<void> => {
    const fn = getShowFn();
    if (!fn) return;
    await fn("pop").catch(() => {});
  }, []);

  const showAllFormats = useCallback(async (): Promise<void> => {
    const fn = getShowFn();
    if (!fn) return;
    await fn().catch(() => {});
    await fn("pop").catch(() => {});
  }, []);

  const setupAutoInterstitial = useCallback(
    (intervalMinutes: number) => {
      clearAutoInterstitial();
      if (!ready || intervalMinutes <= 0) return;

      const fn = getShowFn();
      if (fn) {
        fn({
          type: "inApp",
          inAppSettings: {
            frequency: 3,
            capping: 0.1,
            interval: 20,
            timeout: 3,
            everyPage: false,
          },
        }).catch(() => {});
      }

      autoIntervalRef.current = setInterval(() => {
        showInterstitial();
      }, intervalMinutes * 60 * 1000);
    },
    [ready, showInterstitial],
  );

  function clearAutoInterstitial() {
    if (autoIntervalRef.current) {
      clearInterval(autoIntervalRef.current);
      autoIntervalRef.current = null;
    }
  }

  return (
    <MonetagTGContext.Provider
      value={{
        ready: ready && isInTelegram && !!TG_ZONE_ID,
        showInterstitial,
        showRewardedPopup,
        showAllFormats,
        setupAutoInterstitial,
        clearAutoInterstitial,
      }}
    >
      {children}
    </MonetagTGContext.Provider>
  );
}
