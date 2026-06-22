"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { ActionGateDialog } from "@/components/action-gate-dialog";
import { TelegramAdGate } from "@/components/telegram-ad-gate";
import { CloudflareTurnstile } from "@/components/cloudflare-turnstile";
import { SmartAdLink } from "@/components/smart-ad-link";
import { TransferFilePreview } from "@/components/transfer-file-preview";
import { encryptFile } from "@/lib/file-crypto";
import {
  deleteFileOnStreamshare,
  uploadFileToStreamshareWithProgress,
} from "@/lib/streamshare-client";
import { useClickThroughGate } from "@/components/use-click-through-gate";
import { useTelegram } from "@/components/telegram-provider";
import { isTelegram } from "@/lib/telegram";
import { useMonetagTG } from "@/components/monetag-tg-provider";

type TransferUploadFormProps = {
  turnstileSiteKey: string | null;
};

type UploadStage = "idle" | "encrypting" | "uploading" | "creating" | "done";

type UploadedFileRecord = {
  name: string;
  size: number;
  mimeType: string | null;
  storageKey: string;
  deletionToken: string;
  downloadLink: string;
  encryptionKey: string;
  iv: string;
};

function mergeFiles(existing: File[], incoming: File[]) {
  const seen = new Set(
    existing.map((file) => `${file.name}:${file.size}:${file.lastModified}`),
  );
  const next = [...existing];

  for (const file of incoming) {
    const key = `${file.name}:${file.size}:${file.lastModified}`;
    if (!seen.has(key)) {
      seen.add(key);
      next.push(file);
    }
  }

  return next;
}

function fileBadgeLabel(file: File) {
  const mime = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();

  if (
    mime.startsWith("image/") ||
    /\.(png|jpg|jpeg|gif|webp|avif|svg)$/.test(lowerName)
  ) {
    return "Bild";
  }

  if (
    mime.startsWith("video/") ||
    /\.(mp4|webm|mov|m4v|mkv|avi|ogv|3gp)$/.test(lowerName)
  ) {
    return "Video";
  }

  if (
    mime.startsWith("audio/") ||
    /\.(mp3|wav|aac|m4a|flac|ogg|oga|opus|weba)$/.test(lowerName)
  ) {
    return "Audio";
  }

  if (mime.includes("pdf") || lowerName.endsWith(".pdf")) {
    return "PDF";
  }

  if (
    mime.includes("spreadsheet") ||
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".ods") ||
    lowerName.endsWith(".csv")
  ) {
    return "Sheet";
  }

  if (
    mime.includes("document") ||
    mime.includes("msword") ||
    mime.includes("officedocument")
  ) {
    return "Doc";
  }

  if (
    mime.startsWith("text/") ||
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md")
  ) {
    return "Text";
  }

  return "File";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function TransferUploadForm({
  turnstileSiteKey,
}: TransferUploadFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{
    fileIndex: number;
    fileCount: number;
    fileName: string;
    sentBytes: number;
    totalBytes: number;
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const dropDepthRef = useRef(0);
  const successWindowRef = useRef<Window | null>(null);
  const [transferGateOpen, setTransferGateOpen] = useState(false);
  const { unlockUrl } = useClickThroughGate();
  const { isInTelegram } = useTelegram();
  const { setupAutoInterstitial, clearAutoInterstitial } = useMonetagTG();

  useEffect(() => {
    if (isInTelegram) {
      setupAutoInterstitial(3);
    }
    return () => clearAutoInterstitial();
  }, [isInTelegram, setupAutoInterstitial, clearAutoInterstitial]);

  const totalBytes = useMemo(
    () => files.reduce((sum, file) => sum + file.size, 0),
    [files],
  );

  function getTransferValidationError() {
    if (files.length === 0) {
      return "Bitte mindestens eine Datei auswählen.";
    }

    if (!acceptedTerms) {
      return "Bitte Terms of Service und Datenschutzerklärung akzeptieren.";
    }

    if (!turnstileToken) {
      return "Bitte zuerst die Turnstile-Prüfung abschließen.";
    }

    if (password && password.length < 8) {
      return "Passwort muss mindestens 8 Zeichen lang sein.";
    }

    return null;
  }

  async function submitTransfer() {
    setError(null);

    const validationError = getTransferValidationError();
    if (validationError) {
      setError(validationError);
      return;
    }

    successWindowRef.current = window.open("", "_blank");
    if (successWindowRef.current) {
      successWindowRef.current.document.write(
        '<!doctype html><title>Transfer</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;font-family:Arial,sans-serif;background:#f6f8fc;color:#152644"><div style="padding:24px;text-align:center"><strong style="display:block;font-size:1.2rem;margin-bottom:8px">Transfer wird vorbereitet</strong><span>Bitte kurz warten.</span></div></body>',
      );
      successWindowRef.current.document.close();
    }

    setBusy(true);

    const uploadedFiles: UploadedFileRecord[] = [];

    try {
      for (const [index, file] of files.entries()) {
        setStage("encrypting");
        setProgress({
          fileIndex: index + 1,
          fileCount: files.length,
          fileName: file.name,
          sentBytes: 0,
          totalBytes: file.size,
        });

        const encrypted = await encryptFile(file);
        const encryptedFile = new File(
          [encrypted.encryptedBlob],
          `${file.name}.enc`,
          {
            type: "application/octet-stream",
          },
        );

        setStage("uploading");
        const streamshare = await uploadFileToStreamshareWithProgress(
          encryptedFile,
          ({ sentBytes, totalBytes: nextTotalBytes }) => {
            setProgress({
              fileIndex: index + 1,
              fileCount: files.length,
              fileName: file.name,
              sentBytes,
              totalBytes: nextTotalBytes,
            });
          },
        );

        uploadedFiles.push({
          name: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
          storageKey: streamshare.fileIdentifier,
          deletionToken: streamshare.deletionToken,
          downloadLink: streamshare.downloadLink,
          encryptionKey: encrypted.encryptionKey,
          iv: encrypted.iv,
        });
      }

      setStage("creating");
      const response = await fetch("/api/transfers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim() || null,
          senderEmail: senderEmail.trim() || null,
          message: message.trim() || null,
          password: password.trim() || null,
          expiresInDays,
          acceptedTerms,
          turnstileToken,
          files: uploadedFiles,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          payload?.error || "Transfer konnte nicht erstellt werden.",
        );
      }

      const payload = (await response.json()) as {
        transferUrl: string;
        expiresAt: string;
        passwordEnabled: boolean;
      };

      const successUrl = new URL("/transfer/success", window.location.origin);
      successUrl.searchParams.set("kind", "upload");
      successUrl.searchParams.set("transferUrl", payload.transferUrl);
      successUrl.searchParams.set("expiresAt", payload.expiresAt);
      successUrl.searchParams.set(
        "passwordEnabled",
        payload.passwordEnabled ? "1" : "0",
      );

      if (successWindowRef.current && !successWindowRef.current.closed) {
        successWindowRef.current.location.href = successUrl.toString();
      } else {
        window.open(successUrl.toString(), "_blank");
      }
      return;
    } catch (submitError) {
      for (const file of uploadedFiles) {
        await deleteFileOnStreamshare({
          fileIdentifier: file.storageKey,
          deletionToken: file.deletionToken,
        }).catch(() => undefined);
      }

      if (successWindowRef.current && !successWindowRef.current.closed) {
        successWindowRef.current.close();
      }

      setError(
        submitError instanceof Error
          ? submitError.message
          : "Transfer konnte nicht erstellt werden.",
      );
    } finally {
      setBusy(false);
      setStage("idle");
      setProgress(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = getTransferValidationError();
    if (validationError) {
      setError(validationError);
      return;
    }

    setTransferGateOpen(true);
  }

  function addFiles(nextFiles: File[]) {
    if (nextFiles.length === 0) {
      return;
    }

    setFiles((current) => mergeFiles(current, nextFiles));
    setError(null);
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = "";
  }

  function handleDragEnter(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    dropDepthRef.current += 1;
    setDragActive(true);
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    dropDepthRef.current = Math.max(0, dropDepthRef.current - 1);

    if (dropDepthRef.current === 0) {
      setDragActive(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    event.stopPropagation();
    dropDepthRef.current = 0;
    setDragActive(false);
    addFiles(Array.from(event.dataTransfer.files ?? []));
  }

  return (
    <form
      className="transfer-card"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="transfer-card-head">
        <div>
          <p className="eyebrow">Public Transfer</p>
          <strong>Upload vorbereiten</strong>
        </div>
        <span className="status-pill status-pill-accent">Max. 7 Tage</span>
      </div>

      <label
        className={`transfer-dropzone ${dragActive ? "is-dragging" : ""}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input multiple onChange={handleFileInputChange} type="file" />
        <div className="transfer-dropzone-art">
          <div
            className="transfer-dropzone-orbit transfer-dropzone-orbit-one"
            aria-hidden="true"
          />
          <div
            className="transfer-dropzone-orbit transfer-dropzone-orbit-two"
            aria-hidden="true"
          />
          <div className="transfer-dropzone-icon" aria-hidden="true">
            <span>↑</span>
          </div>
        </div>
        <div className="transfer-dropzone-copy">
          <strong>
            {dragActive
              ? "Dateien hier loslassen"
              : files.length
                ? `${files.length} Datei(en) ausgewählt`
                : "Dateien per Drag & Drop ablegen"}
          </strong>
          <span>
            Dateien ziehen, loslassen oder klicken, um sie auszuwählen. Bilder,
            PDFs, Office-Dateien und mehr funktionieren. Für den schnellen{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              Versand
            </SmartAdLink>{" "}
            reicht das hier.
          </span>
          <div className="transfer-dropzone-hints">
            <span>Verschlüsselt im Browser</span>
            <span>Ohne Konto</span>
            <span>Max. 7 Tage</span>
          </div>
        </div>
      </label>

      {files.length ? (
        <div className="transfer-file-list">
          {files.map((file) => (
            <article
              className="transfer-file-entry"
              key={`${file.name}-${file.size}-${file.lastModified}`}
            >
              <div className="transfer-file-preview">
                <TransferFilePreview file={file} />
              </div>
              <div className="transfer-file-copy">
                <div className="transfer-file-chip">
                  <span className="transfer-file-badge">
                    {fileBadgeLabel(file)}
                  </span>
                </div>
                <strong>{file.name}</strong>
                <small>
                  {formatBytes(file.size)} · {file.type || "unbekannter Typ"}
                </small>
              </div>
            </article>
          ))}
          <small className="muted-inline">
            Gesamt: {formatBytes(totalBytes)}
          </small>
        </div>
      ) : null}

      <div className="transfer-fields">
        <label>
          <span>Dein Name</span>
          <input
            onChange={(event) => setSenderName(event.currentTarget.value)}
            placeholder="Optional"
            value={senderName}
          />
        </label>

        <label>
          <span>Deine E-Mail</span>
          <input
            onChange={(event) => setSenderEmail(event.currentTarget.value)}
            placeholder="Optional"
            type="email"
            value={senderEmail}
          />
        </label>

        <label>
          <span>Passwort</span>
          <input
            autoComplete="new-password"
            onChange={(event) => setPassword(event.currentTarget.value)}
            placeholder="Optional, mind. 8 Zeichen"
            type="password"
            value={password}
          />
        </label>

        <label>
          <span>Laufzeit</span>
          <select
            onChange={(event) =>
              setExpiresInDays(Number(event.currentTarget.value))
            }
            value={expiresInDays}
          >
            <option value={1}>1 Tag</option>
            <option value={2}>2 Tage</option>
            <option value={3}>3 Tage</option>
            <option value={5}>5 Tage</option>
            <option value={7}>7 Tage</option>
          </select>
        </label>
      </div>

      <label className="transfer-message">
        <span>Nachricht</span>
        <textarea
          onChange={(event) => setMessage(event.currentTarget.value)}
          placeholder="Optionaler Hinweis für die Empfänger"
          rows={4}
          value={message}
        />
      </label>

      <div className="transfer-turnstile">
        <span className="transfer-turnstile-label">Cloudflare Turnstile</span>
        {turnstileSiteKey ? (
          <CloudflareTurnstile
            className="transfer-turnstile-widget"
            onError={(messageText) => setError(messageText)}
            onToken={(token) => setTurnstileToken(token)}
            siteKey={turnstileSiteKey}
          />
        ) : (
          <p className="status status-error">
            Turnstile ist nicht konfiguriert. Bitte
            `NEXT_PUBLIC_TURNSTILE_SITE_KEY` setzen, damit der{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              Schutz
            </SmartAdLink>{" "}
            funktioniert.
          </p>
        )}
      </div>

      <label className="transfer-legal-consent">
        <input
          checked={acceptedTerms}
          onChange={(event) => setAcceptedTerms(event.currentTarget.checked)}
          type="checkbox"
        />
        <span>
          Ich akzeptiere die <Link href="/tos">Terms of Service</Link> und die{" "}
          <Link href="/datenschutz">Datenschutzerklärung</Link>.
        </span>
      </label>

      <div className="transfer-status">
        <div className="transfer-status-head">
          <strong>
            {stage === "encrypting"
              ? "Verschlüssele..."
              : stage === "uploading"
                ? "Lade hoch..."
                : stage === "creating"
                  ? "Erstelle Link..."
                  : "Bereit"}
          </strong>
          <span>
            {progress ? `${progress.fileIndex}/${progress.fileCount}` : "0/0"}
          </span>
        </div>
        {progress ? (
          <>
            <div className="transfer-progress">
              <span
                style={{
                  width:
                    progress.totalBytes > 0
                      ? `${Math.min(100, Math.round((progress.sentBytes / progress.totalBytes) * 100))}%`
                      : "0%",
                }}
              />
            </div>
            <small>
              {progress.fileName} · {Math.ceil(progress.sentBytes / 1024)} KB /{" "}
              {Math.ceil(progress.totalBytes / 1024)} KB
            </small>
          </>
        ) : null}
      </div>

      {error ? <p className="status status-error">{error}</p> : null}

      <button
        className="primary-button transfer-submit"
        disabled={busy || !turnstileSiteKey || !acceptedTerms}
        type="submit"
      >
        {busy ? "Arbeitet..." : "Transfer freischalten"}
      </button>

      {isTelegram() ? (
        <TelegramAdGate
          cancelLabel="Zurück"
          description={<p>Sieh dir kurz eine Werbung an, um den Transfer freizuschalten.</p>}
          followupLabel="Transfer starten"
          onCancel={() => setTransferGateOpen(false)}
          onConfirm={() => {
            void submitTransfer();
            setTransferGateOpen(false);
          }}
          open={transferGateOpen}
          title="Transfer freischalten"
        />
      ) : (
        <ActionGateDialog
          confirmLabel="Freischalten"
          confirmHref={unlockUrl}
          followupDescription={
            <>
              <p>Der Link ist geöffnet.</p>
              <p>Klicke auf Weiter, um den Transfer direkt zu starten.</p>
            </>
          }
          followupLabel="Weiter"
          description={
            <>
              <p>
                Sie werden auf eine Werbeseite weitergeleitet. Dies ist
                erforderlich um den Service am laufen zu halten.
              </p>
              <p>Falls ein Popup kommt das bitte lösen</p>
              <h1>
                Schließe danach den Werbetab und komme auf diesen Tab zurück
              </h1>
              <p>Das Popup bleibt offen, bis du auf Weiter klickst.</p>
            </>
          }
          onCancel={() => setTransferGateOpen(false)}
          onConfirm={() => {
            void submitTransfer();
            setTransferGateOpen(false);
          }}
          open={transferGateOpen}
          title="Transfer freischalten"
        />
      )}
    </form>
  );
}
