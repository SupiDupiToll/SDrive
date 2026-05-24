import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFileAccess, resolveShareLink } from "@/lib/drive";
import { createDecryptedFileResponse } from "@/lib/file-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const token = new URL(request.url).searchParams.get("token");
    const disposition = new URL(request.url).searchParams.get("disposition") === "inline"
      ? "inline"
      : "attachment";
    const user = await getCurrentUser();

    const access = user ? await getFileAccess(id, user.id) : null;
    const share = !access && token ? await resolveShareLink(token) : null;
    const file = access?.file ?? share?.file ?? null;

    if (!file) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    return createDecryptedFileResponse(file, disposition);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
