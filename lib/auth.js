import Cookies from "js-cookie";
import { getBaseUrl } from "./API/Baseurl";
import { getAuthCookieOptions } from "./authCookies";
import {
  CUSTOMER_SESSION_HINT_COOKIE,
  CUSTOMER_TOKEN_COOKIE,
  LEGACY_TOKEN_COOKIE,
  decodeJwtPayload,
  isJwtExpired,
  isNonCustomerToken,
  parseValidCustomerToken,
} from "./authToken";

const AUTH_CHANGED_EVENT = "thevilla_auth_changed";
const VERIFY_COOLDOWN_MS = 15000;
const SESSION_HINT_STORAGE_KEY = "thevilla_has_session";

let pendingVerifyPromise = null;
let pendingRefreshPromise = null;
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

export function hasCustomerSessionHint() {
  if (typeof window === "undefined") return false;
  try {
    if (Cookies.get(CUSTOMER_SESSION_HINT_COOKIE) === "1") return true;
    if (localStorage.getItem(SESSION_HINT_STORAGE_KEY) === "1") return true;
    if (localStorage.getItem("thevilla_token")) return true;
    if (Cookies.get(CUSTOMER_TOKEN_COOKIE)) return true;
    return false;
  } catch {
    return false;
  }
}

export function clearCustomerAuth({ dispatchEvent = true, notifyServer = true } = {}) {
  if (typeof window === "undefined") return;

  Cookies.remove(CUSTOMER_TOKEN_COOKIE, { path: "/" });
  Cookies.remove(CUSTOMER_TOKEN_COOKIE);
  Cookies.remove(CUSTOMER_SESSION_HINT_COOKIE, { path: "/" });
  Cookies.remove(CUSTOMER_SESSION_HINT_COOKIE);
  Cookies.remove("customer_id", { path: "/" });
  Cookies.remove("customer_id");

  // Preserve admin/owner cookie if another local app set `token` on localhost
  const legacyToken = Cookies.get(LEGACY_TOKEN_COOKIE);
  if (legacyToken && !isNonCustomerToken(legacyToken)) {
    Cookies.remove(LEGACY_TOKEN_COOKIE, { path: "/" });
    Cookies.remove(LEGACY_TOKEN_COOKIE);
  }

  localStorage.removeItem(SESSION_HINT_STORAGE_KEY);
  localStorage.removeItem("thevilla_user");
  localStorage.removeItem("thevilla_user_id");
  localStorage.removeItem("thevilla_token");
  localStorage.removeItem("customer_id");

  lastVerifiedToken = null;
  lastVerifiedAt = 0;

  if (notifyServer) {
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      keepalive: true,
    }).catch(() => {});
  }

  if (dispatchEvent) {
    window.dispatchEvent(
      new CustomEvent(AUTH_CHANGED_EVENT, { detail: { user: null, token: null } })
    );
  }
}

export function persistCustomerSession({ token, user, dispatchEvent = true }) {
  if (typeof window === "undefined" || !token) return;
  const cookieOpts = getAuthCookieOptions(token);
  const hintOpts = {
    expires: 180,
    path: "/",
    sameSite: "lax",
    secure: window.location.protocol === "https:",
  };

  Cookies.set(CUSTOMER_TOKEN_COOKIE, token, cookieOpts);
  Cookies.set(LEGACY_TOKEN_COOKIE, token, cookieOpts);
  Cookies.set(CUSTOMER_SESSION_HINT_COOKIE, "1", hintOpts);
  localStorage.setItem(SESSION_HINT_STORAGE_KEY, "1");
  localStorage.setItem("thevilla_token", token);

  const parsedJwt = parseValidCustomerToken(token);
  const uid = user?._id || parsedJwt?.userId || null;

  if (uid) {
    Cookies.set("customer_id", String(uid), hintOpts);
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
 * Does NOT clear user/session hint on expiry so silent refresh can transparently rotate tokens.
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

    return null;
  } catch {
    return null;
  }
}

/**
 * Single-flight refresh call to Next.js same-origin `/api/auth/refresh` (uses HttpOnly refresh cookie).
 */
export async function refreshCustomerSession() {
  if (typeof window === "undefined") {
    return { valid: false, token: null, user: null };
  }

  if (pendingRefreshPromise) {
    return pendingRefreshPromise;
  }

  pendingRefreshPromise = (async () => {
    try {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success && (data.token || data.accessToken)) {
        const nextToken = data.token || data.accessToken;
        const parsedJwt = parseValidCustomerToken(nextToken);
        const prevUser = safeReadStoredUser();
        const backendAccount = data.user || data.customer || prevUser || {};
        const sanitized = {
          _id: backendAccount._id || parsedJwt?.userId || null,
          fullName: backendAccount.fullName || backendAccount.name || "Member",
          name: backendAccount.name || backendAccount.fullName || "Member",
          mobile: backendAccount.mobile || backendAccount.phone || null,
          email: backendAccount.email || null,
          profilePic: backendAccount.profilePic || null,
          role: data.role || parsedJwt?.role || "user",
        };

        persistCustomerSession({
          token: nextToken,
          user: sanitized,
          dispatchEvent: true,
        });

        return {
          valid: true,
          token: nextToken,
          user: { ...sanitized, token: nextToken },
        };
      }

      if (res.status === 401 || res.status === 403 || res.status === 404) {
        clearCustomerAuth({ dispatchEvent: true, notifyServer: false });
        return {
          valid: false,
          unauthorized: true,
          token: null,
          user: null,
          message: data?.message || "Session expired",
        };
      }

      return {
        valid: false,
        networkError: true,
        token: null,
        user: null,
        message: data?.message || "Refresh temporarily unavailable",
      };
    } catch (error) {
      return {
        valid: false,
        networkError: true,
        token: null,
        user: null,
        message: error?.message || "Network error during refresh",
      };
    } finally {
      pendingRefreshPromise = null;
    }
  })();

  return pendingRefreshPromise;
}

/**
 * Ensures an active, non-expiring customer access token is returned, silently refreshing if needed.
 */
export async function getValidCustomerToken({ minValidityMs = 30000 } = {}) {
  const current = getCustomerToken();
  if (current) {
    const payload = decodeJwtPayload(current);
    if (!payload || !isJwtExpired(payload, minValidityMs)) {
      return current;
    }
  }

  if (hasCustomerSessionHint()) {
    const refreshed = await refreshCustomerSession();
    if (refreshed?.valid && refreshed.token) {
      return refreshed.token;
    }
  }

  return getCustomerToken();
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
 * Verifies the customer token against `/auth/session/verify`,
 * transparently rotating via `/api/auth/refresh` whenever the short-lived JWT expired or got 401.
 */
export async function verifyAndSyncSession({ force = false } = {}) {
  if (typeof window === "undefined") {
    return { valid: false, user: null };
  }

  let token = getCustomerToken();
  if (!token) {
    if (!hasCustomerSessionHint()) {
      return { valid: false, user: null };
    }
    const refreshed = await refreshCustomerSession();
    if (refreshed?.valid && refreshed.user) {
      return { valid: true, user: refreshed.user, token: refreshed.token };
    }
    if (refreshed?.networkError) {
      const cached = safeReadStoredUser();
      return { valid: Boolean(cached), user: cached, networkError: true };
    }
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
    return { valid: true, user: cachedUser, token };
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
        if (hasCustomerSessionHint()) {
          const refreshed = await refreshCustomerSession();
          if (refreshed?.valid && refreshed.user) {
            return { valid: true, user: refreshed.user, token: refreshed.token };
          }
          if (refreshed?.networkError) {
            return { valid: Boolean(cachedUser), user: cachedUser, networkError: true };
          }
        }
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

        return { valid: true, user: { ...sanitized, token }, token };
      }

      return { valid: Boolean(cachedUser), user: cachedUser, token };
    } catch {
      return { valid: Boolean(cachedUser), user: cachedUser, token };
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
export function getCustomerAuthHeaders(extraHeaders = {}, { json = true, tokenOverride = null } = {}) {
  const token = tokenOverride ?? getCustomerToken();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { token, Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

/**
 * Fetch wrapper with proactive token refresh and transparent single-flight 401 retry.
 */
export async function customerFetch(
  url,
  options = {},
  { requireFreshToken = false, json = true } = {}
) {
  let token = getCustomerToken();
  if (!token && hasCustomerSessionHint()) {
    const refreshed = await refreshCustomerSession();
    if (refreshed?.valid) {
      token = refreshed.token;
    }
  } else if (requireFreshToken) {
    token = await getValidCustomerToken();
  }

  const headers = getCustomerAuthHeaders(options.headers || {}, {
    json,
    tokenOverride: token,
  });

  let res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401 && hasCustomerSessionHint() && !options._retried) {
    const refreshed = await refreshCustomerSession();
    if (refreshed?.valid && refreshed.token) {
      const retryHeaders = getCustomerAuthHeaders(options.headers || {}, {
        json,
        tokenOverride: refreshed.token,
      });
      res = await fetch(url, {
        ...options,
        headers: retryHeaders,
      });
    }
  }

  return res;
}
