import Cookies from "js-cookie";
import { getBaseUrl } from "./API/Baseurl";
import { getAuthCookieOptions } from "./authCookies";
import {
  CUSTOMER_TOKEN_COOKIE,
  LEGACY_TOKEN_COOKIE,
  isNonCustomerToken,
  parseValidCustomerToken,
} from "./authToken";

const AUTH_CHANGED_EVENT = "thevilla_auth_changed";
const VERIFY_COOLDOWN_MS = 15000;

let pendingVerifyPromise = null;
let lastVerifiedToken = null;
let lastVerifiedAt = 0;

function safeReadStoredUser() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("thevilla_user");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function clearCustomerAuth({ dispatchEvent = true } = {}) {
  if (typeof window === "undefined") return;

  Cookies.remove(CUSTOMER_TOKEN_COOKIE, { path: "/" });
  Cookies.remove(CUSTOMER_TOKEN_COOKIE);
  Cookies.remove("customer_id", { path: "/" });
  Cookies.remove("customer_id");

  // Preserve admin/owner cookie if another local app set `token` on localhost
  const legacyToken = Cookies.get(LEGACY_TOKEN_COOKIE);
  if (legacyToken && !isNonCustomerToken(legacyToken)) {
    Cookies.remove(LEGACY_TOKEN_COOKIE, { path: "/" });
    Cookies.remove(LEGACY_TOKEN_COOKIE);
  }

  localStorage.removeItem("thevilla_user");
  localStorage.removeItem("thevilla_user_id");
  localStorage.removeItem("thevilla_token");
  localStorage.removeItem("customer_id");

  lastVerifiedToken = null;
  lastVerifiedAt = 0;

  if (dispatchEvent) {
    window.dispatchEvent(
      new CustomEvent(AUTH_CHANGED_EVENT, { detail: { user: null, token: null } })
    );
  }
}

export function persistCustomerSession({ token, user, dispatchEvent = true }) {
  if (typeof window === "undefined" || !token) return;
  const cookieOpts = getAuthCookieOptions(token);

  Cookies.set(CUSTOMER_TOKEN_COOKIE, token, cookieOpts);
  Cookies.set(LEGACY_TOKEN_COOKIE, token, cookieOpts);
  localStorage.setItem("thevilla_token", token);

  const parsedJwt = parseValidCustomerToken(token);
  const uid = user?._id || parsedJwt?.userId || null;

  if (uid) {
    Cookies.set("customer_id", String(uid), cookieOpts);
    localStorage.setItem("thevilla_user_id", String(uid));
  }
  if (user && typeof user === "object") {
    localStorage.setItem("thevilla_user", JSON.stringify({ ...user, _id: uid || user._id }));
  }

  lastVerifiedToken = token;
  lastVerifiedAt = Date.now();

  if (dispatchEvent) {
    window.dispatchEvent(
      new CustomEvent(AUTH_CHANGED_EVENT, {
        detail: { user: user || null, token },
      })
    );
    window.dispatchEvent(new Event("storage"));
  }
}

/**
 * Returns the active valid customer JWT from cookies/localStorage, or null if absent/expired/non-customer.
 */
export function getCustomerToken() {
  if (typeof window === "undefined") return null;

  try {
    const storedUser = safeReadStoredUser();
    const candidates = [
      Cookies.get(CUSTOMER_TOKEN_COOKIE),
      localStorage.getItem("thevilla_token"),
      storedUser?.token,
      Cookies.get(LEGACY_TOKEN_COOKIE),
    ];

    for (const candidate of candidates) {
      if (candidate && parseValidCustomerToken(candidate)) {
        return candidate;
      }
    }

    // Remove expired/broken customer tokens if present without touching unrelated admin cookies
    if (
      Cookies.get(CUSTOMER_TOKEN_COOKIE) ||
      localStorage.getItem("thevilla_token") ||
      (storedUser && storedUser.token)
    ) {
      clearCustomerAuth({ dispatchEvent: false });
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get current authenticated customer details from cookies/localStorage or decoded JWT claims.
 * @returns {{ _id: string, token: string, fullName?: string, email?: string, mobile?: string } | null}
 */
export function getStoredUser() {
  if (typeof window === "undefined") return null;

  try {
    const token = getCustomerToken();
    if (!token) return null;

    const parsedJwt = parseValidCustomerToken(token);
    if (!parsedJwt) return null;

    const storedUser = safeReadStoredUser();
    const matchesJwtUser =
      storedUser && (!storedUser._id || String(storedUser._id) === parsedJwt.userId);

    return {
      ...(matchesJwtUser ? storedUser : {}),
      _id: (matchesJwtUser && storedUser._id) || parsedJwt.userId,
      role: parsedJwt.role,
      token,
    };
  } catch {
    return null;
  }
}

/**
 * Verifies the customer token against the backend `/auth/session/verify` endpoint,
 * hydrating missing user profile fields or clearing rejected/expired sessions.
 */
export async function verifyAndSyncSession({ force = false } = {}) {
  if (typeof window === "undefined") {
    return { valid: false, user: null };
  }

  const token = getCustomerToken();
  if (!token) {
    return { valid: false, user: null };
  }

  const cachedUser = getStoredUser();
  const hasProfileDetails = Boolean(
    cachedUser && (cachedUser.fullName || cachedUser.email || cachedUser.mobile)
  );

  if (
    !force &&
    hasProfileDetails &&
    lastVerifiedToken === token &&
    Date.now() - lastVerifiedAt < VERIFY_COOLDOWN_MS
  ) {
    return { valid: true, user: cachedUser };
  }

  if (pendingVerifyPromise) {
    return pendingVerifyPromise;
  }

  pendingVerifyPromise = (async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/auth/session/verify`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401 || res.status === 404 || (res.ok && data?.success === false)) {
        clearCustomerAuth({ dispatchEvent: true });
        return { valid: false, user: null, message: data?.message || "Session expired" };
      }

      if (res.ok && data?.success) {
        const backendAccount = data.user || data.customer || null;
        if (!backendAccount || isNonCustomerToken(token)) {
          clearCustomerAuth({ dispatchEvent: true });
          return { valid: false, user: null };
        }

        const sanitized = {
          _id: backendAccount._id,
          fullName: backendAccount.fullName || backendAccount.name || "Member",
          name: backendAccount.name || backendAccount.fullName || "Member",
          mobile: backendAccount.mobile || backendAccount.phone || null,
          email: backendAccount.email || null,
          profilePic: backendAccount.profilePic || null,
          role: data.role || "user",
        };

        const prevUser = safeReadStoredUser();
        const needsSyncEvent =
          !prevUser ||
          String(prevUser._id || "") !== String(sanitized._id || "") ||
          prevUser.fullName !== sanitized.fullName;

        persistCustomerSession({
          token,
          user: sanitized,
          dispatchEvent: needsSyncEvent,
        });

        return { valid: true, user: { ...sanitized, token } };
      }

      return { valid: Boolean(cachedUser), user: cachedUser };
    } catch {
      return { valid: Boolean(cachedUser), user: cachedUser };
    } finally {
      pendingVerifyPromise = null;
    }
  })();

  return pendingVerifyPromise;
}

/**
 * Check if the customer is currently logged in with a valid, unexpired token.
 * @returns {boolean}
 */
export function isUserLoggedIn() {
  return Boolean(getStoredUser());
}

/**
 * Builds request headers including the active customer JWT when logged in.
 */
export function getCustomerAuthHeaders(extraHeaders = {}, { json = true } = {}) {
  const token = getCustomerToken();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { token, Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}
