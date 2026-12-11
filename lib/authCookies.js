import {
  CUSTOMER_REFRESH_COOKIE,
  CUSTOMER_SESSION_HINT_COOKIE,
  CUSTOMER_TOKEN_COOKIE,
  LEGACY_TOKEN_COOKIE,
  decodeJwtPayload,
  isNonCustomerToken,
} from "./authToken";

export const DEFAULT_ACCESS_MAX_AGE_SECONDS = 24 * 60 * 60;
export const REFRESH_COOKIE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

export function getAuthCookieOptions(token = null) {
  const isSecure =
    typeof window !== "undefined" && window.location.protocol === "https:";

  let expires = 1; // Align cookie TTL with 24h backend JWT unless token specifies exp
  const payload = token ? decodeJwtPayload(token) : null;
  if (payload && typeof payload.exp === "number") {
    expires = new Date(payload.exp * 1000);
  }

  return {
    expires,
    path: "/",
    sameSite: "lax",
    secure: isSecure,
  };
}

export function isRequestHttps(req) {
  const protoHeader = req?.headers?.get?.("x-forwarded-proto") || "";
  if (protoHeader) {
    return protoHeader.split(",")[0].trim().toLowerCase() === "https";
  }
  try {
    const protocol = req?.nextUrl?.protocol || new URL(req?.url || "http://localhost").protocol;
    return protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function resolveServerBackendBaseUrl(req) {
  const host =
    req?.nextUrl?.hostname ||
    req?.headers?.get?.("host")?.split(":")?.[0] ||
    "";
  const isLocalHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.startsWith("192.168.") ||
    host.endsWith(".local");

  if (process.env.NODE_ENV !== "production" || isLocalHost) {
    return process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8086/api/v1";
  }
  return (
    process.env.NEXT_PUBLIC_PRODUCTION_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "https://api.thevillacamp.in/api/v1"
  );
}

export function resolveAccessTokenMaxAgeSeconds(token, fallbackSeconds = DEFAULT_ACCESS_MAX_AGE_SECONDS) {
  const payload = decodeJwtPayload(token);
  if (payload && typeof payload.exp === "number") {
    const diff = Math.floor(payload.exp - Date.now() / 1000);
    if (diff > 0) return diff;
  }
  const parsed = Number.parseInt(fallbackSeconds, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_ACCESS_MAX_AGE_SECONDS;
}

export function applySessionCookies(
  response,
  req,
  { token, refreshToken = null, userId = null, accessMaxAgeSeconds = null, refreshMaxAgeSeconds = null }
) {
  if (!response?.cookies) return;
  const secure = isRequestHttps(req);
  const accessMaxAge = resolveAccessTokenMaxAgeSeconds(token, accessMaxAgeSeconds);
  const refreshMaxAge =
    Number.isFinite(Number(refreshMaxAgeSeconds)) && Number(refreshMaxAgeSeconds) > 0
      ? Number(refreshMaxAgeSeconds)
      : REFRESH_COOKIE_MAX_AGE_SECONDS;

  const baseCookie = {
    path: "/",
    sameSite: "lax",
    secure,
  };

  if (token) {
    response.cookies.set(CUSTOMER_TOKEN_COOKIE, token, {
      ...baseCookie,
      httpOnly: false,
      maxAge: accessMaxAge,
    });
    response.cookies.set(LEGACY_TOKEN_COOKIE, token, {
      ...baseCookie,
      httpOnly: false,
      maxAge: accessMaxAge,
    });
  }

  if (userId) {
    response.cookies.set("customer_id", String(userId), {
      ...baseCookie,
      httpOnly: false,
      maxAge: refreshToken ? refreshMaxAge : accessMaxAge,
    });
  }

  if (refreshToken && typeof refreshToken === "string") {
    response.cookies.set(CUSTOMER_REFRESH_COOKIE, refreshToken, {
      ...baseCookie,
      httpOnly: true,
      maxAge: refreshMaxAge,
    });
    response.cookies.set(CUSTOMER_SESSION_HINT_COOKIE, "1", {
      ...baseCookie,
      httpOnly: false,
      maxAge: refreshMaxAge,
    });
  }
}

export function clearSessionCookies(response, req) {
  if (!response?.cookies) return;
  const secure = isRequestHttps(req);
  const expiredOpts = {
    path: "/",
    sameSite: "lax",
    secure,
    maxAge: 0,
  };

  response.cookies.set(CUSTOMER_TOKEN_COOKIE, "", { ...expiredOpts, httpOnly: false });
  response.cookies.set(CUSTOMER_REFRESH_COOKIE, "", { ...expiredOpts, httpOnly: true });
  response.cookies.set(CUSTOMER_SESSION_HINT_COOKIE, "", { ...expiredOpts, httpOnly: false });
  response.cookies.set("customer_id", "", { ...expiredOpts, httpOnly: false });

  const existingLegacy = req?.cookies?.get?.(LEGACY_TOKEN_COOKIE)?.value;
  if (!existingLegacy || !isNonCustomerToken(existingLegacy)) {
    response.cookies.set(LEGACY_TOKEN_COOKIE, "", { ...expiredOpts, httpOnly: false });
  }
}
