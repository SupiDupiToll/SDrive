import { prisma } from "@/lib/prisma";
import {
  cleanupExpiredShareLinks,
  cleanupExpiredTransferPackages,
} from "@/lib/cleanup";

export type AdminTransferFileRow = {
  id: string;
  name: string;
  size: number;
  mimeType: string | null;
  createdAt: Date;
};

export type AdminTransferRow = {
  id: string;
  token: string;
  expiresAt: Date;
  passwordHash: string | null;
  passwordSalt: string | null;
  senderName: string | null;
  senderEmail: string | null;
  message: string | null;
  createdAt: Date;
  files: AdminTransferFileRow[];
};

export type AdminShareLinkRow = {
  id: string;
  token: string;
  kind: "FILE" | "FOLDER";
  role: "VIEWER" | "EDITOR" | null;
  createdAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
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

export async function listAdminTransfers() {
  return prisma.transferPackage.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      token: true,
      expiresAt: true,
      passwordHash: true,
      passwordSalt: true,
      senderName: true,
      senderEmail: true,
      message: true,
      createdAt: true,
      files: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          size: true,
          mimeType: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function listAdminShareLinks() {
  const [fileShareLinks, folderShareLinks] = await Promise.all([
    prisma.fileShareLink.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        token: true,
        role: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
        file: {
          select: {
            id: true,
            name: true,
            size: true,
            owner: {
              select: {
                displayName: true,
                email: true,
              },
            },
          },
        },
        createdBy: {
          select: {
            displayName: true,
            email: true,
          },
        },
      },
    }),
    prisma.folderShareLink.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        token: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
        folder: {
          select: {
            id: true,
            name: true,
            owner: {
              select: {
                displayName: true,
                email: true,
              },
            },
          },
        },
        createdBy: {
          select: {
            displayName: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return [
    ...fileShareLinks.map((shareLink) => ({
      id: shareLink.id,
      token: shareLink.token,
      kind: "FILE" as const,
      role: shareLink.role,
      createdAt: shareLink.createdAt,
      expiresAt: shareLink.expiresAt,
      revokedAt: shareLink.revokedAt,
      target: {
        id: shareLink.file.id,
        name: shareLink.file.name,
        size: shareLink.file.size,
        owner: {
          displayName: shareLink.file.owner.displayName,
          email: shareLink.file.owner.email,
        },
      },
      createdBy: shareLink.createdBy,
    })),
    ...folderShareLinks.map((shareLink) => ({
      id: shareLink.id,
      token: shareLink.token,
      kind: "FOLDER" as const,
      role: null,
      createdAt: shareLink.createdAt,
      expiresAt: shareLink.expiresAt,
      revokedAt: shareLink.revokedAt,
      target: {
        id: shareLink.folder.id,
        name: shareLink.folder.name,
        size: null,
        owner: {
          displayName: shareLink.folder.owner.displayName,
          email: shareLink.folder.owner.email,
        },
      },
      createdBy: shareLink.createdBy,
    })),
  ].sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
}

export async function getAdminDashboardData() {
  await Promise.all([
    cleanupExpiredTransferPackages(),
    cleanupExpiredShareLinks(),
  ]);

  const [transfers, shareLinks] = await Promise.all([
    listAdminTransfers(),
    listAdminShareLinks(),
  ]);

  const now = Date.now();

  return {
    summary: {
      transferCount: transfers.length,
      transferFileCount: transfers.reduce(
        (total, transfer) => total + transfer.files.length,
        0,
      ),
      transferBytes: transfers.reduce(
        (total, transfer) =>
          total + transfer.files.reduce((inner, file) => inner + file.size, 0),
        0,
      ),
      activeTransfers: transfers.filter((transfer) => transfer.expiresAt.getTime() > now)
        .length,
      shareLinkCount: shareLinks.length,
      activeShareLinks: shareLinks.filter(
        (shareLink) =>
          shareLink.revokedAt === null &&
          (shareLink.expiresAt === null || shareLink.expiresAt.getTime() > now),
      ).length,
    },
    transfers: transfers.map((transfer) => ({
      id: transfer.id,
      token: transfer.token,
      expiresAt: transfer.expiresAt.toISOString(),
      passwordEnabled: Boolean(transfer.passwordHash && transfer.passwordSalt),
      senderName: transfer.senderName,
      senderEmail: transfer.senderEmail,
      message: transfer.message,
      createdAt: transfer.createdAt.toISOString(),
      files: transfer.files.map((file) => ({
        id: file.id,
        name: file.name,
        size: file.size,
        mimeType: file.mimeType,
        createdAt: file.createdAt.toISOString(),
      })),
    })),
    shareLinks: shareLinks.map((shareLink) => ({
      id: shareLink.id,
      token: shareLink.token,
      kind: shareLink.kind,
      role: shareLink.role,
      createdAt: shareLink.createdAt.toISOString(),
      expiresAt: shareLink.expiresAt?.toISOString() ?? null,
      revokedAt: shareLink.revokedAt?.toISOString() ?? null,
      target: {
        id: shareLink.target.id,
        name: shareLink.target.name,
        size: shareLink.target.size,
        owner: {
          displayName: shareLink.target.owner.displayName,
          email: shareLink.target.owner.email,
        },
      },
      createdBy: {
        displayName: shareLink.createdBy.displayName,
        email: shareLink.createdBy.email,
      },
    })),
  };
}
