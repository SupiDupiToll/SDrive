import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { stackServerApp } from "@/stack/server";

const adminEmails = new Set(
  (env.STACK_ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean),
);

export const getCurrentUser = cache(async () => {
  const stackUser = await stackServerApp.getUser();
  if (!stackUser) {
    return null;
  }

  const email = stackUser.primaryEmail?.trim().toLowerCase();
  if (!email) {
    throw new Error("Stack Auth user has no primary email.");
  }

  const displayName =
    stackUser.displayName?.trim() || stackUser.primaryEmail?.trim() || "Gast";

  return prisma.user.upsert({
    where: { stackUserId: stackUser.id },
    update: {
      email,
      displayName,
    },
    create: {
      stackUserId: stackUser.id,
      email,
      displayName,
    },
  });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export function isAdminEmail(email: string) {
  return adminEmails.has(email.trim().toLowerCase());
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdminEmail(user.email)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
