import { NextRequest, NextResponse } from "next/server";

interface EdgeSessionPayload {
  userId: string;
  email: string;
  fullName: string;
  roles: string[];
  exp?: number;
}

function parseJwt(token: string): EdgeSessionPayload | null {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const parsed = JSON.parse(jsonPayload) as EdgeSessionPayload;
    if (parsed.exp && parsed.exp * 1000 < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin");
  const isInstructorRoute = pathname.startsWith("/instructor");
  const isLearnerAppRoute = pathname.startsWith("/app");

  if (isAdminRoute || isInstructorRoute || isLearnerAppRoute) {
    const sessionCookie = req.cookies.get("ngta_session")?.value;

    if (!sessionCookie) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const payload = parseJwt(sessionCookie);
    if (!payload) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      loginUrl.searchParams.set("error", "session_expired");
      return NextResponse.redirect(loginUrl);
    }

    const userRoles = payload.roles || [];

    // 1. Enforce Admin Authorization
    if (isAdminRoute) {
      const isAuthorized = userRoles.includes("SUPER_ADMIN") || userRoles.includes("ADMIN");
      if (!isAuthorized) {
        const dashboardUrl = new URL("/app/dashboard", req.url);
        dashboardUrl.searchParams.set("error", "unauthorized_role");
        return NextResponse.redirect(dashboardUrl);
      }
    }

    // 2. Enforce Instructor Authorization
    if (isInstructorRoute) {
      const isAuthorized =
        userRoles.includes("INSTRUCTOR") ||
        userRoles.includes("ADMIN") ||
        userRoles.includes("SUPER_ADMIN");
      if (!isAuthorized) {
        const dashboardUrl = new URL("/app/dashboard", req.url);
        dashboardUrl.searchParams.set("error", "unauthorized_role");
        return NextResponse.redirect(dashboardUrl);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/instructor/:path*",
    "/app/:path*",
  ],
};
