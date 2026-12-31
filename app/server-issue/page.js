"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, ServerOff, Phone, MessageCircle, Loader2 } from "lucide-react";
import {
  OUTAGE_RETRY_MS,
  probeBackendHealth,
  sanitizeReturnPath,
} from "@/lib/serverHealth";

function ServerIssueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnPath = sanitizeReturnPath(searchParams.get("from"));

  const [checking, setChecking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.round(OUTAGE_RETRY_MS / 1000));
  const [statusMessage, setStatusMessage] = useState(
    "We are working to restore access. Please try again in a moment."
  );

  const checkHealthAndRecover = useCallback(async () => {
    setChecking(true);
    setStatusMessage("Checking server status...");
    const healthy = await probeBackendHealth({ force: true });
    setChecking(false);

    if (healthy) {
      setStatusMessage("Service is back online. Redirecting...");
      router.replace(returnPath);
      return;
    }

    setSecondsLeft(Math.round(OUTAGE_RETRY_MS / 1000));
    setStatusMessage("Service is still unavailable. We will retry automatically.");
  }, [returnPath, router]);

  useEffect(() => {
    if (checking) return;
    if (secondsLeft <= 0) {
      const retryTimer = setTimeout(() => {
        checkHealthAndRecover();
      }, 0);
      return () => clearTimeout(retryTimer);
    }
    const timer = setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft, checking, checkHealthAndRecover]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-sm p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
          <ServerOff className="w-7 h-7 text-amber-600" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
            Temporarily Unavailable
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            We&apos;re having a server issue
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Our booking service is temporarily unreachable. To keep your requests safe, actions are paused until the server is back online.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600">
          <p>{statusMessage}</p>
          {!checking && (
            <p className="text-[11px] text-slate-400 mt-1">
              Next automatic check in {secondsLeft}s
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={checkHealthAndRecover}
          disabled={checking}
          className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {checking ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span>{checking ? "Checking..." : "Try Again"}</span>
        </button>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <p className="text-xs text-slate-500">Need urgent help with a booking?</p>
          <div className="flex items-center justify-center gap-3">
            <a
              href="tel:+918669186483"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Support</span>
            </a>
            <a
              href="https://wa.me/917588166017"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ServerIssuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
        </div>
      }
    >
      <ServerIssueContent />
    </Suspense>
  );
}
