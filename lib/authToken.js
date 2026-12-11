export const CUSTOMER_TOKEN_COOKIE = "customer_token";
export const LEGACY_TOKEN_COOKIE = "token";
export const CUSTOMER_REFRESH_COOKIE = "customer_refresh_token";
export const CUSTOMER_SESSION_HINT_COOKIE = "customer_session_active";

/**
 * Decodes a JWT payload without cryptographic verification (safe for browser and Edge runtime).
 */
export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(payload, skewMs = 5000) {
  if (!payload || typeof payload !== "object") return true;
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now() + skewMs;
}

export function isNonCustomerToken(token) {
  const payload = decodeJwtPayload(token);
  const role = String(payload?.role || "").toLowerCase();
  return role === "admin" || role === "superadmin" || role === "owner";
}

/**
 * Validates token structure, expiry, customer role, and user identifier.
 * Rejects expired tokens and admin/owner cookies (important on localhost where ports share cookies).
 */
export function parseValidCustomerToken(token) {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  if (isJwtExpired(payload)) return null;

  const role = String(payload.role || "").toLowerCase();
  if (role && role !== "user" && role !== "customer") {
    return null;
  }

  const userId = payload.id || payload._id || payload.userId || null;
  if (!userId) return null;

  return { userId: String(userId), role: role || "user", payload };
}

/**
 * Resolves the first valid customer JWT from a cookie reader callback.
 */
export function pickValidCustomerCookieToken(getCookieValue) {
  if (typeof getCookieValue !== "function") return null;
  const candidates = [
    getCookieValue(CUSTOMER_TOKEN_COOKIE),
    getCookieValue(LEGACY_TOKEN_COOKIE),
  ];
  for (const candidate of candidates) {
    if (candidate && parseValidCustomerToken(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function hasCustomerRefreshHint(getCookieValue) {
  if (typeof getCookieValue !== "function") return false;
  return Boolean(
    getCookieValue(CUSTOMER_REFRESH_COOKIE) ||
      getCookieValue(CUSTOMER_SESSION_HINT_COOKIE) === "1"
  );
}

/**
 * Sanitizes a post-login returnUrl to prevent open redirects (`//evil.com`, `https://...`, `javascript:...`).
 * Allows only same-origin relative paths starting with a single `/`.
 */
export function sanitizeReturnUrl(raw, fallback = "/") {
  const safeFallback =
    typeof fallback === "string" &&
    fallback.startsWith("/") &&
    !fallback.startsWith("//") &&
    !fallback.startsWith("/\\")
      ? fallback
      : "/";
  if (typeof raw !== "string") return safeFallback;

  const candidate = raw.trim();
  if (!candidate) return safeFallback;

  try {
    const decoded = decodeURIComponent(candidate).trim();
    if (
      /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(decoded) ||
      decoded.startsWith("//") ||
      decoded.startsWith("/\\")
    ) {
      return safeFallback;
    }
  } catch {
    return safeFallback;
  }

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.startsWith("/\\") ||
    /[\x00-\x1f\x7f\\]/.test(candidate)
  ) {
    return safeFallback;
  }

  try {
    const parsed = new URL(candidate, "https://app.local");
    if (parsed.origin !== "https://app.local") {
      return safeFallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return safeFallback;
  }
}
