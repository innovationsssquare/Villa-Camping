"use client";

import { useEffect, useRef, useState } from "react";
import { parseCoordinates, renderDottedBoundaryOnGoogleMap } from "@/lib/coordinates";

export default function GoogleMap({
  center = { lat: 18.7557, lng: 73.4091 },
  zoom = 14,
  className = "w-full h-64 rounded-lg",
  coordinates,
  location = null,
  propertyName = "Property Location",
}) {
  const mapRef = useRef(null);
  const [loadError, setLoadError] = useState(null);

  const parsed = parseCoordinates(coordinates) || parseCoordinates(location?.coordinates);
  const hasValidCoords = Boolean(parsed);
  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const error = !hasValidCoords
    ? "Exact map coordinates are not available for this property."
    : !mapsApiKey
      ? "Map preview is currently unavailable."
      : loadError;

  useEffect(() => {
    if (!hasValidCoords || !mapsApiKey || !parsed) return;
    let cancelled = false;
    let marker = null;
    let overlays = [];

    import("@/lib/googleMapsLoader").then(({ loadGoogleMaps }) => {
      loadGoogleMaps(mapsApiKey)
        .then(() => {
          if (
            cancelled ||
            !mapRef.current ||
            typeof window.google?.maps?.Map !== "function"
          ) {
            return;
          }
          setLoadError(null);
          const position = { lat: parsed.lat, lng: parsed.lng };
          const map = new window.google.maps.Map(mapRef.current, {
            center: position,
            zoom,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
            gestureHandling: "cooperative",
          });

          marker = new window.google.maps.Marker({
            position,
            map,
            title: propertyName || "Property Location",
          });

          if (location?.boundary || location?.radiusKm) {
            const res = renderDottedBoundaryOnGoogleMap(map, {
              boundary: location.boundary,
              center: parseCoordinates(location.coordinates) || position,
              radiusKm: location.radiusKm,
            });
            overlays = res.overlays;
          }
        })
        .catch(() => {
          if (!cancelled) setLoadError("Unable to load the map right now.");
        });
    });

    return () => {
      cancelled = true;
      overlays.forEach((o) => {
        try {
          o.setMap(null);
        } catch {}
      });
      if (marker) {
        try {
          marker.setMap(null);
        } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasValidCoords, mapsApiKey, parsed?.lat, parsed?.lng, zoom, propertyName]);

  if (error) {
    return (
      <div
        className={`${className} bg-neutral-100 border border-neutral-200 flex items-center justify-center`}
      >
        <div className="text-center p-4">
          <p className="text-sm font-medium text-neutral-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div ref={mapRef} className="w-full h-full rounded-lg" />
    </div>
  );
}
