import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildStreamshareDownloadLink, deleteFileOnStreamshare } from "@/lib/streamshare";
import { env } from "@/lib/env";
import { rejectCrossOrigin } from "@/lib/request-security";
import { cleanupExpiredTransferPackages } from "@/lib/cleanup";
import {
  MAX_TRANSFER_EXPIRY_DAYS,
  createTransferPackage,
  resolveTransferExpiresAt,
} from "@/lib/transfer";
import { verifyTurnstileToken } from "@/lib/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fileSchema = z.object({
  name: z.string().trim().min(1),
  size: z.number().int().nonnegative(),
  mimeType: z.string().trim().min(1).nullable().optional(),
  storageKey: z.string().trim().min(1),
  deletionToken: z.string().trim().min(1),
  downloadLink: z.string().trim().min(1).optional(),
  encryptionKey: z.string().trim().min(1),
  iv: z.string().trim().min(1),
});

const transferSchema = z.object({
  senderName: z.string().trim().max(120).nullable().optional(),
  senderEmail: z.string().trim().email().nullable().optional(),
  message: z.string().trim().max(2000).nullable().optional(),
  password: z.string().trim().min(8).max(128).nullable().optional(),
  expiresInDays: z.number().int().min(1).max(MAX_TRANSFER_EXPIRY_DAYS),
  acceptedTerms: z.literal(true),
  turnstileToken: z.string().trim().min(1),
  files: z.array(fileSchema).min(1).max(20),
});

function getRequestIp(request: NextRequest) {
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0]?.trim() || null;
  }

  return null;
}

async function cleanupUploadedFiles(
  files: Array<{ storageKey: string; deletionToken: string }>,
) {
  await Promise.allSettled(
    files.map((file) =>
      deleteFileOnStreamshare({
        fileIdentifier: file.storageKey,
        deletionToken: file.deletionToken,
      }),
    ),
  );
}

export async function POST(request: NextRequest) {
  let cleanupTargets: Array<{ storageKey: string; deletionToken: string }> = [];

  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    const parsed = transferSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ungueltige Transfer-Daten." },
        { status: 400 },
      );
    }

    cleanupTargets = parsed.data.files.map((file) => ({
      storageKey: file.storageKey,
      deletionToken: file.deletionToken,
    }));

    await verifyTurnstileToken(parsed.data.turnstileToken, getRequestIp(request));
    await cleanupExpiredTransferPackages();

    const expiresAt = resolveTransferExpiresAt(parsed.data.expiresInDays);
    const files = parsed.data.files.map((file) => ({
      ...file,
      downloadLink: file.downloadLink || buildStreamshareDownloadLink(file.storageKey),
    }));

    const transfer = await createTransferPackage({
      expiresAt,
      password: parsed.data.password || null,
      senderName: parsed.data.senderName || null,
      senderEmail: parsed.data.senderEmail || null,
      message: parsed.data.message || null,
      files,
    });

    return NextResponse.json({
      transferUrl: `${env.APP_URL}/transfer/${transfer.token}`,
      expiresAt: transfer.expiresAt.toISOString(),
      passwordEnabled: Boolean(transfer.passwordHash && transfer.passwordSalt),
    });
  } catch (error) {
    await cleanupUploadedFiles(cleanupTargets);
    const message = error instanceof Error ? error.message : "Unbekannter Serverfehler";
    const status = message.startsWith("Turnstile-")
      ? 403
      : message.startsWith("Transfer konnte nicht")
        ? 500
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
