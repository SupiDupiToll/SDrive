// Verschluesselt vorhandene, im Klartext gespeicherte Dateischluessel mit ENCRYPTION_KEY.
// Aufruf: ENCRYPTION_KEY=... DATABASE_URL=... node scripts/encrypt-keys.mjs
import { createCipheriv, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const PREFIX = "enc:v1:";
const masterKeyValue = process.env.ENCRYPTION_KEY;

if (!masterKeyValue) {
  throw new Error("ENCRYPTION_KEY fehlt.");
}

const masterKey = Buffer.from(masterKeyValue, "base64");
if (masterKey.length !== 32) {
  throw new Error("ENCRYPTION_KEY muss 32 Bytes lang sein (Base64-kodiert).");
}

function encryptKey(plainKey) {
  if (plainKey.startsWith(PREFIX)) {
    return plainKey;
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainKey, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

const prisma = new PrismaClient();

try {
  const driveFiles = await prisma.driveFile.findMany({
    select: { id: true, encryptionKey: true },
  });
  const transferFiles = await prisma.transferFile.findMany({
    select: { id: true, encryptionKey: true },
  });

  let driveCount = 0;
  for (const file of driveFiles) {
    if (file.encryptionKey.startsWith(PREFIX)) {
      continue;
    }

    await prisma.driveFile.update({
      where: { id: file.id },
      data: { encryptionKey: encryptKey(file.encryptionKey) },
    });
    driveCount += 1;
  }

  let transferCount = 0;
  for (const file of transferFiles) {
    if (file.encryptionKey.startsWith(PREFIX)) {
      continue;
    }

    await prisma.transferFile.update({
      where: { id: file.id },
      data: { encryptionKey: encryptKey(file.encryptionKey) },
    });
    transferCount += 1;
  }

  console.log(
    `Verschluesselt: ${driveCount} Drive-Dateien, ${transferCount} Transfer-Dateien.`,
  );
} finally {
  await prisma.$disconnect();
}
