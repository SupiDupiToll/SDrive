import { NextResponse } from "next/server";
import { env } from "@/lib/env";

const appOrigin = new URL(env.APP_URL).origin;

function getRequestOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    return origin;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }

  return null;
}

export function rejectCrossOrigin(request: Request) {
  const origin = getRequestOrigin(request);
  if (!origin || origin !== appOrigin) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  return null;
}
