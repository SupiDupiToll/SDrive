import { NextResponse } from "next/server";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { listAccessibleFiles, listOwnedFolders } from "@/lib/drive";
import { getUserLimit, getUserUsage, listAdminUsers } from "@/lib/limits";
import { decryptEncryptionKey } from "@/lib/key-encryption";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        files: [],
        folders: [],
        usage: { storageBytes: 0, fileCount: 0, folderCount: 0 },
        adminUsers: [],
        isAdmin: false,
      });
    }

    const [files, folders, usage, limit] = await Promise.all([
      listAccessibleFiles(user.id),
      listOwnedFolders(user.id),
      getUserUsage(user.id),
      getUserLimit(user.id),
    ]);

    const admin = isAdminEmail(user.email);
    const adminUsers = admin ? await listAdminUsers() : [];

    return NextResponse.json({
      files: files.map((file) => ({
        ...file,
        encryptionKey: decryptEncryptionKey(file.encryptionKey),
      })),
      folders,
      usage,
      limit,
      adminUsers,
      isAdmin: admin,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
