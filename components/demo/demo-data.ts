export type DemoPermissionRole = "VIEWER" | "EDITOR";

export type DemoShareLink = {
  id: string;
  token: string;
  role: DemoPermissionRole;
  expiresAt: string | null;
};

export type DemoFolderItem = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  shareLinks: DemoShareLink[];
};

export type DemoFileItem = {
  id: string;
  ownerId: string;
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
    role: DemoPermissionRole;
    user: {
      id: string;
      displayName: string;
      email: string;
    };
  }>;
  shareLinks: DemoShareLink[];
};

export type DemoUserLimit = {
  maxStorageBytes: number | null;
  maxFiles: number | null;
  maxFolders: number | null;
} | null;

export type DemoUsage = {
  storageBytes: number;
  fileCount: number;
  folderCount: number;
};

export type DemoAdminUserRow = {
  id: string;
  displayName: string;
  email: string;
  createdAt: string;
  limits: DemoUserLimit;
  usage: DemoUsage;
};

export type DemoAdminTransferFileRow = {
  id: string;
  name: string;
  size: number;
  mimeType: string | null;
  createdAt: string;
};

export type DemoAdminTransferRow = {
  id: string;
  token: string;
  expiresAt: string;
  passwordEnabled: boolean;
  senderName: string | null;
  senderEmail: string | null;
  message: string | null;
  createdAt: string;
  files: DemoAdminTransferFileRow[];
};

export type DemoAdminShareLinkRow = {
  id: string;
  token: string;
  kind: "FILE" | "FOLDER";
  role: DemoPermissionRole | null;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  target: {
    id: string;
    name: string;
    size: number | null;
    owner: {
      displayName: string;
      email: string;
    };
  };
  createdBy: {
    displayName: string;
    email: string;
  };
};

export type DemoAdminDashboard = {
  summary: {
    transferCount: number;
    transferFileCount: number;
    transferBytes: number;
    activeTransfers: number;
    shareLinkCount: number;
    activeShareLinks: number;
  };
  transfers: DemoAdminTransferRow[];
  shareLinks: DemoAdminShareLinkRow[];
};

export type DemoState = {
  userId: string;
  userEmail: string;
  userName: string;
  userLimit: DemoUserLimit;
  usage: DemoUsage;
  folders: DemoFolderItem[];
  files: DemoFileItem[];
  adminUsers: DemoAdminUserRow[];
  adminDashboard: DemoAdminDashboard;
  referenceTime: number;
};

const MB = 1024 * 1024;
const GB = 1024 * MB;

function daysAgo(days: number, hours = 0): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hours * 60 * 60 * 1000).toISOString();
}

function daysAhead(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function file(
  id: string,
  folderId: string | null,
  name: string,
  mimeType: string,
  size: number,
  daysOld: number,
): DemoFileItem {
  return {
    id,
    ownerId: "demo-user-1",
    name,
    size,
    mimeType,
    createdAt: daysAgo(daysOld + 3),
    updatedAt: daysAgo(daysOld),
    folderId,
    encryptionKey: "ZGVtby1rZXk=",
    iv: "ZGVtby1pdg==",
    owner: {
      displayName: "Max Mustermann",
      email: "max@mustermann.de",
    },
    permissions: [],
    shareLinks: [],
  };
}

function folder(
  id: string,
  parentId: string | null,
  name: string,
  daysOld: number,
): DemoFolderItem {
  return {
    id,
    name,
    parentId,
    createdAt: daysAgo(daysOld + 10),
    updatedAt: daysAgo(daysOld),
    shareLinks: [],
  };
}

export function createDemoState(): DemoState {
  const folders: DemoFolderItem[] = [
    folder("folder-urlaub", null, "Urlaub 2025", 20),
    folder("folder-urlaub-fotos", "folder-urlaub", "Fotos", 18),
    folder("folder-urlaub-tickets", "folder-urlaub", "Tickets", 15),
    folder("folder-arbeit", null, "Arbeit", 90),
    folder("folder-projekte", null, "Projekte", 60),
    folder("folder-projekte-sdrive", "folder-projekte", "SDrive Website", 12),
    folder("folder-dokumente", null, "Dokumente", 45),
    folder("folder-notizen", null, "Notizen", 30),
  ];

  const files: DemoFileItem[] = [
    file("file-projektbrief", null, "Projektbrief.pdf", "application/pdf", 1.2 * MB, 1),
    file("file-budget", null, "Budget 2026.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", 340 * 1024, 2),
    file("file-logo", null, "Logo_SDrive.png", "image/png", 640 * 1024, 3),
    file("file-teamfoto", null, "Team-Foto.jpg", "image/jpeg", 2.4 * MB, 4),
    file("file-intro", null, "Intro.mp4", "video/mp4", 86 * MB, 5),
    file("file-podcast", null, "Podcast-Folge-42.mp3", "audio/mpeg", 28 * MB, 6),
    file("file-readme", null, "README.txt", "text/plain", 4 * 1024, 0),
    file("file-quellcode", null, "quellcode.zip", "application/zip", 12 * MB, 8),
    file("file-notizen", null, "Notizen.md", "text/markdown", 7 * 1024, 1),
    file("file-buchung", "folder-urlaub-tickets", "Buchungsbestaetigung.pdf", "application/pdf", 180 * 1024, 12),
    file("file-packliste", "folder-urlaub", "Packliste.txt", "text/plain", 2 * 1024, 10),
    file("file-strand-1", "folder-urlaub-fotos", "Strand_01.jpg", "image/jpeg", 3.1 * MB, 9),
    file("file-strand-2", "folder-urlaub-fotos", "Strand_02.jpg", "image/jpeg", 2.8 * MB, 9),
    file("file-mittelmeer-1", "folder-urlaub-fotos", "Mittelmeer_01.jpg", "image/jpeg", 4.2 * MB, 8),
    file("file-vertrag", "folder-arbeit", "Vertrag.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 96 * 1024, 7),
    file("file-zeiterfassung", "folder-arbeit", "Zeiterfassung.csv", "text/csv", 22 * 1024, 3),
    file("file-planung", "folder-projekte-sdrive", "planung.md", "text/markdown", 5 * 1024, 1),
    file("file-sitemap", "folder-projekte-sdrive", "sitemap.txt", "text/plain", 3 * 1024, 2),
    file("file-rechnungen", "folder-dokumente", "Rechnungen.pdf", "application/pdf", 900 * 1024, 25),
    file("file-ausweis", "folder-dokumente", "Ausweis_scan.png", "image/png", 1.1 * MB, 40),
  ];

  const usage: DemoUsage = {
    storageBytes: files.reduce((total, entry) => total + entry.size, 0),
    fileCount: files.length,
    folderCount: folders.length,
  };

  const userLimit: DemoUserLimit = {
    maxStorageBytes: 2 * GB,
    maxFiles: 500,
    maxFolders: 50,
  };

  const adminUsers: DemoAdminUserRow[] = [
    {
      id: "demo-user-1",
      displayName: "Max Mustermann",
      email: "max@mustermann.de",
      createdAt: daysAgo(120),
      limits: userLimit,
      usage,
    },
    {
      id: "demo-user-2",
      displayName: "Lisa Meyer",
      email: "lisa@meyer.de",
      createdAt: daysAgo(80),
      limits: {
        maxStorageBytes: 1 * GB,
        maxFiles: 200,
        maxFolders: 30,
      },
      usage: {
        storageBytes: 320 * MB,
        fileCount: 42,
        folderCount: 8,
      },
    },
    {
      id: "demo-user-3",
      displayName: "SDrive Admin",
      email: "admin@drive.hub",
      createdAt: daysAgo(400),
      limits: null,
      usage: {
        storageBytes: 0,
        fileCount: 0,
        folderCount: 0,
      },
    },
  ];

  const adminTransfers: DemoAdminTransferRow[] = [
    {
      id: "transfer-1",
      token: "demo-transfer-1",
      expiresAt: daysAhead(2),
      passwordEnabled: false,
      senderName: "Markus Weber",
      senderEmail: "markus@weber-consulting.de",
      message: "Hier sind die finalen Layouts für die Website.",
      createdAt: daysAgo(0, 2),
      files: [
        { id: "tf-1-1", name: "Layout-Startseite.png", size: 4.8 * MB, mimeType: "image/png", createdAt: daysAgo(0, 2) },
        { id: "tf-1-2", name: "Layout-Admin.png", size: 5.1 * MB, mimeType: "image/png", createdAt: daysAgo(0, 2) },
      ],
    },
    {
      id: "transfer-2",
      token: "demo-transfer-2",
      expiresAt: daysAhead(5),
      passwordEnabled: true,
      senderName: null,
      senderEmail: null,
      message: null,
      createdAt: daysAgo(1),
      files: [
        { id: "tf-2-1", name: "Urlaubsbilder.zip", size: 240 * MB, mimeType: "application/zip", createdAt: daysAgo(1) },
        { id: "tf-2-2", name: "Video-Drohne.mp4", size: 680 * MB, mimeType: "video/mp4", createdAt: daysAgo(1) },
      ],
    },
    {
      id: "transfer-3",
      token: "demo-transfer-3",
      expiresAt: daysAgo(3),
      passwordEnabled: false,
      senderName: "Lena Hoffmann",
      senderEmail: "lena@hoffmann.de",
      message: "Bewerbungsunterlagen anbei.",
      createdAt: daysAgo(4),
      files: [{ id: "tf-3-1", name: "Bewerbung_2026.pdf", size: 420 * 1024, mimeType: "application/pdf", createdAt: daysAgo(4) }],
    },
    {
      id: "transfer-4",
      token: "demo-transfer-4",
      expiresAt: daysAhead(1),
      passwordEnabled: false,
      senderName: "Team Projektex",
      senderEmail: "team@projektex.io",
      message: "Zwischenstand aller Projektdateien.",
      createdAt: daysAgo(0, 5),
      files: [
        { id: "tf-4-1", name: "Konzept.pdf", size: 1.1 * MB, mimeType: "application/pdf", createdAt: daysAgo(0, 5) },
        { id: "tf-4-2", name: "Datenbank.sql", size: 34 * 1024, mimeType: "text/plain", createdAt: daysAgo(0, 5) },
        { id: "tf-4-3", name: "Mockups.fig", size: 9 * MB, mimeType: "application/octet-stream", createdAt: daysAgo(0, 5) },
      ],
    },
    {
      id: "transfer-5",
      token: "demo-transfer-5",
      expiresAt: daysAhead(3),
      passwordEnabled: true,
      senderName: "Sara",
      senderEmail: "sara@example.com",
      message: "Passwort hast du per Signal.",
      createdAt: daysAgo(2),
      files: [
        { id: "tf-5-1", name: "Privatfotos.zip", size: 180 * MB, mimeType: "application/zip", createdAt: daysAgo(2) },
      ],
    },
  ];

  const adminShareLinks: DemoAdminShareLinkRow[] = [
    {
      id: "share-1",
      token: "demo-share-1",
      kind: "FILE",
      role: "VIEWER",
      createdAt: daysAgo(6),
      expiresAt: null,
      revokedAt: null,
      target: {
        id: "file-projektbrief",
        name: "Projektbrief.pdf",
        size: 1.2 * MB,
        owner: { displayName: "Max Mustermann", email: "max@mustermann.de" },
      },
      createdBy: { displayName: "Max Mustermann", email: "max@mustermann.de" },
    },
    {
      id: "share-2",
      token: "demo-share-2",
      kind: "FILE",
      role: "EDITOR",
      createdAt: daysAgo(3),
      expiresAt: daysAhead(30),
      revokedAt: null,
      target: {
        id: "file-budget",
        name: "Budget 2026.xlsx",
        size: 340 * 1024,
        owner: { displayName: "Max Mustermann", email: "max@mustermann.de" },
      },
      createdBy: { displayName: "Max Mustermann", email: "max@mustermann.de" },
    },
    {
      id: "share-3",
      token: "demo-share-3",
      kind: "FOLDER",
      role: null,
      createdAt: daysAgo(2),
      expiresAt: null,
      revokedAt: null,
      target: {
        id: "folder-urlaub",
        name: "Urlaub 2025",
        size: null,
        owner: { displayName: "Max Mustermann", email: "max@mustermann.de" },
      },
      createdBy: { displayName: "Max Mustermann", email: "max@mustermann.de" },
    },
    {
      id: "share-4",
      token: "demo-share-4",
      kind: "FILE",
      role: "VIEWER",
      createdAt: daysAgo(20),
      expiresAt: null,
      revokedAt: daysAgo(5),
      target: {
        id: "file-vertrag",
        name: "Vertrag.docx",
        size: 96 * 1024,
        owner: { displayName: "Max Mustermann", email: "max@mustermann.de" },
      },
      createdBy: { displayName: "Lisa Meyer", email: "lisa@meyer.de" },
    },
    {
      id: "share-5",
      token: "demo-share-5",
      kind: "FILE",
      role: "VIEWER",
      createdAt: daysAgo(40),
      expiresAt: daysAgo(10),
      revokedAt: null,
      target: {
        id: "file-rechnungen",
        name: "Rechnungen.pdf",
        size: 900 * 1024,
        owner: { displayName: "Max Mustermann", email: "max@mustermann.de" },
      },
      createdBy: { displayName: "Max Mustermann", email: "max@mustermann.de" },
    },
  ];

  const adminDashboard: DemoAdminDashboard = {
    summary: {
      transferCount: adminTransfers.length,
      transferFileCount: adminTransfers.reduce((total, transfer) => total + transfer.files.length, 0),
      transferBytes: adminTransfers.reduce(
        (total, transfer) => total + transfer.files.reduce((sum, entry) => sum + entry.size, 0),
        0,
      ),
      activeTransfers: 3,
      shareLinkCount: adminShareLinks.length,
      activeShareLinks: 3,
    },
    transfers: adminTransfers,
    shareLinks: adminShareLinks,
  };

  return {
    userId: "demo-user-1",
    userEmail: "max@mustermann.de",
    userName: "Max Mustermann",
    userLimit,
    usage,
    folders,
    files,
    adminUsers,
    adminDashboard,
    referenceTime: Date.now(),
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function svgBlob(label: string, sublabel: string): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e8f0fe"/><stop offset="1" stop-color="#c3d7f8"/>
  </linearGradient></defs>
  <rect width="960" height="600" fill="url(#g)"/>
  <rect x="40" y="40" width="880" height="520" rx="16" fill="#ffffff" opacity="0.85"/>
  <circle cx="480" cy="220" r="70" fill="#2563eb" opacity="0.15"/>
  <text x="480" y="300" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#1d4ed8">${label}</text>
  <text x="480" y="350" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#4b5563">${sublabel}</text>
  <text x="480" y="500" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" fill="#9ca3af">SDrive Demo – Vorschau-Datei (keine echten Daten)</text>
</svg>`;
  return new Blob([svg], { type: "image/svg+xml" });
}

function textContent(name: string): string {
  return [
    `# ${name}`,
    "",
    "Dies ist eine Demo-Datei der SDrive Vorschau.",
    "",
    "Die Dateien in dieser Vorschau sind rein fiktiv und enthalten keine echten Daten.",
    "Alle Dateien sind Ende-zu-Ende mit AES-GCM (256 Bit) im Browser verschlüsselt.",
    "",
    "Zeichenumfang: nur zur Anschauung.",
    "",
    "Viel Spaß beim Stöbern!",
  ].join("\n");
}

let installed = false;

const WINDOW_MOCK_KEY = "__sdriveDemoApiMockInstalled";

declare global {
  interface Window {
    __sdriveDemoApiMockInstalled?: boolean;
  }
}

async function readJsonBody(init?: RequestInit) {
  if (!init?.body) {
    return null;
  }

  try {
    return (await new Response(init.body).json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function installDemoApiMock(getState: () => DemoState) {
  if (
    installed ||
    typeof window === "undefined" ||
    window[WINDOW_MOCK_KEY]
  ) {
    return () => undefined;
  }

  installed = true;
  window[WINDOW_MOCK_KEY] = true;
  const originalFetch = window.fetch;

  const mockFetch: typeof fetch = async (input, init) => {
    let url: URL;
    let method = "GET";

    if (input instanceof Request) {
      url = new URL(input.url);
      method = input.method.toUpperCase();
    } else if (typeof input === "string") {
      url = new URL(input, window.location.origin);
      method = (init?.method ?? "GET").toUpperCase();
    } else {
      url = new URL(input.href);
      method = (init?.method ?? "GET").toUpperCase();
    }

    const path = url.pathname;
    const state = getState();

    if (path === "/api/drive" && method === "GET") {
      return jsonResponse({
        files: state.files,
        folders: state.folders,
        usage: state.usage,
        limit: state.userLimit,
        adminUsers: state.adminUsers,
        isAdmin: true,
      });
    }

    if (path === "/api/admin/dashboard" && method === "GET") {
      return jsonResponse(state.adminDashboard);
    }

    if (path === "/api/folders" && method === "POST") {
      const body = (await readJsonBody(init)) as {
        name?: string;
        parentId?: string | null;
      } | null;
      const id = `demo-folder-${Date.now()}`;
      state.folders.push(
        folder(id, body?.parentId ?? null, body?.name ?? "Neuer Ordner", 0),
      );
      return jsonResponse({ id }, 201);
    }

    if (method === "POST" && /^\/api\/folders\/[^/]+\/share$/.test(path)) {
      return jsonResponse({
        shareUrl: `${window.location.origin}/share/demo-share-${Date.now()}`,
      });
    }

    if (method === "DELETE" && /^\/api\/folders\/[^/]+$/.test(path)) {
      const id = path.split("/")[3];
      state.folders = state.folders.filter((entry) => entry.id !== id);
      return jsonResponse({ ok: true });
    }

    if (method === "POST" && /^\/api\/files\/[^/]+\/share$/.test(path)) {
      const body = (await readJsonBody(init)) as { mode?: string } | null;
      if (body?.mode === "link") {
        return jsonResponse({
          shareUrl: `${window.location.origin}/share/demo-share-${Date.now()}`,
        });
      }
      return jsonResponse({ ok: true });
    }

    if (
      (method === "DELETE" || method === "PATCH") &&
      /^\/api\/files\/[^/]+$/.test(path)
    ) {
      if (method === "DELETE") {
        const id = path.split("/")[3];
        state.files = state.files.filter((entry) => entry.id !== id);
      }
      return jsonResponse({ ok: true });
    }

    if (method === "GET" && /^\/api\/files\/[^/]+\/download/.test(path)) {
      const id = path.split("/")[3];
      const entry = state.files.find((fileRow) => fileRow.id === id);
      const mime = entry?.mimeType?.toLowerCase() ?? "";
      const name = entry?.name ?? "demo.txt";

      const isText =
        mime.startsWith("text/") ||
        mime.includes("rtf") ||
        mime.includes("json") ||
        mime.includes("xml") ||
        mime.includes("csv") ||
        mime.includes("javascript") ||
        mime.includes("markdown");

      const blob = isText
        ? new Blob([textContent(name)], { type: "text/plain" })
        : svgBlob(name, "Vorschau-Datei");
      return new Response(blob, { status: 200 });
    }

    if (path === "/api/admin/limits" && method === "PATCH") {
      return jsonResponse({ ok: true });
    }

    if (method === "DELETE" && /^\/api\/admin\/share-links\/[^/]+$/.test(path)) {
      return jsonResponse({ ok: true });
    }

    if (path === "/api/transfers" && method === "POST") {
      return jsonResponse(
        {
          transferUrl: `${window.location.origin}/transfer/demo-transfer-neu`,
          expiresAt: daysAhead(7),
          passwordEnabled: false,
        },
        201,
      );
    }

    return originalFetch(input, init);
  };

  window.fetch = mockFetch;

  return () => {
    if (window.fetch === mockFetch) {
      window.fetch = originalFetch;
    }
    delete window[WINDOW_MOCK_KEY];
    installed = false;
  };
}

let demoState: DemoState | null = null;

export function getDemoState(): DemoState {
  if (!demoState) {
    demoState = createDemoState();
  }

  return demoState;
}
