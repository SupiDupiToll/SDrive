import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set(
    "x-demo-route",
    request.nextUrl.pathname.startsWith("/demos") ? "1" : "0",
  );
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
