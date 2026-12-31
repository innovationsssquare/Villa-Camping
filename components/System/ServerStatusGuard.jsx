"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  createUnavailableResponse,
  isBackendApiUrl,
  isBackendUnavailable,
  isHealthUrl,
  probeBackendHealth,
  subscribeBackendStatus,
} from "@/lib/serverHealth";

const OUTAGE_HTTP_STATUSES = new Set([502, 503, 504]);

export default function ServerStatusGuard() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    const redirectToIssuePage = () => {
      const current = window.location.pathname || "/";
      if (current.startsWith("/server-issue")) return;
      const fullPath = `${current}${window.location.search || ""}`;
      router.replace(`/server-issue?from=${encodeURIComponent(fullPath)}`);
    };

    // Listen for breaker flips from anywhere in the app
    const unsubscribe = subscribeBackendStatus((isDown) => {
      if (isDown) {
        redirectToIssuePage();
      }
    });

    // If breaker is already open on route change, keep user on /server-issue
    if (isBackendUnavailable() && pathname && !pathname.startsWith("/server-issue")) {
      redirectToIssuePage();
    }

    // Wrap window.fetch once to guard backend API requests while server is down
    if (!window.__villaRawFetch) {
      window.__villaRawFetch = window.fetch.bind(window);
      const rawFetch = window.__villaRawFetch;

      window.fetch = async (input, init) => {
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.toString()
              : input?.url || "";

        // Never intercept health checks or non-backend origins (Razorpay, Google Maps, Cloudinary, Next routes)
        if (!url || isHealthUrl(url) || !isBackendApiUrl(url)) {
          return rawFetch(input, init);
        }

        // Circuit breaker open: block backend API traffic cleanly without exposing raw errors
        if (isBackendUnavailable()) {
          redirectToIssuePage();
          return createUnavailableResponse();
        }

        try {
          const response = await rawFetch(input, init);
          if (OUTAGE_HTTP_STATUSES.has(response.status)) {
            const healthy = await probeBackendHealth();
            if (!healthy) {
              redirectToIssuePage();
              return createUnavailableResponse();
            }
          }
          return response;
        } catch (err) {
          // Ignore intentional aborts and client-offline state
          if (
            err?.name === "AbortError" ||
            (typeof navigator !== "undefined" && navigator.onLine === false)
          ) {
            throw err;
          }
          const healthy = await probeBackendHealth();
          if (!healthy) {
            redirectToIssuePage();
            return createUnavailableResponse();
          }
          throw err;
        }
      };
    }

    return () => {
      unsubscribe();
    };
  }, [router, pathname]);

  return null;
}
