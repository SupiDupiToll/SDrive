import { prisma } from "@/lib/prisma";

export type UserUsage = {
  storageBytes: number;
  fileCount: number;
  folderCount: number;
};

export type UserLimitConfig = {
  maxStorageBytes: number | null;
  maxFiles: number | null;
  maxFolders: number | null;
};

export async function getUserUsage(userId: string): Promise<UserUsage> {
  const [fileStats, folderCount] = await Promise.all([
    prisma.driveFile.aggregate({
      where: { ownerId: userId },
      _sum: { size: true },
      _count: { _all: true },
    }),
    prisma.driveFolder.count({
      where: { ownerId: userId },
    }),
  ]);

  return {
    storageBytes: fileStats._sum.size ?? 0,
    fileCount: fileStats._count._all,
    folderCount,
  };
}

export async function getUserLimit(userId: string) {
  return prisma.userLimit.findUnique({
    where: { userId },
  });
}

export async function ensureUploadWithinLimit(
  userId: string,
  fileSize: number,
) {
  const [usage, limit] = await Promise.all([
    getUserUsage(userId),
    getUserLimit(userId),
  ]);

  if (!limit) {
    return;
  }

  if (
    typeof limit.maxFiles === "number" &&
    usage.fileCount + 1 > limit.maxFiles
  ) {
    throw new Error("Dateilimit erreicht.");
  }

  if (
    typeof limit.maxStorageBytes === "number" &&
    usage.storageBytes + fileSize > limit.maxStorageBytes
  ) {
    throw new Error("Speicherlimit erreicht.");
  }
}

export async function ensureFolderWithinLimit(userId: string) {
  const [usage, limit] = await Promise.all([
    getUserUsage(userId),
    getUserLimit(userId),
  ]);

  if (!limit) {
    return;
  }

  if (
    typeof limit.maxFolders === "number" &&
    usage.folderCount + 1 > limit.maxFolders
  ) {
    throw new Error("Ordnerlimit erreicht.");
  }
}

export async function listAdminUsers() {
  const users = await prisma.user.findMany({
    include: {
      limits: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  const stats = await Promise.all(
    users.map(async (user) => {
      const usage = await getUserUsage(user.id);
      return {
        ...user,
        usage,
      };
    }),
  );

  return stats;
}

export async function upsertUserLimit(
  userId: string,
  payload: UserLimitConfig,
) {
  return prisma.userLimit.upsert({
    where: { userId },
    update: payload,
    create: {
      userId,
      ...payload,
    },
  });
}
