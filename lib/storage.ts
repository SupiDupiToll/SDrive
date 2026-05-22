import fs from "node:fs/promises";
import path from "node:path";

const STORAGE_ROOT = path.join(process.cwd(), "storage");
const FILE_DIR = path.join(STORAGE_ROOT, "files");

async function ensureStorage() {
  await fs.mkdir(FILE_DIR, { recursive: true });
}

export async function writeStoredFile(storageKey: string, data: Uint8Array) {
  await ensureStorage();
  await fs.writeFile(path.join(FILE_DIR, storageKey), data);
}

export async function readStoredFile(storageKey: string) {
  await ensureStorage();
  return fs.readFile(path.join(FILE_DIR, storageKey));
}

export async function deleteStoredFile(storageKey: string) {
  await ensureStorage();
  await fs.rm(path.join(FILE_DIR, storageKey), { force: true });
}
