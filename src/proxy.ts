import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// HTTP Basic Auth for the organizer area. Credentials come from the
// ADMIN_USER / ADMIN_PASSWORD environment variables — never hardcode them
// here, the repository is public.
//
// Protected: /admin pages and the /api/events organizer endpoints.
// Left public: juror/team voting links (/jury, /team and their APIs) and the
// projector's live endpoint, which is token-free and withholds results until
// the event closes.

function unauthorized(message = "Authentication required.") {
  return new NextResponse(message, {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Organizer area"' },
  });
}

export function proxy(request: NextRequest) {
  // Public projector data: /api/events/<id>/live
  if (/^\/api\/events\/[^/]+\/live$/.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const user = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASSWORD;
  if (!user || !password) {
    return unauthorized(
      "Admin credentials are not configured. Set the ADMIN_USER and ADMIN_PASSWORD environment variables."
    );
  }

  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Basic ")) {
    return unauthorized();
  }

  let decoded: string;
  try {
    decoded = atob(header.slice(6));
  } catch {
    return unauthorized();
  }

  // Split on the first colon only — passwords may contain colons.
  const separator = decoded.indexOf(":");
  const givenUser = separator === -1 ? decoded : decoded.slice(0, separator);
  const givenPassword = separator === -1 ? "" : decoded.slice(separator + 1);

  if (givenUser !== user || givenPassword !== password) {
    return unauthorized("Invalid credentials.");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/events/:path*"],
};
