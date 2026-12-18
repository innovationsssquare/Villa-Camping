import { cache } from "react";
import { BaseUrl } from "@/lib/API/Baseurl";

const PROD_FALLBACK_BASE_URL = "https://api.thevillacamp.in/api/v1";

function buildCandidateUrls(endpointPath, fallbackPaths = []) {
  const baseUrls = [BaseUrl];
  if (
    process.env.NODE_ENV === "production" &&
    BaseUrl !== PROD_FALLBACK_BASE_URL
  ) {
    baseUrls.push(PROD_FALLBACK_BASE_URL);
  }

  const paths = [endpointPath, ...fallbackPaths].filter(Boolean);
  const urls = [];
  for (const base of baseUrls) {
    const cleanBase = String(base).replace(/\/+$/, "");
    for (const p of paths) {
      const cleanPath = p.startsWith("/") ? p : `/${p}`;
      urls.push(`${cleanBase}${cleanPath}`);
    }
  }
  return Array.from(new Set(urls));
}

async function tryFetchPropertyUrl(url, fetchInit) {
  try {
    const res = await fetch(url, {
      ...fetchInit,
      headers: {
        Accept: "application/json",
        "User-Agent": "ThevillaCamp-WebSSR/1.0",
        ...(fetchInit?.headers || {}),
      },
      signal: AbortSignal.timeout(8000),
    });

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.toLowerCase().includes("application/json");
    const json = isJson ? await res.json().catch(() => null) : null;

    if (res.ok && json?.data && typeof json.data === "object") {
      return { kind: "ok", data: json.data };
    }

    if (res.status === 404 && json && typeof json?.message === "string") {
      return { kind: "api_404", message: json.message };
    }

    return { kind: "transient_error", status: res.status };
  } catch (err) {
    return { kind: "transient_error", error: err?.message || "fetch failed" };
  }
}

/**
 * Fetches a public property detail record during SSR with Next.js Data Cache recovery.
 * - First checks cached fetch (`revalidate: 60`); if non-OK or empty, immediately bypasses
 *   cache with `cache: "no-store"` so stale/poisoned Data Cache entries never stick.
 * - Distinguishes confirmed backend 404/unapproved listings from transient SSR/network blocks,
 *   allowing client components (`usePropertyDetail`) to recover cleanly instead of hard-404ing.
 */
export const fetchServerPropertyDetail = cache(
  async (endpointPath, fallbackPaths = []) => {
    const candidateUrls = buildCandidateUrls(endpointPath, fallbackPaths);
    let sawConfirmedApi404 = false;

    for (const url of candidateUrls) {
      // 1. Try cached SSR read first
      let attempt = await tryFetchPropertyUrl(url, { next: { revalidate: 60 } });

      // 2. Immediately bypass Next Data Cache if cached attempt did not return valid data
      if (attempt.kind !== "ok") {
        attempt = await tryFetchPropertyUrl(url, { cache: "no-store" });
      }

      if (attempt.kind === "ok") {
        const property = attempt.data;
        const isPubliclyVisible =
          property.isapproved === "approved" && property.isLive !== false;
        return {
          property,
          confirmedNotFound: !isPubliclyVisible,
          fetchFailed: false,
        };
      }

      if (attempt.kind === "api_404") {
        sawConfirmedApi404 = true;
      }
    }

    return {
      property: null,
      confirmedNotFound: sawConfirmedApi404,
      fetchFailed: !sawConfirmedApi404,
    };
  }
);
