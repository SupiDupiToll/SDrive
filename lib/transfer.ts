import {
  createHmac,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { encryptEncryptionKey } from "@/lib/key-encryption";
import { cleanupExpiredTransferPackages } from "@/lib/cleanup";

const scrypt = promisify(scryptCallback);

export const MAX_TRANSFER_EXPIRY_DAYS = 7;
export const TRANSFER_ACCESS_COOKIE = "drive-transfer-access";

export type TransferFilePayload = {
  id: string;
  name: string;
  storageKey: string;
  deletionToken: string | null;
  downloadLink: string | null;
  size: number;
  mimeType: string | null;
  encryptionKey: string;
  iv: string;
};

export type TransferPackageWithFiles = {
  id: string;
  token: string;
  expiresAt: Date;
  passwordHash: string | null;
  passwordSalt: string | null;
  senderName: string | null;
  senderEmail: string | null;
  message: string | null;
  createdAt: Date;
  files: TransferFilePayload[];
};

function clampExpiryDays(value: number) {
  if (!Number.isFinite(value)) {
    return MAX_TRANSFER_EXPIRY_DAYS;
  }

  const integer = Math.floor(value);
  return Math.min(MAX_TRANSFER_EXPIRY_DAYS, Math.max(1, integer));
}

export function resolveTransferExpiresAt(days: number) {
  const expiryDays = clampExpiryDays(days);
  return new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);
}

export function isTransferPasswordEnabled(
  transfer: Pick<TransferPackageWithFiles, "passwordHash" | "passwordSalt">,
) {
  return Boolean(transfer.passwordHash && transfer.passwordSalt);
}

export async function hashTransferPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const derived = (await scrypt(password, salt, 32)) as Buffer;

  return {
    passwordSalt: salt,
    passwordHash: derived.toString("base64url"),
  };
}

export async function verifyTransferPassword(
  password: string,
  passwordSalt: string,
  expectedHash: string,
) {
  const derived = (await scrypt(password, passwordSalt, 32)) as Buffer;
  const expected = Buffer.from(expectedHash, "base64url");
  const derivedBytes = Uint8Array.from(derived);
  const expectedBytes = Uint8Array.from(expected);

  if (derivedBytes.length !== expectedBytes.length) {
    return false;
  }

  return timingSafeEqual(derivedBytes, expectedBytes);
}

function signTransferAccessPayload(payload: string) {
  return createHmac("sha256", env.STACK_SECRET_SERVER_KEY)
    .update(payload)
    .digest("base64url");
}

export function createTransferAccessCookieValue(token: string, expiresAt: Date) {
  const payload = JSON.stringify({
    token,
    exp: expiresAt.getTime(),
    nonce: randomUUID(),
  });
  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const signature = signTransferAccessPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifyTransferAccessCookieValue(
  value: string | undefined,
  expectedToken: string,
) {
  if (!value) {
    return false;
  }

  const [encodedPayload, signature] = value.split(".");
  if (!encodedPayload || !signature) {
    return false;
  }

  const expectedSignature = signTransferAccessPayload(encodedPayload);
  const provided = Uint8Array.from(Buffer.from(signature, "base64url"));
  const expected = Uint8Array.from(Buffer.from(expectedSignature, "base64url"));

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as {
      token?: string;
      exp?: number;
    };

    return (
      payload.token === expectedToken &&
      typeof payload.exp === "number" &&
      payload.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export async function resolveTransferPackage(token: string) {
  await cleanupExpiredTransferPackages();

  return prisma.transferPackage.findFirst({
    where: {
      token,
      expiresAt: { gt: new Date() },
    },
    include: {
      files: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function createTransferPackage(params: {
  token?: string;
  expiresAt: Date;
  password?: string | null;
  senderName?: string | null;
  senderEmail?: string | null;
  message?: string | null;
  files: Array<{
    name: string;
    storageKey: string;
    deletionToken?: string | null;
    downloadLink?: string | null;
    size: number;
    mimeType?: string | null;
    encryptionKey: string;
    iv: string;
  }>;
}) {
  const password = params.password?.trim() || null;
  const passwordRecord = password ? await hashTransferPassword(password) : null;

  return prisma.transferPackage.create({
    data: {
      token: params.token ?? randomUUID(),
      expiresAt: params.expiresAt,
      passwordSalt: passwordRecord?.passwordSalt ?? null,
      passwordHash: passwordRecord?.passwordHash ?? null,
      senderName: params.senderName?.trim() || null,
      senderEmail: params.senderEmail?.trim() || null,
      message: params.message?.trim() || null,
      files: {
        create: params.files.map((file) => ({
          name: file.name,
          storageKey: file.storageKey,
          deletionToken: file.deletionToken ?? null,
          downloadLink: file.downloadLink ?? null,
          size: file.size,
          mimeType: file.mimeType ?? null,
          encryptionKey: encryptEncryptionKey(file.encryptionKey),
          iv: file.iv,
        })),
      },
    },
    include: {
      files: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}
