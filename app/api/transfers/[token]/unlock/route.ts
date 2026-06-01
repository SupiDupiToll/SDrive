import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rejectCrossOrigin } from "@/lib/request-security";
import {
  TRANSFER_ACCESS_COOKIE,
  isTransferPasswordEnabled,
  resolveTransferPackage,
  createTransferAccessCookieValue,
  verifyTransferPassword,
} from "@/lib/transfer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unlockSchema = z.object({
  password: z.string().min(1),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const crossOrigin = rejectCrossOrigin(request);
    if (crossOrigin) {
      return crossOrigin;
    }

    const { token } = await context.params;
    const transfer = await resolveTransferPackage(token);

    if (!transfer) {
      return NextResponse.json({ error: "Transfer nicht gefunden." }, { status: 404 });
    }

    if (!isTransferPasswordEnabled(transfer)) {
      return NextResponse.json({ error: "Transfer ist nicht geschützt." }, { status: 400 });
    }

    const parsed = unlockSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungueltiges Passwort." }, { status: 400 });
    }

    const valid = await verifyTransferPassword(
      parsed.data.password,
      transfer.passwordSalt!,
      transfer.passwordHash!,
    );

    if (!valid) {
      return NextResponse.json({ error: "Passwort ist falsch." }, { status: 401 });
    }

    const response = NextResponse.json({ unlocked: true }, { status: 200 });
    response.cookies.set(TRANSFER_ACCESS_COOKIE, createTransferAccessCookieValue(token, transfer.expiresAt), {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: `/transfer/${token}`,
      expires: transfer.expiresAt,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unbekannter Serverfehler";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
