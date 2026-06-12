import { prisma } from "@/lib/prisma";

export async function cleanupExpiredTransferPackages() {
  return prisma.transferPackage.deleteMany({
    where: {
      expiresAt: {
        lte: new Date(),
      },
    },
  });
}

export async function cleanupExpiredShareLinks() {
  const [files, folders] = await Promise.all([
    prisma.fileShareLink.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    }),
    prisma.folderShareLink.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    }),
  ]);

  return {
    count: files.count + folders.count,
  };
}

export async function cleanupExpiredPublicRecords() {
  const [transfers, shareLinks] = await Promise.all([
    cleanupExpiredTransferPackages(),
    cleanupExpiredShareLinks(),
  ]);

  return {
    transfers: transfers.count,
    shareLinks: shareLinks.count,
  };
}
