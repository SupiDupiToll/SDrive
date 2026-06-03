"use client";

import Link from "next/link";
import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useRouter } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { SmartAdLink } from "@/components/smart-ad-link";
import { encryptFile } from "@/lib/file-crypto";
import {
  deleteFileOnStreamshare,
  uploadFileToStreamshareWithProgress,
} from "@/lib/streamshare-client";

type FolderItem = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
};

type UploadStatus = {
  phase: "encrypting" | "creating" | "uploading";
  fileName: string;
  sentBytes: number;
  totalBytes: number;
  fileIndex: number;
  fileCount: number;
};

type DriveUploadViewProps = {
  folders: FolderItem[];
  currentUserName: string;
  initialFolderId: string | null;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function DriveUploadView({
  folders,
  currentUserName,
  initialFolderId,
}: DriveUploadViewProps) {
  const [folderId, setFolderId] = useState(initialFolderId);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropDepthRef = useRef(0);
  const router = useRouter();

  const folderMap = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder])),
    [folders],
  );
  const resolvedFolderId =
    folderId && folderMap.has(folderId) ? folderId : null;
  const activeFolderLabel = resolvedFolderId
    ? (folderMap.get(resolvedFolderId)?.name ?? "Ordner")
    : "Mein SDrive";

  function stopDrag(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
  }

  function startFilePicker() {
    if (uploading) return;
    fileInputRef.current?.click();
  }

  async function uploadFiles(filesToUpload: File[]) {
    if (filesToUpload.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      for (const [index, file] of filesToUpload.entries()) {
        await uploadSingleFile(file, index + 1, filesToUpload.length);
      }

      router.replace("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unbekannter Fehler beim Hochladen.",
      );
    } finally {
      setUploading(false);
      setUploadStatus(null);
    }
  }

  async function uploadSingleFile(
    file: File,
    fileIndex: number,
    fileCount: number,
  ) {
    setUploadStatus({
      phase: "encrypting",
      fileName: file.name,
      sentBytes: 0,
      totalBytes: file.size,
      fileIndex,
      fileCount,
    });

    const encrypted = await encryptFile(file);
    const encryptedFile = new File(
      [encrypted.encryptedBlob],
      `${file.name}.enc`,
      {
        type: "application/octet-stream",
      },
    );

    setUploadStatus({
      phase: "creating",
      fileName: file.name,
      sentBytes: 0,
      totalBytes: file.size,
      fileIndex,
      fileCount,
    });

    const streamshare = await uploadFileToStreamshareWithProgress(
      encryptedFile,
      ({ sentBytes, totalBytes }) => {
        setUploadStatus({
          phase: "uploading",
          fileName: file.name,
          sentBytes,
          totalBytes,
          fileIndex,
          fileCount,
        });
      },
    );

    try {
      const response = await fetch("/api/files", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
          encryptionKey: encrypted.encryptionKey,
          iv: encrypted.iv,
          storageKey: streamshare.fileIdentifier,
          deletionToken: streamshare.deletionToken,
          folderId: resolvedFolderId,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || "Upload fehlgeschlagen.");
      }
    } catch (error) {
      await deleteFileOnStreamshare({
        fileIdentifier: streamshare.fileIdentifier,
        deletionToken: streamshare.deletionToken,
      }).catch(() => undefined);
      throw error;
    }
  }

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const filesToUpload = Array.from(input.files ?? []);
    input.value = "";
    void uploadFiles(filesToUpload);
  }

  function handleDragEnter(event: DragEvent<HTMLElement>) {
    if (uploading) return;
    stopDrag(event);
    dropDepthRef.current += 1;
    setDragActive(true);
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    if (uploading) return;
    stopDrag(event);
    event.dataTransfer.dropEffect = "copy";
    setDragActive(true);
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (uploading) return;
    stopDrag(event);
    dropDepthRef.current = Math.max(0, dropDepthRef.current - 1);

    if (dropDepthRef.current === 0) {
      setDragActive(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    if (uploading) return;
    stopDrag(event);
    dropDepthRef.current = 0;
    setDragActive(false);
    void uploadFiles(Array.from(event.dataTransfer.files ?? []));
  }

  return (
    <main id="main-content" className="app-shell drive-upload-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <strong>SDrive Upload</strong>
            <span>{currentUserName}</span>
          </div>
        </div>
        <div className="topbar-actions">
          <Link className="secondary-button" href="/">
            Zur Ablage
          </Link>
          <LogoutButton />
        </div>
      </header>

      <section
        className="drive-upload-panel drive-upload-panel-standalone"
        aria-label="Drag-and-drop Upload"
      >
        <div className="drive-upload-panel-head">
          <div>
            <p className="eyebrow">Schnell-Upload</p>
            <strong>Dateien hier ablegen oder klicken</strong>
          </div>
          <div className="share-meta-row">
            <span className="status-pill">Ziel: {activeFolderLabel}</span>
            <span className="status-pill status-pill-accent">
              Im Browser verschlüsselt
            </span>
          </div>
        </div>

        <label className="upload-folder-select">
          <span>Zielordner</span>
          <select
            disabled={uploading}
            value={resolvedFolderId ?? ""}
            onChange={(event) => setFolderId(event.target.value || null)}
          >
            <option value="">Mein SDrive</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>
        </label>

        <div
          className={`transfer-dropzone drive-dropzone ${dragActive ? "is-dragging" : ""}`}
          onClick={startFilePicker}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              startFilePicker();
            }
          }}
          role="button"
          tabIndex={0}
        >
          <input
            accept="*/*"
            disabled={uploading}
            hidden
            multiple
            onChange={handleUpload}
            ref={fileInputRef}
            type="file"
          />
          <div className="transfer-dropzone-art" aria-hidden="true">
            <div className="transfer-dropzone-orbit transfer-dropzone-orbit-one" />
            <div className="transfer-dropzone-orbit transfer-dropzone-orbit-two" />
            <div className="transfer-dropzone-icon">
              <span>↑</span>
            </div>
          </div>
          <div className="transfer-dropzone-copy">
            <strong>
              {dragActive
                ? "Dateien hier loslassen"
                : uploading
                  ? "Upload läuft"
                  : "Dateien per Drag & Drop ablegen"}
            </strong>
            <span>
              {resolvedFolderId
                ? `Der Upload landet direkt in ${activeFolderLabel}.`
                : "Der Upload landet direkt in deiner normalen Ablage."}
            </span>
            <div className="transfer-dropzone-hints">
              <span>Mehrere Dateien möglich</span>
              <span>Klicken zum Auswählen</span>
              <span>
                <SmartAdLink href="https://omg10.com/4/11095934">
                  Verschlüsselt
                </SmartAdLink>{" "}
                im Browser
              </span>
            </div>
          </div>
        </div>

        {uploadStatus ? (
          <div className="upload-status" aria-live="polite">
            <div className="upload-status-head">
              <span>
                {uploadStatus.phase === "encrypting"
                  ? "Verschlüsseln"
                  : uploadStatus.phase === "creating"
                    ? "Vorbereiten"
                    : "Hochladen"}
              </span>
              <strong>
                {uploadStatus.phase === "uploading"
                  ? `${Math.min(100, Math.round((uploadStatus.sentBytes / Math.max(1, uploadStatus.totalBytes)) * 100))}%`
                  : "0%"}
              </strong>
            </div>
            <div
              className="upload-progress"
              role="progressbar"
              aria-label="Upload-Fortschritt"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={
                uploadStatus.phase === "uploading"
                  ? Math.min(
                      100,
                      Math.round(
                        (uploadStatus.sentBytes /
                          Math.max(1, uploadStatus.totalBytes)) *
                          100,
                      ),
                    )
                  : 0
              }
            >
              <span
                style={{
                  width:
                    uploadStatus.phase === "uploading"
                      ? `${Math.min(100, Math.round((uploadStatus.sentBytes / Math.max(1, uploadStatus.totalBytes)) * 100))}%`
                      : "0%",
                }}
              />
            </div>
            {uploadStatus.fileCount > 1 ? (
              <small>
                Datei {uploadStatus.fileIndex}/{uploadStatus.fileCount}
              </small>
            ) : null}
            <small>
              {uploadStatus.phase === "uploading"
                ? `${formatBytes(uploadStatus.sentBytes)} / ${formatBytes(uploadStatus.totalBytes)}`
                : uploadStatus.fileName}
            </small>
          </div>
        ) : null}

        {error ? <p className="error-message">{error}</p> : null}
      </section>
    </main>
  );
}
