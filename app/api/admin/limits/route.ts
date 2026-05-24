import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { listAdminUsers, upsertUserLimit } from "@/lib/limits";
import { rejectCrossOrigin } from "@/lib/request-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limitSchema = z.object({
  userId: z.string().min(1),
  maxStorageBytes: z.number().int().positive().nullable().optional(),
  maxFiles: z.number().int().positive().nullable().optional(),
  maxFolders: z.number().int().positive().nullable().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const users = await listAdminUsers();
    return NextResponse.json({ users });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    const status = message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    await requireAdmin();
    const parsed = limitSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungueltige Limitdaten." }, { status: 400 });
    }

    const limit = await upsertUserLimit(parsed.data.userId, {
      maxStorageBytes: parsed.data.maxStorageBytes ?? null,
      maxFiles: parsed.data.maxFiles ?? null,
      maxFolders: parsed.data.maxFolders ?? null,
    });

    return NextResponse.json({ limit });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    const status = message === "FORBIDDEN" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
