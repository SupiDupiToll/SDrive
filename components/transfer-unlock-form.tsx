"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SmartAdLink } from "@/components/smart-ad-link";

type TransferUnlockFormProps = {
  token: string;
};

export function TransferUnlockForm({ token }: TransferUnlockFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/transfers/${token}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          payload?.error || "Passwort konnte nicht geprüft werden.",
        );
      }

      setPassword("");
      router.refresh();
    } catch (unlockError) {
      setError(
        unlockError instanceof Error
          ? unlockError.message
          : "Passwort konnte nicht geprüft werden.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="transfer-unlock-card"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div>
        <p className="eyebrow">Geschützt</p>
        <strong>Passwort nötig</strong>
        <p>
          Dieser Transfer ist mit einem{" "}
          <SmartAdLink href="https://omg10.com/4/11095934">
            Passwort
          </SmartAdLink>{" "}
          gesichert.
        </p>
      </div>

      <label>
        <span>Passwort</span>
        <input
          autoComplete="current-password"
          onChange={(event) => setPassword(event.currentTarget.value)}
          placeholder="Passwort eingeben"
          type="password"
          value={password}
        />
      </label>

      {error ? <p className="status status-error">{error}</p> : null}

      <button className="primary-button" disabled={busy} type="submit">
        {busy ? "Prüfe..." : "Entsperren"}
      </button>
    </form>
  );
}
