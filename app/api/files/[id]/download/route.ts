import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFileAccess, resolveShareLink } from "@/lib/drive";
import { readStoredFile } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const token = new URL(request.url).searchParams.get("token");
    const user = await getCurrentUser();

    const access = user ? await getFileAccess(id, user.id) : null;
    const share = !access && token ? await resolveShareLink(token) : null;
    const file = access?.file ?? share?.file ?? null;

    if (!file) {
      return NextResponse.json({ error: "Nicht autorisiert." }, { status: 401 });
    }

    const payload = await readStoredFile(file.storageKey);

    return new NextResponse(new Uint8Array(payload), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": payload.byteLength.toString(),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(
          `${file.name}.enc`,
        )}`,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
