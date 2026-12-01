"use client";

import { useState, useEffect, useRef } from "react";
import { IoMdPin } from "react-icons/io";

const LOCATION_CACHE_KEY = "thevilla_user_location";
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 5000;

export default function UserLocationDisplay() {
  const [location, setLocation] = useState({
    city: null,
    country: null,
    error: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const retryCount = useRef(0);
  const retryTimerRef = useRef(null);
  const abortRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    try {
      const cached = sessionStorage.getItem(LOCATION_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.city || parsed?.country) {
          setLocation({
            city: parsed.city || null,
            country: parsed.country || null,
            error: null,
          });
          setIsLoading(false);
          return () => {
            mountedRef.current = false;
          };
        }
      }
    } catch {
      // Ignore storage read errors
    }

    const scheduleRetry = (message, allowRetry = true) => {
      if (!mountedRef.current) return;
      if (allowRetry && retryCount.current < MAX_RETRIES) {
        retryCount.current += 1;
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => {
          fetchLocation();
        }, RETRY_DELAY_MS);
      } else {
        setLocation({ city: null, country: null, error: message });
        setIsLoading(false);
      }
    };

    const fetchLocation = () => {
      if (!mountedRef.current) return;
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        scheduleRetry("Geolocation is not supported by this browser.", false);
        return;
      }

      setIsLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          if (!mountedRef.current) return;
          const { latitude, longitude } = position.coords;
          abortRef.current?.abort();
          const controller = new AbortController();
          abortRef.current = controller;

          try {
            const response = await fetch(
              `/api/geocode/reverse?lat=${encodeURIComponent(
                latitude
              )}&lon=${encodeURIComponent(longitude)}`,
              { signal: controller.signal }
            );
            if (!response.ok) {
              scheduleRetry("Failed to get location details.");
              return;
            }
            const data = await response.json();
            if (!mountedRef.current) return;

            if (data?.success && (data.city || data.country)) {
              const resolved = {
                city: data.city || null,
                country: data.country || null,
              };
              setLocation({ ...resolved, error: null });
              try {
                sessionStorage.setItem(
                  LOCATION_CACHE_KEY,
                  JSON.stringify(resolved)
                );
              } catch {
                // Ignore storage write errors
              }
              retryCount.current = 0;
              setIsLoading(false);
            } else {
              scheduleRetry("Could not determine city/country.");
            }
          } catch (err) {
            if (err?.name === "AbortError") return;
            scheduleRetry("Failed to get location details.");
          }
        },
        (error) => {
          const isPermissionDenied = error?.code === error?.PERMISSION_DENIED;
          scheduleRetry(
            isPermissionDenied
              ? "Location permission denied."
              : "Location information is unavailable.",
            !isPermissionDenied
          );
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 300000,
        }
      );
    };

    fetchLocation();

    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center gap-1 text-xs font-semibold">
        <span>Loading location...</span>
        <IoMdPin className="text-gray-400" size={15} />
      </div>
    );
  }

  if (location.error) {
    return (
      <div
        className="flex items-center gap-1 text-xs font-semibold text-neutral-500"
        title={location.error}
      >
        <IoMdPin size={15} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-xs font-semibold">
      <span>
        {location.city || "Unknown City"}
        {location.country && location.city
          ? `, ${location.country}`
          : location.country || ""}
      </span>
      <IoMdPin className="text-red-500" size={15} />
    </div>
  );
}
