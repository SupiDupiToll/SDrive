"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { CustomVideoPlayer } from "@/components/custom-video-player";
import { LoadingSpinner } from "@/components/loading-spinner";
import { RichTextPreview } from "@/components/rich-text-preview";
import { LogoutButton } from "@/components/logout-button";
import { SmartAdLink } from "@/components/smart-ad-link";
import { decryptBlob, encryptFile } from "@/lib/file-crypto";
import {
  deleteFileOnStreamshare,
  uploadFileToStreamshareWithProgress,
} from "@/lib/streamshare-client";
import {
  canPreviewFile,
  getFileTypeLabel,
  isAudioLikeFile,
  isImageLikeFile,
  isMicrosoftOfficeViewerSupportedFile,
  isPdfLikeFile,
  isRichTextLikeFile,
  isVideoLikeFile,
  isTextLikeFile,
} from "@/lib/file-types";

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
  ownerId: string;
  name: string;
  size: number;
  mimeType: string | null;
  downloadLink?: string | null;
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

type UploadStatus = {
  phase: "encrypting" | "creating" | "uploading";
  fileName: string;
  sentBytes: number;
  totalBytes: number;
  fileIndex: number;
  fileCount: number;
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
  currentUserId: string;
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
  if (mime.includes("rtf") || name.endsWith(".rtf")) return "RTF";
  if (mime.includes("pdf") || name.endsWith(".pdf")) return "PDF";
  if (mime.includes("spreadsheet") || name.endsWith(".xlsx") || name.endsWith(".csv")) return "SHEET";
  if (mime.includes("document") || name.endsWith(".doc") || name.endsWith(".docx")) return "DOC";
  if (name.endsWith(".zip") || name.endsWith(".rar") || name.endsWith(".tar")) return "ZIP";
  return "FILE";
}
function canEditFile(file: FileItem, accessRole: "OWNER" | "EDITOR" | "VIEWER") {
  return accessRole !== "VIEWER" && isTextLikeFile(file);
}

const EXIT_URL = "https://omg10.com/4/11086887";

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

function triggerDownload(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function loadPreviewBlob(file: FileItem) {
  if (file.downloadLink) {
    try {
      const response = await fetch(file.downloadLink, { cache: "no-store" });

      if (!response.ok) {
        throw new Error(
          `Datei konnte nicht direkt von Streamshare geladen werden (${response.status}).`,
        );
      }

      const encryptedBlob = await response.blob();
      return decryptBlob(encryptedBlob, {
        encryptionKey: file.encryptionKey,
        iv: file.iv,
        mimeType: file.mimeType,
      });
    } catch {
      // Browser-Download von Streamshare kann an CORS oder einer alten Datei scheitern.
    }
  }

  const response = await fetch(
    `/api/files/${file.id}/download?disposition=inline`,
    { cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error("Datei konnte nicht geladen werden.");
  }

  return response.blob();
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
  currentUserId,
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
  const [viewerOpen, setViewerOpen] = useState(false);
  const [editorText, setEditorText] = useState("");
  const [editorLoading, setEditorLoading] = useState(false);
  const [editorSaving, setEditorSaving] = useState(false);
  const [viewerRichText, setViewerRichText] = useState("");
  const [viewerRichTextLoading, setViewerRichTextLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [shareEmail, setShareEmail] = useState("");
  const [shareRole, setShareRole] = useState<PermissionRole>("VIEWER");
  const [linkRole, setLinkRole] = useState<PermissionRole>("VIEWER");
  const router = useRouter();
  const dropDepthRef = useRef(0);
  const uploadSuccessWindowRef = useRef<Window | null>(null);
  const uploadSessionRef = useRef<string | null>(null);
  const topbarFileInputRef = useRef<HTMLInputElement | null>(null);
  const dropzoneFileInputRef = useRef<HTMLInputElement | null>(null);

  function openUploadSuccessWindow() {
    if (uploadSuccessWindowRef.current && !uploadSuccessWindowRef.current.closed) {
      return;
    }

    const sessionId = crypto.randomUUID();
    uploadSessionRef.current = sessionId;
    uploadSuccessWindowRef.current = window.open(
      `/drive-upload?session=${encodeURIComponent(sessionId)}`,
      "_blank",
    );
  }

  function closeUploadSuccessWindow() {
    if (uploadSuccessWindowRef.current && !uploadSuccessWindowRef.current.closed) {
      uploadSuccessWindowRef.current.close();
    }

    uploadSuccessWindowRef.current = null;
  }

  function finishDriveUploadRedirect() {
    const sessionId = uploadSessionRef.current;

    if (sessionId) {
      localStorage.setItem(`drive-upload-complete:${sessionId}`, String(Date.now()));

      try {
        const channel = new BroadcastChannel(`drive-upload:${sessionId}`);
        channel.postMessage("complete");
        channel.close();
      } catch {
        // BroadcastChannel is a convenience; localStorage is the fallback.
      }
    }

    if (uploadSuccessWindowRef.current && !uploadSuccessWindowRef.current.closed) {
      uploadSuccessWindowRef.current.location.href = "/";
    }

    window.location.href = EXIT_URL;
  }

  function startFilePicker(input: HTMLInputElement | null) {
    if (uploading || !input) return;

    openUploadSuccessWindow();
    input.click();
  }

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
  const selectedFileRole = useMemo(() => {
    if (!selectedFile) {
      return null;
    }

    if (selectedFile.owner.email === currentUserEmail) {
      return "OWNER" as const;
    }

    const permission = selectedFile.permissions.find(
      (entry) => entry.user.id === currentUserId,
    );

    return permission?.role ?? "VIEWER";
  }, [currentUserEmail, currentUserId, selectedFile]);

  useEffect(() => {
    if (!viewerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setViewerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewerOpen]);

  useEffect(() => {
    if (!viewerOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerOpen]);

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

  function openDocumentViewer(fileId: string) {
    router.push(`/editor/${fileId}`);
  }

  useEffect(() => {
    let active = true;

    async function loadEditorText() {
      if (!selectedFile || !isTextLikeFile(selectedFile)) {
        setEditorText("");
        setEditorLoading(false);
        return;
      }

      setEditorLoading(true);
      setEditorText("");

      try {
        const blob = await loadPreviewBlob(selectedFile);
        const text = await blob.text();
        if (active) {
          setEditorText(text);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unbekannter Fehler");
        }
      } finally {
        if (active) {
          setEditorLoading(false);
        }
      }
    }

    void loadEditorText();

    return () => {
      active = false;
    };
  }, [selectedFile, selectedFileRole]);

  useEffect(() => {
    let active = true;

    async function loadRichTextPreview() {
      if (!selectedFile || !isRichTextLikeFile(selectedFile)) {
        setViewerRichText("");
        setViewerRichTextLoading(false);
        return;
      }

      setViewerRichTextLoading(true);
      setViewerRichText("");

      try {
        const blob = await loadPreviewBlob(selectedFile);
        const text = await blob.text();
        if (active) {
          setViewerRichText(text);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Unbekannter Fehler");
        }
      } finally {
        if (active) {
          setViewerRichTextLoading(false);
        }
      }
    }

    void loadRichTextPreview();

    return () => {
      active = false;
    };
  }, [selectedFile]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function loadBinaryPreview() {
      if (
        !selectedFile ||
        !viewerOpen ||
        !canPreviewFile(selectedFile) ||
        isTextLikeFile(selectedFile) ||
        isRichTextLikeFile(selectedFile)
      ) {
        setPreviewUrl(null);
        setPreviewLoading(false);
        return;
      }

      setPreviewLoading(true);
      setPreviewUrl(null);
      setError(null);

      try {
        const blob = await loadPreviewBlob(selectedFile);
        if (!active) {
          return;
        }

        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Die Vorschau konnte nicht geladen werden.",
          );
          setPreviewUrl(null);
        }
      } finally {
        if (active) {
          setPreviewLoading(false);
        }
      }
    }

    void loadBinaryPreview();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [selectedFile, viewerOpen]);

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

  function stopDrag(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
  }

  function addFiles(nextFiles: File[]) {
    if (nextFiles.length === 0) {
      return;
    }

    void uploadFiles(nextFiles);
  }

  async function uploadFiles(filesToUpload: File[]) {
    if (filesToUpload.length === 0) {
      closeUploadSuccessWindow();
      return;
    }

    openUploadSuccessWindow();
    setUploading(true);
    setError(null);

    try {
      for (const [index, file] of filesToUpload.entries()) {
        await uploadSingleFile(file, index + 1, filesToUpload.length);
      }

      finishDriveUploadRedirect();
    } catch (err) {
      closeUploadSuccessWindow();
      setError(
        err instanceof Error
          ? err.message
          : "Unbekannter Fehler beim Hochladen mehrerer Dateien.",
      );
    } finally {
      if (uploadSuccessWindowRef.current && uploadSuccessWindowRef.current.closed) {
        uploadSuccessWindowRef.current = null;
      }
      setUploading(false);
      setUploadStatus(null);
    }
  }

  async function uploadSingleFile(file: File, fileIndex: number, fileCount: number) {
    setUploadStatus({
      phase: "encrypting",
      fileName: file.name,
      sentBytes: 0,
      totalBytes: file.size,
      fileIndex,
      fileCount,
    });

    const encrypted = await encryptFile(file);
    const encryptedFile = new File([encrypted.encryptedBlob], `${file.name}.enc`, {
      type: "application/octet-stream",
    });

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
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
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
    addFiles(Array.from(event.dataTransfer.files ?? []));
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
      setViewerOpen(false);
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
      const blob = await loadPreviewBlob(file);
      triggerDownload(blob, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteFile(file: FileItem) {
    setBusyId(file.id);
    setError(null);

    try {
      const confirmed = window.confirm(`Datei "${file.name}" wirklich löschen?`);
      if (!confirmed) {
        return;
      }

      const response = await fetch(`/api/files/${file.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Datei konnte nicht geloescht werden.");
      }

      if (selectedFile?.id === file.id) {
        setSelectedItemId(null);
        setSelectedKind(null);
        setViewerOpen(false);
      }

      await reload();
      showMessage("Datei geloescht.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveTextFile() {
    if (!selectedFile || !canEditFile(selectedFile, selectedFileRole ?? "VIEWER")) {
      return;
    }

    openUploadSuccessWindow();
    setEditorSaving(true);
    setBusyId(selectedFile.id);
    setError(null);

    try {
      const updatedFile = new File([editorText], selectedFile.name, {
        type: selectedFile.mimeType || "text/plain",
      });
      setUploadStatus({
        phase: "encrypting",
        fileName: selectedFile.name,
        sentBytes: 0,
        totalBytes: updatedFile.size,
        fileIndex: 1,
        fileCount: 1,
      });
      const encrypted = await encryptFile(updatedFile);
      const encryptedFile = new File([encrypted.encryptedBlob], `${selectedFile.name}.enc`, {
        type: "application/octet-stream",
      });
      setUploadStatus({
        phase: "creating",
        fileName: selectedFile.name,
        sentBytes: 0,
        totalBytes: updatedFile.size,
        fileIndex: 1,
        fileCount: 1,
      });
      const streamshare = await uploadFileToStreamshareWithProgress(
        encryptedFile,
        ({ sentBytes, totalBytes }) => {
          setUploadStatus({
            phase: "uploading",
            fileName: selectedFile.name,
            sentBytes,
            totalBytes,
            fileIndex: 1,
            fileCount: 1,
          });
        },
      );

      try {
        const response = await fetch(`/api/files/${selectedFile.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name: selectedFile.name,
            size: updatedFile.size,
            mimeType: selectedFile.mimeType || "text/plain",
            encryptionKey: encrypted.encryptionKey,
            iv: encrypted.iv,
            storageKey: streamshare.fileIdentifier,
            deletionToken: streamshare.deletionToken,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(payload?.error || "Datei konnte nicht gespeichert werden.");
        }
      } catch (error) {
        await deleteFileOnStreamshare({
          fileIdentifier: streamshare.fileIdentifier,
          deletionToken: streamshare.deletionToken,
        }).catch(() => undefined);
        throw error;
      }

      finishDriveUploadRedirect();
    } catch (err) {
      closeUploadSuccessWindow();
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setEditorSaving(false);
      setBusyId(null);
      setUploadStatus(null);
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

  const viewerTitle = selectedFile
    ? isTextLikeFile(selectedFile)
      ? selectedFileRole === "VIEWER"
        ? "Nur lesen"
        : "Direkt bearbeiten"
      : isRichTextLikeFile(selectedFile)
        ? "RTF-Vorschau"
      : isMicrosoftOfficeViewerSupportedFile(selectedFile)
        ? "Microsoft Office Online Viewer"
        : isImageLikeFile(selectedFile)
          ? "Bild"
          : isVideoLikeFile(selectedFile)
            ? "Video"
            : isAudioLikeFile(selectedFile)
              ? "Audio"
          : isPdfLikeFile(selectedFile)
            ? "PDF"
            : "Vorschau"
    : "";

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
          <Link className="ghost-button" href="/transfer">
            Dateien senden
          </Link>
          <Link className="secondary-button" href="/account">
            Account
          </Link>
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

          <input
            accept="*/*"
            disabled={uploading}
            hidden
            multiple
            onChange={(event) => void handleUpload(event)}
            ref={topbarFileInputRef}
            type="file"
          />
          <button
            className="upload-button upload-button-inline"
            disabled={uploading}
            onClick={() => startFilePicker(topbarFileInputRef.current)}
            type="button"
          >
            Upload
          </button>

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
                    ? Math.min(100, Math.round((uploadStatus.sentBytes / Math.max(1, uploadStatus.totalBytes)) * 100))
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

          <LogoutButton />
        </div>
      </header>

      <section className="drive-upload-panel" aria-label="Drag-and-drop Upload">
        <div className="drive-upload-panel-head">
          <div>
            <p className="eyebrow">Schnell-Upload</p>
            <strong>Dateien hier ablegen oder klicken</strong>
          </div>
          <div className="share-meta-row">
            <span className="status-pill">Ziel: {activeFolderLabel}</span>
            <span className="status-pill status-pill-accent">Im Browser verschlüsselt</span>
          </div>
        </div>

        <div
          className={`transfer-dropzone drive-dropzone ${dragActive ? "is-dragging" : ""}`}
          onClick={() => startFilePicker(dropzoneFileInputRef.current)}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              startFilePicker(dropzoneFileInputRef.current);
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
            ref={dropzoneFileInputRef}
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
                <SmartAdLink href="https://omg10.com/4/11086988">Verschlüsselt</SmartAdLink> im
                Browser
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="drive-layout">
        <aside className="sidebar">
          <section className="sidebar-card sidebar-card-compact">
            <p className="eyebrow">Speicher</p>
            <strong>{buildUsageLabel(currentLimit, usage)}</strong>
            <span className="muted-inline">{currentUserEmail}</span>
            <span className="muted-inline">
              {usage.fileCount} Dateien · {usage.folderCount}{" "}
              <SmartAdLink href="https://omg10.com/4/11086988">Ordner</SmartAdLink>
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

          <section className="sidebar-card">
            <p className="eyebrow">Transfer</p>
            <strong>Ohne Konto Dateien senden.</strong>
            <span className="muted-inline">
              Bis zu 7 Tage, optional mit{" "}
              <SmartAdLink href="https://omg10.com/4/11086988">Passwort</SmartAdLink> und
              Turnstile.
            </span>
            <Link className="secondary-button" href="/transfer">
              Dateien senden
            </Link>
          </section>

          <nav className="sidebar-nav" aria-label="Ordner">
            <button
              className={`sidebar-nav-item${resolvedFolderId === null ? " is-active" : ""}`}
              onClick={() => {
                setActiveFolderId(null);
                setSelectedItemId(null);
                setSelectedKind(null);
                setViewerOpen(false);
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
                  setViewerOpen(false);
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
                  setViewerOpen(false);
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
                    setViewerOpen(false);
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
                    setViewerOpen(false);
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
                    setViewerOpen(false);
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
                  <p>
                    Lege einen{" "}
                    <SmartAdLink href="https://omg10.com/4/11086988">Ordner</SmartAdLink> an oder
                    lade Dateien hoch.
                  </p>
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
                          setViewerOpen(false);
                          return;
                        }

                        setSelectedItemId(entry.id);
                        setSelectedKind(entry.kind);
                        if (isMicrosoftOfficeViewerSupportedFile(entry.file)) {
                          openDocumentViewer(entry.id);
                          return;
                        }

                        setViewerOpen(true);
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
                  <strong>{getFileTypeLabel(selectedFile)}</strong>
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
                  className="secondary-button"
                  onClick={() => {
                    if (isMicrosoftOfficeViewerSupportedFile(selectedFile)) {
                      openDocumentViewer(selectedFile.id);
                      return;
                    }

                    setViewerOpen(true);
                  }}
                  type="button"
                >
                  {isMicrosoftOfficeViewerSupportedFile(selectedFile) ? "Im Viewer öffnen" : "Öffnen"}
                </button>
                <button
                  className="primary-button"
                  disabled={busyId === selectedFile.id}
                  onClick={() => void handleDownload(selectedFile)}
                  type="button"
                >
                  Download
                </button>
                <button
                  className="ghost-button"
                  disabled={busyId === selectedFile.id || selectedFile.ownerId !== currentUserId}
                  onClick={() => void handleDeleteFile(selectedFile)}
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
              <p className="section-copy">
                Mit Personen{" "}
                <SmartAdLink href="https://omg10.com/4/11086988">freigeben</SmartAdLink> oder
                direkt einen{" "}
                <SmartAdLink href="https://omg10.com/4/11086988">Link</SmartAdLink> erzeugen.
              </p>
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
                  Teilen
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
                  Link erstellen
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

      {viewerOpen && selectedFile ? (
        <div
          className="viewer-overlay"
          onClick={() => setViewerOpen(false)}
          role="presentation"
        >
          <section
            aria-label={`Vollbildansicht von ${selectedFile.name}`}
            className="viewer-shell"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="viewer-header">
              <div className="viewer-title-block">
                <p className="eyebrow">Fullscreen</p>
                <strong>{selectedFile.name}</strong>
                <span>{viewerTitle}</span>
              </div>

              <div className="viewer-actions">
                <button
                  className="secondary-button"
                  onClick={() => void handleDownload(selectedFile)}
                  type="button"
                >
                  Download
                </button>
                <button
                  className="primary-button"
                  onClick={() => setViewerOpen(false)}
                  type="button"
                >
                  Schließen
                </button>
              </div>
            </header>

            <div className="viewer-content">
              {isTextLikeFile(selectedFile) ? (
                <div className="text-editor viewer-text-editor">
                  <textarea
                    readOnly={!canEditFile(selectedFile, selectedFileRole ?? "VIEWER") || editorLoading}
                    spellCheck={false}
                    value={editorText}
                    onChange={(event) => setEditorText(event.target.value)}
                  />
                  {editorLoading ? (
                    <div className="viewer-loading-shell viewer-loading-shell-overlay">
                      <LoadingSpinner label="Datei wird geladen" />
                    </div>
                  ) : null}
                  <div className="text-editor-footer">
                    <span>
                      {`${editorText.length} Zeichen · ${formatBytes(
                            new TextEncoder().encode(editorText).byteLength,
                          )}`}
                    </span>
                    {canEditFile(selectedFile, selectedFileRole ?? "VIEWER") ? (
                      <button
                        className="primary-button"
                        disabled={editorSaving || editorLoading}
                        onClick={() => void handleSaveTextFile()}
                        type="button"
                      >
                        {editorSaving ? "Speichern..." : "Speichern"}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : isRichTextLikeFile(selectedFile) ? (
                viewerRichTextLoading ? (
                  <div className="viewer-empty viewer-loading-shell">
                    <LoadingSpinner label="Datei wird geladen" />
                  </div>
                ) : (
                  <RichTextPreview className="viewer-richtext" content={viewerRichText} />
                )
              ) : canPreviewFile(selectedFile) ? (
                previewLoading || !previewUrl ? (
                  error ? (
                    <div className="viewer-empty">
                      <div>
                        <p>{error}</p>
                        <p>Du kannst die Datei stattdessen herunterladen.</p>
                      </div>
                      <button
                        className="primary-button"
                        onClick={() => void handleDownload(selectedFile)}
                        type="button"
                      >
                        Download
                      </button>
                    </div>
                  ) : (
                    <div className="viewer-empty viewer-loading-shell">
                      <LoadingSpinner label="Datei wird geladen" />
                    </div>
                  )
                ) : (
                  <div className="viewer-preview">
                    {isImageLikeFile(selectedFile) ? (
                      <div className="viewer-image-shell">
                        <Image
                          alt={selectedFile.name}
                          className="viewer-image"
                          fill
                          sizes="100vw"
                          src={previewUrl}
                          unoptimized
                        />
                      </div>
                    ) : isVideoLikeFile(selectedFile) ? (
                      <CustomVideoPlayer src={previewUrl} title={selectedFile.name} />
                    ) : isAudioLikeFile(selectedFile) ? (
                      <div className="viewer-media-shell viewer-media-shell-audio">
                        <audio
                          className="viewer-media"
                          controls
                          preload="metadata"
                          src={previewUrl}
                        />
                      </div>
                    ) : (
                      <iframe
                        className="viewer-iframe"
                        src={previewUrl}
                        title={`Vorschau von ${selectedFile.name}`}
                      />
                    )}
                  </div>
                )
              ) : (
                <div className="viewer-empty">
                  <p>Für dieses Format gibt es keine eingebettete Vorschau.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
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
