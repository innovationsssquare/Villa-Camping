import { decodeJwtPayload } from "./authToken";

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
