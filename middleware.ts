import { NextRequest, NextResponse } from "next/server";
// Cheap first gate only. Real authorization happens server-side in each layout and API route.
export function middleware(req: NextRequest) {
  if (!req.cookies.get("byp_session")) return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/dashboard/:path*", "/admin/:path*"] };
