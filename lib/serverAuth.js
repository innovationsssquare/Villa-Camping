import jwt from "jsonwebtoken";

/**
 * Resolves the active signing secret configured for customer JWT verification.
 * @returns {string | null}
 */
export function getJwtSecret() {
  return (
    process.env.JWT_SECRET ||
    process.env.JWT_SECRECT ||
    process.env.NEXTAUTH_SECRET ||
    null
  );
}

/**
 * Extracts a customer token from request cookies or Authorization/token headers.
 */
export function extractCustomerRequestToken(req, cookieStore) {
  const cookieToken =
    cookieStore?.get("customer_token")?.value ||
    cookieStore?.get("token")?.value;
  if (cookieToken) return cookieToken;

  const authHeader = req?.headers?.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return req?.headers?.get("token")?.trim() || null;
}

/**
 * Verifies a customer HS256 JWT cryptographically and enforces non-privileged role claims.
 */
export function verifyCustomerJwt(token) {
  if (!token || typeof token !== "string") {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const secret = getJwtSecret();
  if (!secret) {
    return { ok: false, status: 500, error: "Server configuration error" };
  }

  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const userId = decoded?.id || decoded?._id || decoded?.userId || null;
    const role = String(decoded?.role || "").toLowerCase();

    if (!userId || (role && role !== "user" && role !== "customer")) {
      return { ok: false, status: 401, error: "Unauthorized" };
    }

    return {
      ok: true,
      userId: String(userId),
      role: role || "user",
      decoded,
    };
  } catch {
    return { ok: false, status: 401, error: "Invalid or expired session token" };
  }
}
