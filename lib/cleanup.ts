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
  return prisma.fileShareLink.deleteMany({
    where: {
      expiresAt: {
        lte: new Date(),
      },
    },
  });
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
