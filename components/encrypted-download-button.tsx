"use client";

import { useState } from "react";

type Props = {
  fileId: string;
  token?: string | null;
  label?: string;
};

function openDirectFile(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.click();
}

export function EncryptedDownloadButton({
  fileId,
  token,
  label = "Download",
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);

    try {
      const url = token
        ? `/d/${encodeURIComponent(token)}`
        : `/api/files/${fileId}/download`;
      openDirectFile(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="primary-button" disabled={busy} onClick={() => void handleDownload()} type="button">
        {busy ? "Arbeitet..." : label}
      </button>
      {error ? <p className="status status-error" style={{ marginTop: 10 }}>{error}</p> : null}
    </div>
  );
}
