"use client";

import { useEffect } from "react";

type DriveUploadWaitViewProps = {
  sessionId: string | null;
};

export function DriveUploadWaitView({ sessionId }: DriveUploadWaitViewProps) {
  useEffect(() => {
    if (!sessionId) {
      window.location.replace("/");
      return;
    }

    const storageKey = `drive-upload-complete:${sessionId}`;

    if (localStorage.getItem(storageKey)) {
      window.location.replace("/");
      return;
    }

    function complete() {
      window.location.replace("/");
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === storageKey && event.newValue) {
        complete();
      }
    }

    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;

    try {
      channel = new BroadcastChannel(`drive-upload:${sessionId}`);
      channel.onmessage = complete;
    } catch {
      channel = null;
    }

    const interval = window.setInterval(() => {
      if (localStorage.getItem(storageKey)) {
        complete();
      }
    }, 1000);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.clearInterval(interval);
      channel?.close();
    };
  }, [sessionId]);

  return (
    <main id="main-content" className="landing-shell transfer-success-shell">
      <section className="transfer-success-card">
        <div className="transfer-success-badge">
          <span>Upload</span>
        </div>

        <div className="transfer-success-copy">
          <p className="eyebrow">Ablage</p>
          <h1>Upload läuft</h1>
          <p className="hero-copy">
            Die Dateien werden im ursprünglichen Tab verschlüsselt und hochgeladen. Danach öffnet
            sich hier automatisch die Ablage.
          </p>
        </div>

        <div className="transfer-success-linkbox">
          <span className="transfer-success-label">Status</span>
          <p className="transfer-success-link">Warte auf Abschluss des Uploads...</p>
        </div>

        <div className="transfer-success-meta">
          <span className="status-pill status-pill-accent">Upload aktiv</span>
          <span className="status-pill">Ablage danach</span>
        </div>
      </section>
    </main>
  );
}
