import { NextResponse } from "next/server";
import {
  applySessionCookies,
  clearSessionCookies,
  resolveServerBackendBaseUrl,
} from "@/lib/authCookies";
import { CUSTOMER_REFRESH_COOKIE } from "@/lib/authToken";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const cookieToken =
      req.cookies.get(CUSTOMER_REFRESH_COOKIE)?.value ||
      req.cookies.get("refresh_token")?.value ||
      null;

    const body = await req.json().catch(() => ({}));
    const refreshToken =
      cookieToken ||
      (typeof body?.refreshToken === "string" ? body.refreshToken.trim() : null);

    if (!refreshToken) {
      return NextResponse.json(
        { success: false, unauthorized: true, message: "No active refresh session" },
        { status: 401 }
      );
    }

    const backendBaseUrl = resolveServerBackendBaseUrl(req);
    const backendRes = await fetch(`${backendBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);

    if (!backendRes) {
      return NextResponse.json(
        { success: false, networkError: true, message: "Refresh service temporarily unavailable" },
        { status: 503 }
      );
    }

    const data = await backendRes.json().catch(() => ({}));

    if (backendRes.status === 401 || backendRes.status === 403 || backendRes.status === 404) {
      const unauthRes = NextResponse.json(
        {
          success: false,
          unauthorized: true,
          message: data?.message || "Refresh session expired",
        },
        { status: 401 }
      );
      clearSessionCookies(unauthRes, req);
      return unauthRes;
    }

    if (!backendRes.ok || !data?.success || !(data.token || data.accessToken)) {
      return NextResponse.json(
        {
          success: false,
          networkError: backendRes.status >= 500,
          message: data?.message || "Unable to refresh session",
        },
        { status: backendRes.status >= 500 ? 503 : backendRes.status }
      );
    }

    const nextAccessToken = data.token || data.accessToken;
    const nextRefreshToken = data.refreshToken || refreshToken;
    const account = data.user || data.customer || null;

    const response = NextResponse.json({
      success: true,
      token: nextAccessToken,
      accessToken: nextAccessToken,
      expiresIn: data.expiresIn || null,
      refreshExpiresIn: data.refreshExpiresIn || null,
      user: account,
      role: data.role || "user",
    });

    applySessionCookies(response, req, {
      token: nextAccessToken,
      refreshToken: nextRefreshToken,
      userId: account?._id || account?.id || null,
      accessMaxAgeSeconds: data.expiresIn,
      refreshMaxAgeSeconds: data.refreshExpiresIn,
    });

    return response;
  } catch (err) {
    console.error("Auth refresh route error:", err?.message || err);
    return NextResponse.json(
      { success: false, networkError: true, message: "Internal Server Error" },
      { status: 503 }
    );
  }
}
