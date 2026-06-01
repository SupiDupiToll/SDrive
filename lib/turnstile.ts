import { env } from "@/lib/env";

type TurnstileVerifyResponse = {
  success: boolean;
  "error-codes"?: string[];
};

export async function verifyTurnstileToken(token: string, ip?: string | null) {
  if (!token.trim()) {
    throw new Error("Turnstile-Token fehlt.");
  }

  if (!env.TURNSTILE_SECRET_KEY) {
    throw new Error("Turnstile ist nicht konfiguriert.");
  }

  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET_KEY);
  body.set("response", token);

  if (ip) {
    body.set("remoteip", ip);
  }

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    },
  );

  const payload = (await response.json().catch(() => null)) as TurnstileVerifyResponse | null;

  if (!response.ok || !payload?.success) {
    const reason = payload?.["error-codes"]?.join(", ") || `Status ${response.status}`;
    throw new Error(`Turnstile-Prüfung fehlgeschlagen: ${reason}`);
  }
}
