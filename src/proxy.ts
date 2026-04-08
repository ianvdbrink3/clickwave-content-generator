import { NextRequest, NextResponse } from "next/server";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Login pagina en auth API altijd toestaan
  if (pathname === "/login" || pathname === "/api/auth") {
    return NextResponse.next();
  }

  const token = req.cookies.get("auth_token")?.value;
  const appPassword = process.env.APP_PASSWORD;

  if (!appPassword) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Gebruik btoa() — werkt in Edge Runtime (geen Buffer beschikbaar)
  const expectedToken = btoa(`authenticated:${appPassword}`);

  if (!token || token !== expectedToken) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
