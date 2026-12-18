import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  resolveServerBackendBaseUrl,
} from "./lib/authCookies";
import {
  CUSTOMER_REFRESH_COOKIE,
  pickValidCustomerCookieToken,
  sanitizeReturnUrl,
} from "./lib/authToken";

// Define protected routes (account/support and account handle their own auth state)
const protectedRoutes = ["/booking", "/checkout"];

async function tryServerSideRefresh(request: NextRequest, refreshToken: string) {
  try {
    const backendBaseUrl = resolveServerBackendBaseUrl(request);
    const res = await fetch(`${backendBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success && (data.token || data.accessToken)) {
      return {
        ok: true as const,
        token: data.token || data.accessToken,
        refreshToken: data.refreshToken || refreshToken,
        userId: data.user?._id || data.user?.id || null,
        expiresIn: data.expiresIn,
        refreshExpiresIn: data.refreshExpiresIn,
      };
    }
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return { ok: false as const, unauthorized: true };
    }
    return { ok: false as const, transientError: true };
  } catch {
    return { ok: false as const, transientError: true };
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Normalize case-insensitive /view-* URLs to canonical App Router casing without redirect loops
  const viewMatch = /^\/view-(villa|camping|cottage|hotel)(\/.*)$/i.exec(pathname);
  if (viewMatch) {
    const lower = viewMatch[1].toLowerCase();
    const canonical =
      lower === "camping"
        ? "Camping"
        : lower === "cottage"
        ? "Cottage"
        : lower === "hotel"
        ? "Hotel"
        : "Villa";
    const targetPath = `/view-${canonical}${viewMatch[2]}`;
    if (pathname !== targetPath) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = targetPath;
      return NextResponse.redirect(redirectUrl, 308);
    }
  }

  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

  let token = pickValidCustomerCookieToken(
    (name: string) => request.cookies.get(name)?.value
  );
  const refreshToken = request.cookies.get(CUSTOMER_REFRESH_COOKIE)?.value || null;
  let refreshedSession: Awaited<ReturnType<typeof tryServerSideRefresh>> | null = null;

  if (!token && refreshToken && (isProtectedRoute || pathname === "/Signin")) {
    refreshedSession = await tryServerSideRefresh(request, refreshToken);
    if (refreshedSession.ok) {
      token = refreshedSession.token;
    }
  }

  // If user is trying to access /Signin, redirect to home (with in-place auth modal if unauthenticated)
  if (pathname === "/Signin") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    if (!token) {
      url.searchParams.set("auth", "required");
      const returnUrl = request.nextUrl.searchParams.get("returnUrl");
      if (returnUrl) {
        url.searchParams.set("returnUrl", sanitizeReturnUrl(returnUrl, "/"));
      }
    }
    const response = NextResponse.redirect(url);
    if (refreshedSession?.ok) {
      applySessionCookies(response, request, {
        token: refreshedSession.token,
        refreshToken: refreshedSession.refreshToken,
        userId: refreshedSession.userId,
        accessMaxAgeSeconds: refreshedSession.expiresIn,
        refreshMaxAgeSeconds: refreshedSession.refreshExpiresIn,
      });
    } else if (refreshedSession && !refreshedSession.ok && refreshedSession.unauthorized) {
      clearSessionCookies(response, request);
    }
    return response;
  }

  // Protected route handling: allow transient errors through when refresh cookie exists so client sync can retry cleanly
  if (isProtectedRoute && !token) {
    if (refreshToken && refreshedSession && !refreshedSession.ok && refreshedSession.transientError) {
      return NextResponse.next();
    }

    const referer = request.headers.get("referer");
    let redirectResponse: NextResponse | null = null;
    if (referer) {
      try {
        const refererUrl = new URL(referer);
        if (
          refererUrl.origin === request.nextUrl.origin &&
          !protectedRoutes.some((route) => refererUrl.pathname.startsWith(route))
        ) {
          refererUrl.searchParams.set("auth", "required");
          refererUrl.searchParams.set("returnUrl", pathname);
          redirectResponse = NextResponse.redirect(refererUrl);
        }
      } catch {
        // ignore url parsing error
      }
    }

    if (!redirectResponse) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.searchParams.set("auth", "required");
      url.searchParams.set("returnUrl", pathname);
      redirectResponse = NextResponse.redirect(url);
    }

    if (refreshedSession && !refreshedSession.ok && refreshedSession.unauthorized) {
      clearSessionCookies(redirectResponse, request);
    }
    return redirectResponse;
  }

  const response = NextResponse.next();
  if (refreshedSession?.ok) {
    applySessionCookies(response, request, {
      token: refreshedSession.token,
      refreshToken: refreshedSession.refreshToken,
      userId: refreshedSession.userId,
      accessMaxAgeSeconds: refreshedSession.expiresIn,
      refreshMaxAgeSeconds: refreshedSession.refreshExpiresIn,
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
