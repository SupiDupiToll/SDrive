import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { cleanupExpiredShareLinks } from "@/lib/cleanup";

export type FileAccessRole = "OWNER" | "EDITOR" | "VIEWER";

export function createStorageKey() {
  return randomUUID();
}

export async function listOwnedFolders(userId: string) {
  return prisma.driveFolder.findMany({
    where: { ownerId: userId },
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

  return prisma.fileShareLink.findFirst({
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
