export interface TelegramWebApp {
  initData: string;
  initDataUnsafe: {
    query_id?: string;
    user?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
      is_premium?: boolean;
    };
    auth_date?: string;
    hash?: string;
  };
  version: string;
  platform: string;
  colorScheme: "light" | "dark";
  themeParams: {
    bg_color?: string;
    text_color?: string;
    hint_color?: string;
    link_color?: string;
    button_color?: string;
    button_text_color?: string;
    secondary_bg_color?: string;
    header_bg_color?: string;
    accent_text_color?: string;
    section_bg_color?: string;
    section_header_text_color?: string;
    section_separator_color?: string;
    subtitle_text_color?: string;
    destructive_text_color?: string;
  };
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  isClosingConfirmationEnabled: boolean;

  expand(): void;
  close(): void;
  ready(): void;
  showConfirm(message: string, callback?: (confirmed: boolean) => void): void;
  showAlert(message: string, callback?: () => void): void;
  enableClosingConfirmation(): void;
  disableClosingConfirmation(): void;
  onEvent(eventType: string, callback: (...args: unknown[]) => void): void;
  offEvent(eventType: string, callback: (...args: unknown[]) => void): void;
  sendData(data: string): void;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  setBottomBarColor(color: string): void;
  HapticFeedback?: {
    impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(type: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };

  BackButton: {
    isVisible: boolean;
    show(): void;
    hide(): void;
    onClick(callback: () => void): void;
    offClick(callback: () => void): void;
  };

  MainButton: {
    text: string;
    color: string;
    textColor: string;
    isVisible: boolean;
    isActive: boolean;
    isProgressVisible: boolean;
    setText(text: string): void;
    setColor(color: string): void;
    setTextColor(color: string): void;
    show(): void;
    hide(): void;
    enable(): void;
    disable(): void;
    showProgress(leaveActive: boolean): void;
    hideProgress(): void;
    onClick(callback: () => void): void;
    offClick(callback: () => void): void;
  };

  SettingsButton?: {
    isVisible: boolean;
    show(): void;
    hide(): void;
    onClick(callback: () => void): void;
    offClick(callback: () => void): void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

export function isTelegram(): boolean {
  return typeof window !== "undefined" && !!window.Telegram?.WebApp;
}

export function getTelegram(): TelegramWebApp | null {
  if (isTelegram()) {
    return window.Telegram!.WebApp;
  }
  return null;
}

export function getTelegramUser() {
  const tg = getTelegram();
  return tg?.initDataUnsafe?.user ?? null;
}

export function expandTelegramApp(): void {
  const tg = getTelegram();
  tg?.expand();
}

export function telegramReady(): void {
  const tg = getTelegram();
  tg?.ready();
}

export function syncTelegramTheme(driveDark: boolean): void {
  const tg = getTelegram();
  if (!tg) return;

  const html = document.documentElement;
  if (tg.colorScheme === "dark" || driveDark) {
    html.classList.add("drive-dark");
    html.style.colorScheme = "dark";
  } else {
    html.classList.remove("drive-dark");
    html.style.colorScheme = "light";
  }
}

export function applyTelegramThemeParams(): void {
  const tg = getTelegram();
  if (!tg?.themeParams) return;

  const p = tg.themeParams;
  const style = document.createElement("style");
  style.id = "telegram-theme-vars";
  style.textContent = `
    :root {
      --tg-bg-color: ${p.bg_color ?? "var(--bg)"};
      --tg-text-color: ${p.text_color ?? "var(--text)"};
      --tg-hint-color: ${p.hint_color ?? "var(--muted)"};
      --tg-link-color: ${p.link_color ?? "var(--accent)"};
      --tg-button-color: ${p.button_color ?? "var(--accent)"};
      --tg-button-text-color: ${p.button_text_color ?? "#ffffff"};
      --tg-secondary-bg-color: ${p.secondary_bg_color ?? "var(--surface-muted)"};
      --tg-header-bg-color: ${p.header_bg_color ?? "var(--surface)"};
      --tg-accent-text-color: ${p.accent_text_color ?? "var(--accent)"};
      --tg-section-bg-color: ${p.section_bg_color ?? "var(--surface)"};
      --tg-section-header-text-color: ${p.section_header_text_color ?? "var(--text-strong)"};
      --tg-section-separator-color: ${p.section_separator_color ?? "var(--surface-border)"};
      --tg-subtitle-text-color: ${p.subtitle_text_color ?? "var(--muted)"};
      --tg-destructive-text-color: ${p.destructive_text_color ?? "var(--danger)"};
    }
  `;

  const existing = document.getElementById("telegram-theme-vars");
  if (existing) {
    existing.replaceWith(style);
  } else {
    document.head.appendChild(style);
  }
}
