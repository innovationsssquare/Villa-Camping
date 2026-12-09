"use client";

import { useEffect, useRef, useState } from "react";

export default function GoogleMap({
  center = { lat: 18.7645, lng: 73.4084 },
  zoom = 12,
  className = "w-full h-64 rounded-lg",
  coordinates,
  propertyName = "Property Location",
}) {
  const mapRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const rawLat = Array.isArray(coordinates)
    ? coordinates[0]
    : coordinates?.lat ?? coordinates?.latitude ?? center?.lat;
  const rawLng = Array.isArray(coordinates)
    ? coordinates[1]
    : coordinates?.lng ?? coordinates?.longitude ?? center?.lng;
  const parsedLat = Number(rawLat);
  const parsedLng = Number(rawLng);
  const hasValidCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLng);

  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const error = !hasValidCoords
    ? "Location coordinates are not available for this property."
    : !mapsApiKey
    ? "Google Maps API key not found. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your environment variables."
    : loadError;

  useEffect(() => {
    if (!hasValidCoords || !mapsApiKey) return;

    const initializeMap = () => {
      if (!mapRef.current || !window.google) return;

      const position = { lat: parsedLat, lng: parsedLng };
      const map = new window.google.maps.Map(mapRef.current, {
        center: position,
        zoom,
      });

      new window.google.maps.Marker({
        position,
        map,
        title: propertyName || "Property Location",
      });
    };

    import("@/lib/googleMapsLoader").then(({ loadGoogleMaps }) => {
      loadGoogleMaps(mapsApiKey)
        .then(() => {
          setLoadError(null);
          setIsLoaded(true);
          initializeMap();
        })
        .catch(() => setLoadError("Failed to load Google Maps"));
    });
  }, [hasValidCoords, mapsApiKey, parsedLat, parsedLng, zoom, propertyName]);

  if (error) {
    return (
      <div
        className={`${className} bg-gray-200 border border-gray-300 flex items-center justify-center`}
      >
        <div className="text-center p-4">
          <div className="text-gray-500 mb-2">⚠️</div>
          <p className="text-sm text-gray-600">{error}</p>
          <p className="text-xs text-gray-500 mt-2">
            Add your Google Maps API key to environment variables
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div ref={mapRef} className="w-full h-full  rounded-lg" />
    </div>
  );
}
