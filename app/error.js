"use client";

import { useEffect } from "react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center px-6 text-center transition-colors">
      <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-widest uppercase bg-rose-50 text-rose-600 mb-3 border border-rose-200">
        Error
      </div>
      <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        This page could not be loaded. You can retry, or go back to the home page to continue browsing stays.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-slate-900 hover:bg-slate-800 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all cursor-pointer"
        >
          Try again
        </button>
        <a
          href="/"
          className="rounded-full border border-slate-300 bg-transparent hover:bg-slate-100 px-6 py-2.5 text-sm font-semibold text-slate-900 transition-all cursor-pointer"
        >
          Go home
        </a>
      </div>
    </div>
  );
}
