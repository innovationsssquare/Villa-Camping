import { NextResponse } from "next/server";
import { clearSessionCookies, resolveServerBackendBaseUrl } from "@/lib/authCookies";
import { CUSTOMER_REFRESH_COOKIE, CUSTOMER_TOKEN_COOKIE } from "@/lib/authToken";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const refreshToken =
    req.cookies.get(CUSTOMER_REFRESH_COOKIE)?.value ||
    req.cookies.get("refresh_token")?.value ||
    null;
  const accessToken = req.cookies.get(CUSTOMER_TOKEN_COOKIE)?.value || null;
  const body = await req.json().catch(() => ({}));

  if (refreshToken || accessToken) {
    const backendBaseUrl = resolveServerBackendBaseUrl(req);
    await fetch(`${backendBaseUrl}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        ...(refreshToken ? { refreshToken } : {}),
        ...(body?.allDevices ? { allDevices: true } : {}),
      }),
      signal: AbortSignal.timeout(4000),
    }).catch(() => null);
  }

  const response = NextResponse.json({ success: true });
  clearSessionCookies(response, req);
  return response;
}
