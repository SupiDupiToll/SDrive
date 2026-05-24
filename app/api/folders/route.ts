import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ensureFolderWithinLimit } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { rejectCrossOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(120),
  parentId: z.string().trim().nullable().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    const user = await requireUser();
    const parsed = createFolderSchema.safeParse(await request.json().catch(() => null));

    if (!parsed.success) {
      return NextResponse.json({ error: "Ungueltiger Ordnername." }, { status: 400 });
    }

    const { name } = parsed.data;
    const parentId = parsed.data.parentId ?? null;

    if (parentId) {
      const parent = await prisma.driveFolder.findFirst({
        where: { id: parentId, ownerId: user.id },
      });

      if (!parent) {
        return NextResponse.json({ error: "Ordner nicht gefunden." }, { status: 404 });
      }
    }

    await ensureFolderWithinLimit(user.id);

    const folder = await prisma.driveFolder.create({
      data: {
        ownerId: user.id,
        parentId,
        name,
      },
    });

    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
