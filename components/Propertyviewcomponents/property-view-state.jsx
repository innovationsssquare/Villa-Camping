"use client";

import { XCircle } from "lucide-react";
import VillaScreenSkeleton from "./villa-screen-skeleton";

const ERROR_VISIBILITY = {
  mobile: "flex md:hidden",
  desktop: "hidden md:flex",
  responsive: "flex",
};

/**
 * Shared responsive loading and error fallback for property detail views.
 * Scopes mobile and desktop containers strictly so paired mobile/desktop trees never stack.
 */
export default function PropertyViewState({
  view = "responsive",
  status = "loading",
  errorMessage = "",
  propertyLabel = "property",
  onRetry,
}) {
  if (status === "error") {
    const visibilityClass = ERROR_VISIBILITY[view] || ERROR_VISIBILITY.responsive;
    return (
      <div
        className={`min-h-screen bg-background ${visibilityClass} items-center justify-center px-4`}
      >
        <div className="text-center max-w-md space-y-4">
          <XCircle className="h-12 w-12 text-red-500 mx-auto" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-gray-900">
              Unable to load {propertyLabel} details
            </p>
            <p className="text-sm text-red-500">
              {typeof errorMessage === "string" && errorMessage.trim()
                ? errorMessage
                : `Error loading ${propertyLabel} details`}
            </p>
          </div>
          {typeof onRetry === "function" && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#ff6900] hover:bg-[#e05d00] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    );
  }

  return <VillaScreenSkeleton view={view} />;
}
