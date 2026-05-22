"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import {
  base64ToBytes,
  bytesToBase64,
  toArrayBuffer,
} from "@/lib/file-crypto";

type PermissionRole = "VIEWER" | "EDITOR";

type FolderItem = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
};

type FileItem = {
  id: string;
  name: string;
  size: number;
  mimeType: string | null;
  createdAt: string;
  updatedAt: string;
  folderId: string | null;
  encryptionKey: string;
  iv: string;
  owner: {
    displayName: string;
    email: string;
  };
  permissions: Array<{
    id: string;
    role: PermissionRole;
    user: {
      id: string;
      displayName: string;
      email: string;
    };
  }>;
  shareLinks: Array<{
    id: string;
    token: string;
    role: PermissionRole;
    expiresAt: string | null;
  }>;
};

type UserLimit = {
  maxStorageBytes: number | null;
  maxFiles: number | null;
  maxFolders: number | null;
} | null;

type Usage = {
  storageBytes: number;
  fileCount: number;
  folderCount: number;
};

type AdminUserRow = {
  id: string;
  displayName: string;
  email: string;
  createdAt: string;
  limits: UserLimit;
  usage: Usage;
};

type Props = {
  files: FileItem[];
  folders: FolderItem[];
  currentUserEmail: string;
  currentUserName: string;
  currentUserLimit: UserLimit;
  usage: Usage;
  adminUsers: AdminUserRow[];
  isAdmin: boolean;
  referenceTime: number;
};

type TreeNode = FolderItem & {
  children: TreeNode[];
  fileCount: number;
};

function formatBytes(bytes: number) {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const precision = value >= 10 || unitIndex === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getFileBadge(file: FileItem) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = file.name.toLowerCase();

  if (mime.startsWith("image/")) return "IMG";
  if (mime.startsWith("video/")) return "VID";
  if (mime.startsWith("audio/")) return "AUD";
  if (mime.includes("pdf") || name.endsWith(".pdf")) return "PDF";
  if (mime.includes("spreadsheet") || name.endsWith(".xlsx") || name.endsWith(".csv")) return "SHEET";
  if (mime.includes("document") || name.endsWith(".doc") || name.endsWith(".docx")) return "DOC";
  if (name.endsWith(".zip") || name.endsWith(".rar") || name.endsWith(".tar")) return "ZIP";
  return "FILE";
}

function matchesQuery(value: string, query: string) {
  return value.toLowerCase().includes(query);
}

function getFolderStats(folderId: string | null, folders: FolderItem[], files: FileItem[]) {
  const folderChildren = folders.filter((folder) => folder.parentId === folderId);
  const fileChildren = files.filter((file) => file.folderId === folderId);

  return {
    folders: folderChildren.length,
    files: fileChildren.length,
  };
}

function buildFolderTree(folders: FolderItem[], files: FileItem[]) {
  const nodes = new Map<string, TreeNode>();

  for (const folder of folders) {
    nodes.set(folder.id, {
      ...folder,
      children: [],
      fileCount: files.filter((file) => file.folderId === folder.id).length,
    });
  }

  const roots: TreeNode[] = [];

  for (const node of nodes.values()) {
    if (node.parentId && nodes.has(node.parentId)) {
      nodes.get(node.parentId)?.children.push(node);
      continue;
    }

    roots.push(node);
  }

  const sortNodes = (entries: TreeNode[]) => {
    entries.sort((left, right) => left.name.localeCompare(right.name, "de"));
    for (const entry of entries) {
      sortNodes(entry.children);
    }
  };

  sortNodes(roots);
  return roots;
}

function getBreadcrumbs(folderId: string | null, folders: FolderItem[]) {
  if (!folderId) {
    return [];
  }

  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: FolderItem[] = [];
  let current: FolderItem | undefined = byId.get(folderId);

  while (current) {
    trail.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return trail;
}

function buildUsageLabel(limit: UserLimit, usage: Usage) {
  if (!limit?.maxStorageBytes) {
    return `${formatBytes(usage.storageBytes)} genutzt`;
  }

  return `${formatBytes(usage.storageBytes)} / ${formatBytes(limit.maxStorageBytes)}`;
}

async function encryptFile(file: File) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Browser nicht verfuegbar.");
  }

  const data = await file.arrayBuffer();
  const key = await cryptoApi.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const iv = cryptoApi.getRandomValues(new Uint8Array(12));
  const encrypted = await cryptoApi.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    key,
    data,
  );
  const rawKey = await cryptoApi.subtle.exportKey("raw", key);

  return {
    encryptedBlob: new Blob([encrypted], { type: "application/octet-stream" }),
    encryptionKey: bytesToBase64(new Uint8Array(rawKey)),
    iv: bytesToBase64(iv),
  };
}

async function decryptAndDownload(file: FileItem, encrypted: ArrayBuffer) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("WebCrypto ist in diesem Browser nicht verfuegbar.");
  }

  const keyBytes = base64ToBytes(file.encryptionKey);
  const key = await cryptoApi.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );

  const plain = await cryptoApi.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(base64ToBytes(file.iv)) },
    key,
    encrypted,
  );

  const blob = new Blob([plain], {
    type: file.mimeType || "application/octet-stream",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

function makeAdminDrafts(users: AdminUserRow[]) {
  return Object.fromEntries(
    users.map((user) => [
      user.id,
      {
        storage: user.limits?.maxStorageBytes ? String(Math.round(user.limits.maxStorageBytes / (1024 * 1024))) : "",
        files: user.limits?.maxFiles ? String(user.limits.maxFiles) : "",
        folders: user.limits?.maxFolders ? String(user.limits.maxFolders) : "",
      },
    ]),
  ) as Record<string, { storage: string; files: string; folders: string }>;
}

export function DriveDashboard({
  files: initialFiles,
  folders: initialFolders,
  currentUserEmail,
  currentUserName,
  currentUserLimit,
  usage: initialUsage,
  adminUsers: initialAdminUsers,
  isAdmin: initialIsAdmin,
  referenceTime,
}: Props) {
  const [files, setFiles] = useState(initialFiles);
  const [folders, setFolders] = useState(initialFolders);
  const [usage, setUsage] = useState(initialUsage);
  const [currentLimit, setCurrentLimit] = useState(currentUserLimit);
  const [adminUsers, setAdminUsers] = useState(initialAdminUsers);
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);
  const [adminDrafts, setAdminDrafts] = useState(() =>
    makeAdminDrafts(initialAdminUsers),
  );
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<"folder" | "file" | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState<PermissionRole>("VIEWER");
  const [linkRole, setLinkRole] = useState<PermissionRole>("VIEWER");

  const folderMap = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder])),
    [folders],
  );

  const resolvedFolderId =
    activeFolderId && folderMap.has(activeFolderId) ? activeFolderId : null;

  const tree = useMemo(() => buildFolderTree(folders, files), [files, folders]);
  const breadcrumbs = useMemo(
    () => getBreadcrumbs(resolvedFolderId, folders),
    [folders, resolvedFolderId],
  );

  const visibleFolders = useMemo(() => {
    const queryValue = deferredQuery;
    return folders
      .filter((folder) => folder.parentId === resolvedFolderId)
      .filter((folder) => {
        if (!queryValue) {
          return true;
        }

        return matchesQuery(folder.name, queryValue);
      })
      .sort((left, right) => left.name.localeCompare(right.name, "de"));
  }, [deferredQuery, folders, resolvedFolderId]);

  const visibleFiles = useMemo(() => {
    const queryValue = deferredQuery;
    return files
      .filter((file) => file.folderId === resolvedFolderId)
      .filter((file) => {
        if (!queryValue) {
          return true;
        }

        return [
          file.name,
          file.owner.displayName,
          file.owner.email,
          file.mimeType ?? "",
        ].some((value) => matchesQuery(value, queryValue));
      })
      .sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
      );
  }, [deferredQuery, files, resolvedFolderId]);

  const explorerEntries = useMemo(
    () => [
      ...visibleFolders.map((folder) => ({
        kind: "folder" as const,
        id: folder.id,
        name: folder.name,
        updatedAt: folder.updatedAt,
        folder,
      })),
      ...visibleFiles.map((file) => ({
        kind: "file" as const,
        id: file.id,
        name: file.name,
        updatedAt: file.updatedAt,
        file,
      })),
    ],
    [visibleFiles, visibleFolders],
  );

  const selectedItem = useMemo(() => {
    if (selectedKind === "folder") {
      return folderMap.get(selectedItemId ?? "") ?? null;
    }

    if (selectedKind === "file") {
      return files.find((file) => file.id === selectedItemId) ?? null;
    }

    return null;
  }, [files, folderMap, selectedItemId, selectedKind]);

  const selectedFolder = selectedItem && "parentId" in selectedItem ? selectedItem : null;
  const selectedFile = selectedItem && "encryptionKey" in selectedItem ? selectedItem : null;
  const currentFolderStats = getFolderStats(resolvedFolderId, folders, files);
  const recentCutoff = referenceTime - 7 * 24 * 60 * 60 * 1000;
  const recentCount = files.filter(
    (file) => new Date(file.updatedAt).getTime() >= recentCutoff,
  ).length;

  function showMessage(message: string) {
    setSuccess(message);
    setError(null);
    window.setTimeout(() => setSuccess(null), 2200);
  }

  async function reload() {
    const response = await fetch("/api/drive", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("SDrive konnte nicht geladen werden.");
    }

    const payload = (await response.json()) as {
      files: FileItem[];
      folders: FolderItem[];
      usage: Usage;
      limit: UserLimit;
      adminUsers: AdminUserRow[];
      isAdmin: boolean;
    };

    setFiles(payload.files ?? []);
    setFolders(payload.folders ?? []);
    setUsage(payload.usage ?? { storageBytes: 0, fileCount: 0, folderCount: 0 });
    setCurrentLimit(payload.limit ?? null);
    setIsAdmin(Boolean(payload.isAdmin));
    setAdminUsers(payload.adminUsers ?? []);
    setAdminDrafts(makeAdminDrafts(payload.adminUsers ?? []));
  }

  async function handleUpload(event: { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const encrypted = await encryptFile(file);
      const formData = new FormData();
      formData.append("file", encrypted.encryptedBlob, `${file.name}.enc`);
      formData.append("name", file.name);
      formData.append("size", String(file.size));
      formData.append("mimeType", file.type || "application/octet-stream");
      formData.append("encryptionKey", encrypted.encryptionKey);
      formData.append("iv", encrypted.iv);
      if (resolvedFolderId) {
        formData.append("folderId", resolvedFolderId);
      }

      const response = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Upload fehlgeschlagen.");
      }

      await reload();
      showMessage("Datei hochgeladen.");
      input.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateFolder() {
    const name = newFolderName.trim();
    if (!name) {
      setError("Bitte einen Ordnernamen angeben.");
      return;
    }

    setBusyId("folder-create");
    setError(null);

    try {
      const response = await fetch("/api/folders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          parentId: resolvedFolderId,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Ordner konnte nicht angelegt werden.");
      }

      setNewFolderName("");
      setCreatingFolder(false);
      await reload();
      showMessage("Ordner angelegt.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteFolder(folderId: string) {
    setBusyId(folderId);
    setError(null);

    try {
      const response = await fetch(`/api/folders/${folderId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Ordner konnte nicht geloescht werden.");
      }

      const nextParentId = folderMap.get(folderId)?.parentId ?? null;
      setActiveFolderId(nextParentId);
      setSelectedItemId(null);
      setSelectedKind(null);
      await reload();
      showMessage("Ordner geloescht.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(file: FileItem) {
    setBusyId(file.id);
    setError(null);

    try {
      const response = await fetch(`/api/files/${file.id}/download`, {
        cache: "no-store",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Download fehlgeschlagen.");
      }

      await decryptAndDownload(file, await response.arrayBuffer());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(fileId: string) {
    setBusyId(fileId);
    setError(null);

    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Loeschen fehlgeschlagen.");
      }

      await reload();
      showMessage("Datei geloescht.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateUserShare(fileId: string) {
    if (!shareEmail.trim()) {
      setError("E-Mail fehlt.");
      return;
    }

    setBusyId(fileId);
    setError(null);

    try {
      const response = await fetch(`/api/files/${fileId}/share`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "user",
          email: shareEmail.trim(),
          role: shareRole,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Freigabe fehlgeschlagen.");
      }

      setShareEmail("");
      await reload();
      showMessage("Freigabe gesetzt.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateLink(fileId: string) {
    setBusyId(fileId);
    setError(null);

    try {
      const response = await fetch(`/api/files/${fileId}/share`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "link",
          role: linkRole,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Link konnte nicht erstellt werden.");
      }

      const payload = (await response.json()) as { shareUrl: string };
      await navigator.clipboard.writeText(payload.shareUrl);
      await reload();
      showMessage("Link kopiert.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveLimit(user: AdminUserRow) {
    const draft = adminDrafts[user.id];
    if (!draft) return;

    const payload = {
      userId: user.id,
      maxStorageBytes: draft.storage.trim() ? Number(draft.storage) * 1024 * 1024 : null,
      maxFiles: draft.files.trim() ? Number(draft.files) : null,
      maxFolders: draft.folders.trim() ? Number(draft.folders) : null,
    };

    setAdminBusyId(user.id);
    setError(null);

    try {
      const response = await fetch("/api/admin/limits", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Limit konnte nicht gespeichert werden.");
      }

      await reload();
      showMessage("Limit gespeichert.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setAdminBusyId(null);
    }
  }

  const selectedFolderStats = selectedFolder
    ? getFolderStats(selectedFolder.id, folders, files)
    : null;

  const parentFolderId = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1].parentId : null;

  const activeFolderLabel = resolvedFolderId
    ? folderMap.get(resolvedFolderId)?.name ?? "Ordner"
    : "Mein SDrive";

  return (
    <main id="main-content" className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <strong>SDrive</strong>
            <span>{currentUserName}</span>
          </div>
        </div>

        <label className="search-bar" aria-label="Suchen">
          <span className="search-icon" aria-hidden="true" />
          <input
            placeholder="Suchen"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="topbar-actions">
          {creatingFolder ? (
            <div className="inline-create">
              <input
                autoFocus
                placeholder="Ordnername"
                value={newFolderName}
                onChange={(event) => setNewFolderName(event.target.value)}
              />
              <button
                className="primary-button"
                disabled={busyId === "folder-create"}
                onClick={() => void handleCreateFolder()}
                type="button"
              >
                {busyId === "folder-create" ? "..." : "Anlegen"}
              </button>
            </div>
          ) : (
            <button
              className="secondary-button"
              onClick={() => setCreatingFolder(true)}
              type="button"
            >
              Neuer Ordner
            </button>
          )}

          <label className="upload-button upload-button-inline">
            <input
              accept="*/*"
              disabled={uploading}
              onChange={(event) => void handleUpload(event)}
              type="file"
            />
            {uploading ? "..." : "Upload"}
          </label>

          <LogoutButton />
        </div>
      </header>

      <div className="drive-layout">
        <aside className="sidebar">
          <section className="sidebar-card sidebar-card-compact">
            <p className="eyebrow">Speicher</p>
            <strong>{buildUsageLabel(currentLimit, usage)}</strong>
            <span className="muted-inline">{currentUserEmail}</span>
            <span className="muted-inline">
              {usage.fileCount} Dateien · {usage.folderCount} Ordner
            </span>
            <div className="usage-block">
              <div className="usage-head">
                <span>Quote</span>
                <strong>
                  {currentLimit?.maxStorageBytes
                    ? `${Math.min(
                        100,
                        Math.round(
                          (usage.storageBytes / currentLimit.maxStorageBytes) * 100,
                        ),
                      )}%`
                    : "∞"}
                </strong>
              </div>
              <div className="usage-bar" aria-hidden="true">
                <span
                  style={{
                    width: currentLimit?.maxStorageBytes
                      ? `${Math.min(
                          100,
                          Math.max(
                            8,
                            (usage.storageBytes / currentLimit.maxStorageBytes) * 100,
                          ),
                        )}%`
                      : "42%",
                  }}
                />
              </div>
              <small>
                {currentLimit?.maxFiles ? `Files ${usage.fileCount}/${currentLimit.maxFiles}` : "Files unbegrenzt"}
              </small>
              <small>{recentCount} in 7 Tagen</small>
            </div>
          </section>

          <nav className="sidebar-nav" aria-label="Ordner">
            <button
              className={`sidebar-nav-item${resolvedFolderId === null ? " is-active" : ""}`}
              onClick={() => {
                setActiveFolderId(null);
                setSelectedItemId(null);
                setSelectedKind(null);
              }}
              type="button"
            >
              <span>
                <strong>Mein SDrive</strong>
                <small>{folders.length} Ordner</small>
              </span>
              <span className="sidebar-count">{files.length}</span>
            </button>

            {tree.map((node) => (
              <FolderTreeButton
                depth={0}
                key={node.id}
                node={node}
                activeFolderId={resolvedFolderId}
                onSelect={(folderId) => {
                  setActiveFolderId(folderId);
                  setSelectedItemId(null);
                  setSelectedKind(null);
                }}
              />
            ))}
          </nav>
        </aside>

        <section className="workspace-stack">
          <section className="workspace-card workspace-header">
            <div className="breadcrumb-row">
              <button
                className="crumb-link"
                onClick={() => {
                  setActiveFolderId(null);
                  setSelectedItemId(null);
                  setSelectedKind(null);
                }}
                type="button"
              >
                SDrive
              </button>
              {breadcrumbs.map((folder) => (
                <button
                  className="crumb-link"
                  key={folder.id}
                  onClick={() => {
                    setActiveFolderId(folder.id);
                    setSelectedItemId(null);
                    setSelectedKind(null);
                  }}
                  type="button"
                >
                  {folder.name}
                </button>
              ))}
            </div>

            <div className="workspace-head">
              <div>
                <p className="eyebrow">Ordner</p>
                <h1>{activeFolderLabel}</h1>
              </div>
              <div className="workspace-head-meta">
                <span>{currentFolderStats.folders} Ordner</span>
                <span>{currentFolderStats.files} Dateien</span>
              </div>
            </div>

            {error ? <p className="status status-error">{error}</p> : null}
            {success ? <p className="status status-success">{success}</p> : null}
          </section>

          <section className="workspace-card">
            <div className="explorer-toolbar">
              <div className="explorer-toolbar-group">
                <button
                  className="toolbar-icon-button"
                  disabled={resolvedFolderId === null}
                  onClick={() => {
                    setActiveFolderId(parentFolderId);
                    setSelectedItemId(null);
                    setSelectedKind(null);
                  }}
                  type="button"
                >
                  ←
                </button>
                <button
                  className="toolbar-icon-button"
                  disabled={resolvedFolderId === null}
                  onClick={() => {
                    setActiveFolderId(parentFolderId);
                    setSelectedItemId(null);
                    setSelectedKind(null);
                  }}
                  type="button"
                >
                  ↑
                </button>
                <div className="toolbar-path" title={activeFolderLabel}>
                  {breadcrumbs.length === 0 ? "SDrive" : breadcrumbs.map((folder) => folder.name).join(" / ")}
                </div>
              </div>

              <div className="explorer-toolbar-group explorer-toolbar-meta">
                <span>{explorerEntries.length} Elemente</span>
                <span>{formatBytes(usage.storageBytes)}</span>
                <span>{currentFolderStats.folders} Ordner</span>
                <span>{currentFolderStats.files} Dateien</span>
              </div>
            </div>

            {explorerEntries.length === 0 ? (
              <article className="empty-state compact">
                <div>
                  <p className="eyebrow">Leer</p>
                  <h3>Dieser Ordner ist leer.</h3>
                  <p>Lege einen Ordner an oder lade Dateien hoch.</p>
                </div>
              </article>
            ) : (
              <div className="explorer-list">
                <div className="explorer-list-head">
                  <span>Name</span>
                  <span>Geaendert</span>
                  <span>Groesse</span>
                  <span>Aktion</span>
                </div>

                {explorerEntries.map((entry) => {
                  const isFolder = entry.kind === "folder";
                  const isSelected =
                    selectedKind === entry.kind && selectedItemId === entry.id;

                  return (
                    <button
                      className={`explorer-row${isSelected ? " is-selected" : ""}`}
                      key={entry.id}
                      onClick={() => {
                        setSelectedItemId(entry.id);
                        setSelectedKind(entry.kind);
                      }}
                      onDoubleClick={() => {
                        if (isFolder) {
                          setActiveFolderId(entry.id);
                          setSelectedItemId(null);
                          setSelectedKind(null);
                        }
                      }}
                      type="button"
                    >
                      <span className="explorer-name">
                        <span className={`explorer-icon${isFolder ? " is-folder" : ""}`} aria-hidden="true">
                          {isFolder ? "◫" : getFileBadge(entry.file)}
                        </span>
                        <span className="file-title-copy">
                          <strong>{entry.name}</strong>
                          <span>
                            {isFolder
                              ? `${getFolderStats(entry.id, folders, files).folders} Ordner · ${getFolderStats(entry.id, folders, files).files} Dateien`
                              : entry.file.owner.displayName}
                          </span>
                        </span>
                      </span>

                      <span className="explorer-meta">
                        {formatDate(entry.updatedAt)}
                        <small>{formatDateTime(entry.updatedAt)}</small>
                      </span>

                      <span className="explorer-meta">
                        {isFolder ? "Ordner" : formatBytes(entry.file.size)}
                        <small>{isFolder ? "Doppelklick öffnen" : `${entry.file.shareLinks.length} Links`}</small>
                      </span>

                      <span className="explorer-action">
                        {isFolder ? "Öffnen" : "Auswählen"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </section>

        <aside className="detail-panel">
          {selectedFolder ? (
            <section className="detail-card">
              <p className="eyebrow">Ordner</p>
              <h2>{selectedFolder.name}</h2>
              <p className="section-copy">
                {selectedFolderStats?.folders ?? 0} Unterordner, {selectedFolderStats?.files ?? 0} Dateien
              </p>
              <div className="detail-actions">
                <button
                  className="secondary-button"
                  disabled={
                    busyId === selectedFolder.id ||
                    (selectedFolderStats?.folders ?? 0) > 0 ||
                    (selectedFolderStats?.files ?? 0) > 0
                  }
                  onClick={() => void handleDeleteFolder(selectedFolder.id)}
                  type="button"
                >
                  Ordner löschen
                </button>
              </div>
            </section>
          ) : null}

          {selectedFile ? (
            <section className="detail-card">
              <p className="eyebrow">Datei</p>
              <h2>{selectedFile.name}</h2>
              <div className="detail-meta-grid">
                <div>
                  <span>Typ</span>
                  <strong>{selectedFile.mimeType || "Datei"}</strong>
                </div>
                <div>
                  <span>Größe</span>
                  <strong>{formatBytes(selectedFile.size)}</strong>
                </div>
                <div>
                  <span>Ordner</span>
                  <strong>
                    {selectedFile.folderId ? folderMap.get(selectedFile.folderId)?.name ?? "Root" : "Root"}
                  </strong>
                </div>
                <div>
                  <span>Update</span>
                  <strong>{formatDate(selectedFile.updatedAt)}</strong>
                </div>
              </div>

              <div className="detail-actions">
                <button
                  className="primary-button"
                  disabled={busyId === selectedFile.id}
                  onClick={() => void handleDownload(selectedFile)}
                  type="button"
                >
                  Download
                </button>
                <button
                  className="secondary-button"
                  disabled={busyId === selectedFile.id}
                  onClick={() => void handleDelete(selectedFile.id)}
                  type="button"
                >
                  Löschen
                </button>
              </div>
            </section>
          ) : null}

          {selectedFile ? (
            <section className="detail-card">
              <p className="eyebrow">Freigabe</p>
              <div className="detail-form">
                <label>
                  E-Mail
                  <input
                    autoComplete="email"
                    placeholder="person@firma.de"
                    value={shareEmail}
                    onChange={(event) => setShareEmail(event.target.value)}
                  />
                </label>
                <label>
                  Rechte
                  <select
                    value={shareRole}
                    onChange={(event) => setShareRole(event.target.value as PermissionRole)}
                  >
                    <option value="VIEWER">Nur ansehen</option>
                    <option value="EDITOR">Bearbeiten</option>
                  </select>
                </label>
                <button
                  className="primary-button"
                  disabled={busyId === selectedFile.id}
                  onClick={() => void handleCreateUserShare(selectedFile.id)}
                  type="button"
                >
                  Nutzer
                </button>
              </div>
              <div className="detail-form detail-form-link">
                <label>
                  Link
                  <select
                    value={linkRole}
                    onChange={(event) => setLinkRole(event.target.value as PermissionRole)}
                  >
                    <option value="VIEWER">Nur ansehen</option>
                    <option value="EDITOR">Bearbeiten</option>
                  </select>
                </label>
                <button
                  className="secondary-button"
                  disabled={busyId === selectedFile.id}
                  onClick={() => void handleCreateLink(selectedFile.id)}
                  type="button"
                >
                  Link
                </button>
              </div>
              <div className="share-counts">
                <span>{selectedFile.permissions.length} Personen</span>
                <span>{selectedFile.shareLinks.length} Links</span>
              </div>
            </section>
          ) : null}

          {isAdmin ? (
            <section className="detail-card admin-card">
              <p className="eyebrow">Limits</p>
              <div className="admin-list">
                {adminUsers.map((user) => {
                  const draft = adminDrafts[user.id] ?? { storage: "", files: "", folders: "" };
                  return (
                    <article className="admin-row" key={user.id}>
                      <div className="admin-user">
                        <strong>{user.displayName}</strong>
                        <small>{user.email}</small>
                      </div>
                      <label>
                        MB
                        <input
                          inputMode="numeric"
                          placeholder="∞"
                          value={draft.storage}
                          onChange={(event) =>
                            setAdminDrafts((current) => ({
                              ...current,
                              [user.id]: {
                                ...draft,
                                storage: event.target.value,
                              },
                            }))
                          }
                        />
                      </label>
                      <label>
                        Files
                        <input
                          inputMode="numeric"
                          placeholder="∞"
                          value={draft.files}
                          onChange={(event) =>
                            setAdminDrafts((current) => ({
                              ...current,
                              [user.id]: {
                                ...draft,
                                files: event.target.value,
                              },
                            }))
                          }
                        />
                      </label>
                      <label>
                        Ordner
                        <input
                          inputMode="numeric"
                          placeholder="∞"
                          value={draft.folders}
                          onChange={(event) =>
                            setAdminDrafts((current) => ({
                              ...current,
                              [user.id]: {
                                ...draft,
                                folders: event.target.value,
                              },
                            }))
                          }
                        />
                      </label>
                      <button
                        className="secondary-button"
                        disabled={adminBusyId === user.id}
                        onClick={() => void handleSaveLimit(user)}
                        type="button"
                      >
                        Speichern
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

function FolderTreeButton({
  node,
  depth,
  activeFolderId,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  activeFolderId: string | null;
  onSelect: (folderId: string) => void;
}) {
  return (
    <div className="folder-tree-node">
      <button
        className={`sidebar-nav-item${activeFolderId === node.id ? " is-active" : ""}`}
        onClick={() => onSelect(node.id)}
        style={{ paddingLeft: `${16 + depth * 14}px` }}
        type="button"
      >
        <span>
          <strong>{node.name}</strong>
          <small>
            {node.children.length} · {node.fileCount}
          </small>
        </span>
        <span className="sidebar-count">{node.fileCount}</span>
      </button>
      {node.children.map((child) => (
        <FolderTreeButton
          activeFolderId={activeFolderId}
          depth={depth + 1}
          key={child.id}
          node={child}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
