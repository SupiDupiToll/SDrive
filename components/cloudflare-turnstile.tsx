"use client";

import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type CloudflareTurnstileProps = {
  siteKey: string;
  onToken: (token: string | null) => void;
  onError?: (message: string) => void;
  className?: string;
};

export function CloudflareTurnstile({
  siteKey,
  onToken,
  onError,
  className,
}: CloudflareTurnstileProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onErrorRef = useRef(onError);
  const [loaded, setLoaded] = useState(false);
  const id = useId();

  useEffect(() => {
    onTokenRef.current = onToken;
    onErrorRef.current = onError;
  }, [onError, onToken]);

  useEffect(() => {
    if (!loaded || !containerRef.current || !window.turnstile) {
      return;
    }

    if (widgetIdRef.current) {
      window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      theme: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
      callback: (token: string) => {
        onTokenRef.current(token);
      },
      "expired-callback": () => {
        onTokenRef.current(null);
      },
      "error-callback": () => {
        onTokenRef.current(null);
        onErrorRef.current?.("Turnstile konnte nicht geladen werden.");
      },
    });

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [loaded, siteKey]);

  return (
    <div className={className}>
      <Script
        id={`turnstile-script-${id}`}
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setLoaded(true)}
      />
      <div ref={containerRef} />
    </div>
  );
}
