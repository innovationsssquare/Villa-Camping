const ALLOWED_LANGUAGES = new Map([
  ["english", "English"],
  ["hindi", "Hindi"],
  ["marathi", "Marathi"],
  ["gujarati", "Gujarati"],
  ["hinglish", "Hinglish"],
]);

const MAX_RATE_BUCKETS = 1000;
const rateBuckets = new Map();

/**
 * Validates and normalizes a concierge response language against a fixed allowlist.
 */
export function normalizeConciergeLanguage(rawLanguage) {
  if (typeof rawLanguage !== "string") return "English";
  return ALLOWED_LANGUAGES.get(rawLanguage.trim().toLowerCase()) || "English";
}

/**
 * Sanitizes untrusted text before prompt interpolation and caps character length.
 */
export function sanitizeConciergeInput(rawText, maxLength = 500) {
  if (typeof rawText !== "string") return "";
  return rawText
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .replace(/[`"\\{}<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates MongoDB ObjectId strings before interpolating them into backend URLs.
 */
export function isValidObjectId(id) {
  return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id.trim());
}

/**
 * Lightweight fixed-window per-IP rate limiter for public concierge AI endpoints.
 */
export function checkConciergeRateLimit(
  req,
  { keyPrefix = "concierge", limit = 30, windowMs = 60_000 } = {}
) {
  const now = Date.now();
  const forwarded = req?.headers?.get("x-forwarded-for") || "";
  const ip =
    forwarded.split(",")[0]?.trim() ||
    req?.headers?.get("x-real-ip")?.trim() ||
    "unknown";
  const bucketKey = `${keyPrefix}:${ip}`;

  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    for (const [key, entry] of rateBuckets.entries()) {
      if (now > entry.resetAt) {
        rateBuckets.delete(key);
      }
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }
  }

  const current = rateBuckets.get(bucketKey);
  if (!current || now > current.resetAt) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true };
}
