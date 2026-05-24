import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createShareLink } from "@/lib/drive";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { rejectCrossOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const shareSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("user"),
    email: z.string().trim().email(),
    role: z.enum(["VIEWER", "EDITOR"]),
  }),
  z.object({
    mode: z.literal("link"),
    role: z.enum(["VIEWER", "EDITOR"]),
  }),
]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    const user = await requireUser();
    const { id: fileId } = await context.params;
    const file = await prisma.driveFile.findUnique({ where: { id: fileId } });

    if (!file) {
      return NextResponse.json({ error: "Datei nicht gefunden." }, { status: 404 });
    }

    if (file.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Nur der Besitzer darf Freigaben aendern." },
        { status: 403 },
      );
    }

    const parsed = shareSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ungueltige Freigabe-Daten." },
        { status: 400 },
      );
    }

    const payload = parsed.data;

    if (payload.mode === "user") {
      const email = payload.email.toLowerCase();
      const target = await prisma.user.findUnique({
        where: { email },
      });

      if (!target) {
        return NextResponse.json(
          { error: "Nutzer ist noch nicht registriert." },
          { status: 404 },
        );
      }

      const permission = await prisma.filePermission.upsert({
        where: {
          fileId_userId: {
            fileId,
            userId: target.id,
          },
        },
        update: {
          role: payload.role,
        },
        create: {
          fileId,
          userId: target.id,
          role: payload.role,
        },
      });

      return NextResponse.json({ permission }, { status: 201 });
    }

    const shareLink = await createShareLink({
      fileId,
      createdById: user.id,
      role: payload.role,
    });

    return NextResponse.json({
      shareLink,
      shareUrl: `${env.APP_URL}/share/${shareLink.token}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
