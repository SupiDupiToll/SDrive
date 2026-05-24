const STREAMSHARE_BASE = "https://streamshare.wireway.ch";

type JsonLike = Record<string, unknown>;

function parseJsonLike(value: unknown): JsonLike | null {
  return value && typeof value === "object" ? (value as JsonLike) : null;
}

function getStringValue(data: JsonLike | null, keys: string[]): string | null {
  if (!data) return null;
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

function extractServerError(payload: unknown): string | null {
  const data = parseJsonLike(payload);
  return (
    getStringValue(data, ["error", "message", "detail", "description"]) ||
    getStringValue(parseJsonLike(data?.data), ["error", "message"])
  );
}

function resolveStreamshareUploadUrl(
  createData: JsonLike | null,
  fileIdentifier: string,
) {
  const candidate =
    getStringValue(createData, [
      "uploadUrl",
      "uploadURL",
      "uploadEndpoint",
      "putUrl",
      "url",
    ]) ||
    getStringValue(parseJsonLike(createData?.upload), ["url", "endpoint"]);

  if (candidate) {
    if (candidate.startsWith("http://") || candidate.startsWith("https://")) {
      return candidate;
    }

    if (candidate.startsWith("/")) {
      return `${STREAMSHARE_BASE}${candidate}`;
    }
  }

  return `${STREAMSHARE_BASE}/api/upload/${encodeURIComponent(fileIdentifier)}`;
}

function toWebSocketUploadUrl(uploadUrl: string) {
  if (uploadUrl.startsWith("wss://") || uploadUrl.startsWith("ws://")) {
    return uploadUrl;
  }

  if (uploadUrl.startsWith("https://")) {
    return `wss://${uploadUrl.slice("https://".length)}`;
  }

  if (uploadUrl.startsWith("http://")) {
    return `ws://${uploadUrl.slice("http://".length)}`;
  }

  if (uploadUrl.startsWith("/")) {
    return `wss://streamshare.wireway.ch${uploadUrl}`;
  }

  return `wss://streamshare.wireway.ch/api/upload/${encodeURIComponent(uploadUrl)}`;
}

async function createUploadSlot(fileName: string) {
  const attempts: Array<{
    body: BodyInit;
    headers?: Record<string, string>;
    label: string;
  }> = [
    {
      label: "json-name",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: fileName }),
    },
    {
      label: "json-filename",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ filename: fileName }),
    },
    {
      label: "json-fileName",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fileName }),
    },
    {
      label: "form-name",
      body: (() => {
        const form = new FormData();
        form.append("name", fileName);
        return form;
      })(),
    },
    {
      label: "form-filename",
      body: (() => {
        const form = new FormData();
        form.append("filename", fileName);
        return form;
      })(),
    },
  ];

  let lastError = "";

  for (const attempt of attempts) {
    const response = await fetch(`${STREAMSHARE_BASE}/api/create`, {
      method: "POST",
      headers: attempt.headers,
      body: attempt.body,
      cache: "no-store",
    });
    const rawPayload = await response.json().catch(() => null);
    const payload = parseJsonLike(rawPayload);

    const fileIdentifier = getStringValue(payload, [
      "fileIdentifier",
      "fileId",
      "id",
      "identifier",
      "uuid",
    ]);
    const deletionToken = getStringValue(payload, [
      "deletionToken",
      "deleteToken",
      "token",
    ]);

    if (response.ok && fileIdentifier && deletionToken) {
      return { payload, fileIdentifier, deletionToken };
    }

    const serverError =
      extractServerError(payload) ||
      `Status ${response.status}${response.statusText ? ` ${response.statusText}` : ""}`;
    lastError = `[${attempt.label}] ${serverError}`;
  }

  throw new Error(
    `Upload-Slot bei Streamshare konnte nicht erstellt werden: ${lastError}`,
  );
}

async function uploadEncryptedToStreamshare(uploadUrl: string, file: File) {
  return uploadEncryptedToStreamshareWithProgress(uploadUrl, file);
}

async function uploadEncryptedToStreamshareWithProgress(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: { sentBytes: number; totalBytes: number }) => void,
) {
  const wsUrl = toWebSocketUploadUrl(uploadUrl);
  const chunkSize = 4 * 1024 * 1024;
  const totalBytes = file.size;
  const decoder = new TextDecoder();

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let sentBytes = 0;
    let pendingChunkSize = 0;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const socket = new WebSocket(wsUrl);

    const clearTimer = () => {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
    };

    const finalize = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimer();

      if (socket.readyState === WebSocket.OPEN) {
        try {
          socket.close(1000, "FILE_UPLOAD_DONE");
        } catch {
          // noop
        }
      }

      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };

    const armTimeout = () => {
      clearTimer();
      timeout = setTimeout(() => {
        finalize(
          new Error("WebSocket-Upload zu Streamshare hat ein Timeout erreicht."),
        );
      }, 30000);
    };

    const sendNextChunk = async () => {
      if (settled) return;

      const start = sentBytes;
      if (start >= totalBytes) {
        finalize();
        return;
      }

      if (socket.readyState !== WebSocket.OPEN) {
        finalize(new Error("WebSocket-Verbindung zu Streamshare fehlgeschlagen."));
        return;
      }

      const end = Math.min(start + chunkSize, totalBytes);
      const chunk = new Uint8Array(await file.slice(start, end).arrayBuffer());
      pendingChunkSize = chunk.byteLength;

      try {
        socket.send(chunk);
        onProgress?.({ sentBytes, totalBytes });
        armTimeout();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Senden fehlgeschlagen.";
        finalize(new Error(`WebSocket-Upload konnte nicht gesendet werden: ${message}`));
      }
    };

    socket.addEventListener("open", () => {
      void sendNextChunk();
    });

    socket.addEventListener("message", (event) => {
      const raw =
        typeof event.data === "string"
          ? event.data
          : event.data instanceof ArrayBuffer
            ? decoder.decode(event.data)
            : "";

      if (raw === "ACK") {
        sentBytes = Math.min(totalBytes, sentBytes + pendingChunkSize);
        pendingChunkSize = 0;
        onProgress?.({ sentBytes, totalBytes });

        if (sentBytes >= totalBytes) {
          finalize();
          return;
        }

        void sendNextChunk();
        return;
      }

      const parsed = parseJsonLike(
        (() => {
          try {
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        })(),
      );

      const maybeError = extractServerError(parsed || raw);
      if (maybeError) {
        finalize(new Error(`Streamshare meldet Fehler: ${maybeError}`));
        return;
      }
    });

    socket.addEventListener("error", () => {
      finalize(
        new Error("WebSocket-Verbindung zu Streamshare fehlgeschlagen."),
      );
    });

    socket.addEventListener("close", (event) => {
      if (settled) return;

      if (event.code === 1000 || event.code === 1001) {
        finalize();
        return;
      }

      const reason = event.reason ? ` (${event.reason})` : "";
      finalize(
        new Error(
          `WebSocket-Upload geschlossen mit Code ${event.code}${reason}.`,
        ),
      );
    });
  });
}

export async function uploadFileToStreamshare(file: File) {
  const created = await createUploadSlot(file.name);
  const uploadUrl = resolveStreamshareUploadUrl(
    created.payload,
    created.fileIdentifier,
  );

  await uploadEncryptedToStreamshareWithProgress(uploadUrl, file);

  return {
    fileIdentifier: created.fileIdentifier,
    deletionToken: created.deletionToken,
    downloadLink: `${STREAMSHARE_BASE}/download/${created.fileIdentifier}`,
  };
}

export async function uploadFileToStreamshareWithProgress(
  file: File,
  onProgress?: (progress: { sentBytes: number; totalBytes: number }) => void,
) {
  const created = await createUploadSlot(file.name);
  const uploadUrl = resolveStreamshareUploadUrl(
    created.payload,
    created.fileIdentifier,
  );

  await uploadEncryptedToStreamshareWithProgress(uploadUrl, file, onProgress);

  return {
    fileIdentifier: created.fileIdentifier,
    deletionToken: created.deletionToken,
    downloadLink: `${STREAMSHARE_BASE}/download/${created.fileIdentifier}`,
  };
}

export async function deleteFileOnStreamshare(params: {
  fileIdentifier: string;
  deletionToken: string;
}) {
  const response = await fetch(
    `${STREAMSHARE_BASE}/api/delete/${encodeURIComponent(params.fileIdentifier)}/${encodeURIComponent(params.deletionToken)}`,
    {
      method: "DELETE",
      cache: "no-store",
    },
  );

  if (response.ok || response.status === 404 || response.status === 410) {
    return;
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;
  throw new Error(
    payload?.error ||
      `Löschen bei Streamshare fehlgeschlagen (${response.status}).`,
  );
}
