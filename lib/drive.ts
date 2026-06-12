import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { cleanupExpiredShareLinks } from "@/lib/cleanup";

export type FileAccessRole = "OWNER" | "EDITOR" | "VIEWER";

type BaseShareRecord = {
  token: string;
  expiresAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  createdBy: {
    displayName: string;
    email: string;
  };
};

export type FileShareRecord = BaseShareRecord & {
  kind: "FILE";
  role: "VIEWER" | "EDITOR";
  file: {
    id: string;
    ownerId: string;
    name: string;
    size: number;
    mimeType: string | null;
    storageKey: string;
    deletionToken: string | null;
    downloadLink: string | null;
    encryptionKey: string;
    iv: string;
    createdAt: Date;
    updatedAt: Date;
    owner: {
      displayName: string;
      email: string;
    };
    folder: {
      id: string;
      name: string;
      parentId: string | null;
    } | null;
    permissions: Array<{
      id: string;
      role: "VIEWER" | "EDITOR";
      user: {
        id: string;
        displayName: string;
        email: string;
      };
    }>;
    shareLinks: Array<{
      id: string;
      token: string;
    }>;
  };
};

export type FolderShareRecord = BaseShareRecord & {
  kind: "FOLDER";
  folder: {
    id: string;
    ownerId: string;
    parentId: string | null;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    owner: {
      displayName: string;
      email: string;
    };
  };
};

export type ShareRecord = FileShareRecord | FolderShareRecord;

export function createStorageKey() {
  return randomUUID();
}

export async function listOwnedFolders(userId: string) {
  return prisma.driveFolder.findMany({
    where: { ownerId: userId },
    include: {
      shareLinks: {
        where: {
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
  });
}

export async function listAccessibleFiles(userId: string) {
  await cleanupExpiredShareLinks();

  return prisma.driveFile.findMany({
    where: {
      OR: [
        { ownerId: userId },
        { permissions: { some: { userId } } },
      ],
    },
    include: {
      owner: true,
      folder: true,
      permissions: {
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
      shareLinks: {
        where: {
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function listFolderContents(userId: string, folderId: string | null) {
  const [folders, files] = await Promise.all([
    prisma.driveFolder.findMany({
      where: {
        ownerId: userId,
        parentId: folderId,
      },
      orderBy: { name: "asc" },
    }),
    prisma.driveFile.findMany({
      where: {
        folderId,
        OR: [
          { ownerId: userId },
          { permissions: { some: { userId } } },
        ],
      },
      include: {
        owner: true,
        folder: true,
        permissions: {
          include: { user: true },
          orderBy: { createdAt: "asc" },
        },
        shareLinks: {
          where: {
            revokedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return { folders, files };
}

export async function getFileAccess(fileId: string, userId: string) {
  const file = await prisma.driveFile.findFirst({
    where: {
      id: fileId,
      OR: [
        { ownerId: userId },
        { permissions: { some: { userId } } },
      ],
    },
    include: {
      owner: true,
      folder: true,
      permissions: { include: { user: true } },
      shareLinks: {
        where: {
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      },
    },
  });

  if (!file) {
    return null;
  }

  if (file.ownerId === userId) {
    return { file, role: "OWNER" as const };
  }

  const permission = file.permissions.find((entry) => entry.userId === userId);
  return { file, role: permission?.role ?? "VIEWER" };
}

export async function resolveShareLink(token: string) {
  await cleanupExpiredShareLinks();

  const fileShare = await prisma.fileShareLink.findFirst({
    where: {
      token,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: {
      file: {
        include: {
          owner: true,
          folder: true,
          permissions: { include: { user: true } },
          shareLinks: { where: { revokedAt: null } },
        },
      },
      createdBy: true,
    },
  });

  if (fileShare) {
    return {
      ...fileShare,
      kind: "FILE" as const,
    } satisfies FileShareRecord;
  }

  const folderShare = await prisma.folderShareLink.findFirst({
    where: {
      token,
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: {
      folder: {
        include: {
          owner: true,
        },
      },
      createdBy: true,
    },
  });

  if (folderShare) {
    return {
      ...folderShare,
      kind: "FOLDER" as const,
    } satisfies FolderShareRecord;
  }

  return null;
}

export async function createShareLink(params: {
  fileId: string;
  createdById: string;
  role: "VIEWER" | "EDITOR";
  expiresAt?: Date | null;
}) {
  return prisma.fileShareLink.create({
    data: {
      fileId: params.fileId,
      createdById: params.createdById,
      role: params.role,
      expiresAt: params.expiresAt ?? null,
      token: randomUUID(),
    },
  });
}

export async function createFolderShareLink(params: {
  folderId: string;
  createdById: string;
  expiresAt?: Date | null;
}) {
  return prisma.folderShareLink.create({
    data: {
      folderId: params.folderId,
      createdById: params.createdById,
      expiresAt: params.expiresAt ?? null,
      token: randomUUID(),
    },
  });
}

async function isFolderDescendantOf(folderId: string | null, ancestorFolderId: string) {
  let currentFolderId = folderId;

  while (currentFolderId) {
    if (currentFolderId === ancestorFolderId) {
      return true;
    }

    const folder = await prisma.driveFolder.findUnique({
      where: { id: currentFolderId },
      select: { parentId: true },
    });

    if (!folder) {
      return false;
    }

    currentFolderId = folder.parentId;
  }

  return false;
}

export async function getSharedFileAccess(fileId: string, token: string) {
  const share = await resolveShareLink(token);
  if (!share) {
    return null;
  }

  if (share.kind === "FILE") {
    return share.file.id === fileId ? share.file : null;
  }

  const file = await prisma.driveFile.findUnique({
    where: { id: fileId },
    include: {
      owner: true,
      folder: true,
      permissions: {
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
      shareLinks: {
        where: {
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!file) {
    return null;
  }

  const permitted = await isFolderDescendantOf(file.folderId, share.folder.id);
  return permitted ? file : null;
}

export async function getSharedFolderContext(
  token: string,
  requestedFolderId?: string | null,
) {
  const share = await resolveShareLink(token);

  if (!share || share.kind !== "FOLDER") {
    return null;
  }

  const activeFolderId = requestedFolderId ?? share.folder.id;
  const permitted = await isFolderDescendantOf(activeFolderId, share.folder.id);

  if (!permitted) {
    return null;
  }

  const [currentFolder, folders, files] = await Promise.all([
    prisma.driveFolder.findFirst({
      where: {
        id: activeFolderId,
        ownerId: share.folder.ownerId,
      },
      select: {
        id: true,
        name: true,
        parentId: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.driveFolder.findMany({
      where: {
        ownerId: share.folder.ownerId,
        parentId: activeFolderId,
      },
      select: {
        id: true,
        name: true,
        parentId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.driveFile.findMany({
      where: {
        ownerId: share.folder.ownerId,
        folderId: activeFolderId,
      },
      select: {
        id: true,
        name: true,
        size: true,
        mimeType: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  if (!currentFolder) {
    return null;
  }

  const breadcrumbs: Array<{
    id: string;
    name: string;
    parentId: string | null;
  }> = [];
  let currentTrail: { id: string; name: string; parentId: string | null } | null =
    currentFolder;

  while (currentTrail) {
    breadcrumbs.unshift({
      id: currentTrail.id,
      name: currentTrail.name,
      parentId: currentTrail.parentId,
    });

    if (!currentTrail.parentId) {
      break;
    }

    currentTrail = await prisma.driveFolder.findFirst({
      where: {
        id: currentTrail.parentId,
        ownerId: share.folder.ownerId,
      },
      select: {
        id: true,
        name: true,
        parentId: true,
      },
    });
  }

  return {
    share,
    currentFolder,
    folders,
    files,
    breadcrumbs,
  };
}
