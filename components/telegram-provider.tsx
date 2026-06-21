"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  isTelegram,
  getTelegram,
  getTelegramUser,
  expandTelegramApp,
  telegramReady,
  syncTelegramTheme,
  applyTelegramThemeParams,
} from "@/lib/telegram";

interface TelegramContextValue {
  isInTelegram: boolean;
  user: {
    id: number;
    firstName: string;
    lastName?: string;
    username?: string;
    languageCode?: string;
  } | null;
  colorScheme: "light" | "dark";
  hapticFeedback: {
    impact: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notification: (type: "error" | "success" | "warning") => void;
    selection: () => void;
  };
  showAlert: (message: string) => Promise<void>;
  showConfirm: (message: string) => Promise<boolean>;
}

const TelegramContext = createContext<TelegramContextValue>({
  isInTelegram: false,
  user: null,
  colorScheme: "light",
  hapticFeedback: {
    impact: () => {},
    notification: () => {},
    selection: () => {},
  },
  showAlert: async () => {},
  showConfirm: async () => false,
});

export function useTelegram() {
  return useContext(TelegramContext);
}

export function TelegramProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  const applyTheme = useCallback(() => {
    const tg = getTelegram();
    if (!tg) return;

    const isDark = tg.colorScheme === "dark";
    syncTelegramTheme(isDark);
    applyTelegramThemeParams();
  }, []);

  useEffect(() => {
    if (!isTelegram()) return;

    const tg = getTelegram()!;

    try {
      document.documentElement.classList.add("is-telegram");

      telegramReady();
      expandTelegramApp();
      applyTheme();

      tg.onEvent("themeChanged", applyTheme);

      if (tg.BackButton) {
        tg.BackButton.onClick(() => {
          window.history.back();
        });
      }

      setReady(true);
    } catch {
      setReady(false);
    }

    return () => {
      try {
        document.documentElement.classList.remove("is-telegram");
        tg.offEvent("themeChanged", applyTheme);
      } catch {
        // cleanup
      }
    };
  }, [applyTheme]);

  const tgUser = getTelegramUser();
  const tg = isTelegram() ? getTelegram() : null;

  const value: TelegramContextValue = {
    isInTelegram: ready && isTelegram(),
    user: tgUser
      ? {
          id: tgUser.id,
          firstName: tgUser.first_name,
          lastName: tgUser.last_name,
          username: tgUser.username,
          languageCode: tgUser.language_code,
        }
      : null,
    colorScheme: tg?.colorScheme ?? "light",
    hapticFeedback: {
      impact: (style) => {
        try {
          tg?.HapticFeedback?.impactOccurred(style);
        } catch {}
      },
      notification: (type) => {
        try {
          tg?.HapticFeedback?.notificationOccurred(type);
        } catch {}
      },
      selection: () => {
        try {
          tg?.HapticFeedback?.selectionChanged();
        } catch {}
      },
    },
    showAlert: async (message) => {
      return new Promise((resolve) => {
        try {
          tg?.showAlert(message, resolve);
        } catch {
          resolve();
        }
      });
    },
    showConfirm: async (message) => {
      return new Promise((resolve) => {
        try {
          tg?.showConfirm(message, (confirmed) => resolve(confirmed));
        } catch {
          resolve(false);
        }
      });
    },
  };

  return (
    <TelegramContext.Provider value={value}>
      {children}
    </TelegramContext.Provider>
  );
}
