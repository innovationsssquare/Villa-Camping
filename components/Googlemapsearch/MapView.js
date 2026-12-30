"use client";

import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { PropertyMarker } from "./PropertyMarker";
import { PropertyCard } from "./PropertyCard";
import { getDisplayPrice } from "./getDisplayPrice";
import {
  DEFAULT_CENTER,
  BOUNDARY_COLOR,
  parseCoordinates,
  renderDottedBoundaryOnGoogleMap,
} from "@/lib/coordinates";
import { RefreshCw, Layers, Compass } from "lucide-react";

const MapView = ({
  googleMapsApiKey,
  onPropertySelect,
  onSearchBounds,
  selectedLocation,
  locationBoundary = null,
  locationRadiusKm = null,
  centerCoordinates,
  properties,
  loading,
  activePropertyId,
  selectedProperty: controlledSelectedProperty,
}) => {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const overlaysRef = useRef([]);
  const rootsRef = useRef([]);
  const boundaryOverlaysRef = useRef([]);
  const userMovedRef = useRef(false);
  const programmaticMoveRef = useRef(false);

  const [internalSelectedProperty, setInternalSelectedProperty] = useState(null);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [mapType, setMapType] = useState("roadmap");
  const [showSearchAreaBtn, setShowSearchAreaBtn] = useState(false);

  const missingKeyError = !googleMapsApiKey ? "Map view is currently unavailable." : null;
  const effectiveError = missingKeyError || loadError;

  const selectedProperty =
    controlledSelectedProperty !== undefined
      ? controlledSelectedProperty
      : internalSelectedProperty;

  const handleSelectPropertyRef = useRef(null);
  const handleSelectProperty = (property) => {
    setInternalSelectedProperty(property);
    onPropertySelect?.(property);
  };
  useEffect(() => {
    handleSelectPropertyRef.current = handleSelectProperty;
  });

  const clearMarkerOverlays = () => {
    overlaysRef.current.forEach((ov) => {
      try {
        ov.setMap(null);
      } catch {}
    });
    overlaysRef.current = [];
    const oldRoots = rootsRef.current;
    rootsRef.current = [];
    if (oldRoots.length > 0) {
      // Defer unmount so React isn't unmounting synchronously inside an effect commit
      queueMicrotask(() => {
        oldRoots.forEach((r) => {
          try {
            r.unmount();
          } catch {}
        });
      });
    }
  };

  const clearBoundaryOverlays = () => {
    boundaryOverlaysRef.current.forEach((ov) => {
      try {
        ov.setMap(null);
      } catch {}
    });
    boundaryOverlaysRef.current = [];
  };

  useEffect(() => {
    if (!googleMapsApiKey) return;
    let active = true;
    const onAuthFailure = () => {
      if (active) setLoadError("Map authentication failed. Please try again later.");
    };
    window.addEventListener("google-maps-auth-failure", onAuthFailure);

    import("@/lib/googleMapsLoader").then(({ loadGoogleMaps }) => {
      loadGoogleMaps(googleMapsApiKey)
        .then(() => {
          if (active) {
            setLoadError(null);
            setIsScriptLoaded(true);
          }
        })
        .catch(() => {
          if (active) setLoadError("Unable to load Google Maps right now.");
        });
    });

    return () => {
      active = false;
      window.removeEventListener("google-maps-auth-failure", onAuthFailure);
    };
  }, [googleMapsApiKey]);

  // 1. Initialize Google Map once
  useEffect(() => {
    if (
      !mapContainer.current ||
      !isScriptLoaded ||
      typeof window.google?.maps?.Map !== "function"
    ) {
      return;
    }

    const initialCenter = parseCoordinates(centerCoordinates) || DEFAULT_CENTER;

    const instance = new window.google.maps.Map(mapContainer.current, {
      center: initialCenter,
      zoom: 11,
      mapTypeId: mapType,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
      gestureHandling: "greedy",
    });

    instance.addListener("click", () => {
      handleSelectPropertyRef.current?.(null);
    });

    instance.addListener("dragstart", () => {
      userMovedRef.current = true;
    });

    instance.addListener("idle", () => {
      if (programmaticMoveRef.current) {
        programmaticMoveRef.current = false;
        return;
      }
      if (userMovedRef.current && typeof onSearchBounds === "function") {
        setShowSearchAreaBtn(true);
      }
    });

    map.current = instance;

    return () => {
      clearMarkerOverlays();
      clearBoundaryOverlays();
      if (window.google?.maps?.event) {
        try {
          window.google.maps.event.clearInstanceListeners(instance);
        } catch {}
      }
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isScriptLoaded]);

  // Sync map layer (Map / Satellite)
  useEffect(() => {
    if (map.current) {
      map.current.setMapTypeId(mapType);
    }
  }, [mapType]);

  // 2. Clear open popup card whenever loading starts or location changes
  useEffect(() => {
    if (loading) {
      setInternalSelectedProperty(null);
      onPropertySelect?.(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  useEffect(() => {
    setInternalSelectedProperty(null);
    onPropertySelect?.(null);
    setShowSearchAreaBtn(false);
    userMovedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation]);

  // 3. Draw Borgoan-style pink/coral dotted border for selected location
  useEffect(() => {
    if (
      !map.current ||
      !isScriptLoaded ||
      typeof window.google?.maps?.LatLngBounds !== "function" ||
      typeof window.google?.maps?.OverlayView !== "function"
    ) {
      return;
    }
    clearBoundaryOverlays();

    const parsedCenter = parseCoordinates(centerCoordinates);
    const { overlays, bounds } = renderDottedBoundaryOnGoogleMap(map.current, {
      boundary: locationBoundary,
      center: parsedCenter,
      radiusKm: locationRadiusKm,
      color: BOUNDARY_COLOR,
    });
    boundaryOverlaysRef.current = overlays;

    if (bounds && (!properties || properties.length === 0)) {
      programmaticMoveRef.current = true;
      map.current.fitBounds(bounds, 40);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationBoundary, locationRadiusKm, centerCoordinates, isScriptLoaded]);

  // Pan to center when 0 properties and no boundary
  useEffect(() => {
    if ((!properties || properties.length === 0) && !locationBoundary && !locationRadiusKm) {
      setInternalSelectedProperty(null);
      onPropertySelect?.(null);
      const parsedCenter = parseCoordinates(centerCoordinates);
      if (map.current && parsedCenter) {
        programmaticMoveRef.current = true;
        map.current.panTo(parsedCenter);
        map.current.setZoom(12);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties, centerCoordinates, locationBoundary, locationRadiusKm]);

  // 4. Sync activePropertyId from parent
  useEffect(() => {
    if (!activePropertyId) {
      setInternalSelectedProperty(null);
      return;
    }
    const target = properties?.find((p) => p.id === activePropertyId);
    if (target) {
      setInternalSelectedProperty(target);
      const parsedTarget = parseCoordinates(target.coordinates);
      if (map.current && parsedTarget) {
        programmaticMoveRef.current = true;
        map.current.panTo(parsedTarget);
      }
    } else {
      setInternalSelectedProperty(null);
    }
  }, [activePropertyId, properties]);

  // 5. Draw and update property pill markers cleanly (with proper React root unmount)
  const currentActiveId = selectedProperty?.id || activePropertyId;

  useEffect(() => {
    if (
      !map.current ||
      !isScriptLoaded ||
      typeof window.google?.maps?.LatLngBounds !== "function" ||
      typeof window.google?.maps?.OverlayView !== "function"
    ) {
      return;
    }
    clearMarkerOverlays();

    const bounds = new window.google.maps.LatLngBounds();
    let hasValidCoords = false;

    properties?.forEach((property) => {
      const parsed = parseCoordinates(property.coordinates);
      if (!parsed) return;

      bounds.extend(parsed);
      hasValidCoords = true;

      const overlay = new window.google.maps.OverlayView();
      overlay._div = null;

      overlay.onAdd = function () {
        const div = document.createElement("div");
        div.style.position = "absolute";
        div.style.transform = "translate(-50%, -100%)";
        div.style.pointerEvents = "auto";
        div.dataset.markerId = String(property.id);
        this._div = div;

        if (window.google?.maps?.OverlayView?.preventMapHitsFrom) {
          window.google.maps.OverlayView.preventMapHitsFrom(div);
        }
        if (window.google?.maps?.OverlayView?.preventMapHitsAndGesturesFrom) {
          window.google.maps.OverlayView.preventMapHitsAndGesturesFrom(div);
        }

        div.addEventListener("click", (e) => e.stopPropagation());
        div.addEventListener("mousedown", (e) => e.stopPropagation());
        div.addEventListener("pointerdown", (e) => e.stopPropagation());
        div.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });

        const root = createRoot(div);
        rootsRef.current.push(root);
        overlay._root = root;
        root.render(
          <PropertyMarker
            price={getDisplayPrice(property.price)}
            onClick={(e) => {
              e?.stopPropagation?.();
              handleSelectPropertyRef.current?.(property);
              if (map.current) {
                programmaticMoveRef.current = true;
                map.current.panTo(parsed);
              }
            }}
            onMouseEnter={() => {
              if (
                typeof window !== "undefined" &&
                window.matchMedia("(hover: hover)").matches
              ) {
                handleSelectPropertyRef.current?.(property);
              }
            }}
            image={property.images?.[0] || property.image}
            has3DTour={property.has3DTour}
          />
        );

        const panes = this.getPanes();
        panes?.overlayMouseTarget.appendChild(div);
      };

      overlay.draw = function () {
        const projection = this.getProjection();
        if (!projection) return;
        const pos = projection.fromLatLngToDivPixel(
          new window.google.maps.LatLng(parsed.lat, parsed.lng)
        );
        const div = this._div;
        if (div && pos) {
          div.style.left = pos.x + "px";
          div.style.top = pos.y + "px";
        }
      };

      overlay.onRemove = function () {
        const div = this._div;
        if (div && div.parentNode) {
          div.parentNode.removeChild(div);
        }
        this._div = null;
      };

      overlay.setMap(map.current);
      overlaysRef.current.push(overlay);
    });

    if (hasValidCoords && !userMovedRef.current) {
      programmaticMoveRef.current = true;
      map.current.fitBounds(bounds, 56);
      const listener = window.google.maps.event.addListenerOnce(
        map.current,
        "bounds_changed",
        function () {
          if (this.getZoom() > 14) {
            this.setZoom(14);
          }
        }
      );
      void listener;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties, isScriptLoaded]);

  // 6. Scoped marker highlight (no global document.getElementById collisions!)
  useEffect(() => {
    const container = mapContainer.current;
    if (!container) return;
    const nodes = container.querySelectorAll("[data-marker-id]");
    nodes.forEach((el) => {
      const innerMarker = el.querySelector(".villa-marker");
      const isMatch = String(el.dataset.markerId) === String(currentActiveId || "");
      if (innerMarker) {
        innerMarker.classList.toggle("marker-active", isMatch);
      }
      el.style.zIndex = isMatch ? "1000" : "";
    });
  }, [currentActiveId, properties, isScriptLoaded]);

  const handleSearchThisArea = () => {
    if (!map.current || typeof onSearchBounds !== "function") return;
    const bounds = map.current.getBounds();
    if (!bounds) return;
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    setShowSearchAreaBtn(false);
    userMovedRef.current = true;
    onSearchBounds({
      swLat: sw.lat(),
      swLng: sw.lng(),
      neLat: ne.lat(),
      neLng: ne.lng(),
    });
  };

  if (effectiveError) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-neutral-100 rounded-3xl border border-neutral-200 p-6 text-center gap-2">
        <Compass className="w-8 h-8 text-neutral-400" />
        <p className="text-sm font-semibold text-neutral-700">{effectiveError}</p>
        <p className="text-xs text-neutral-500 max-w-xs">
          You can still browse all available stays in the list panel.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full rounded-3xl overflow-hidden border border-neutral-200/90 shadow-sm bg-neutral-100">
      {/* Top Center: "Search this area" button when user pans/zooms */}
      {showSearchAreaBtn && !loading && typeof onSearchBounds === "function" && (
        <button
          type="button"
          onClick={handleSearchThisArea}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-200 shadow-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5 text-rose-500" />
          Search this area
        </button>
      )}

      {/* Map / Satellite Layer Switcher */}
      <button
        type="button"
        onClick={() => setMapType((prev) => (prev === "roadmap" ? "hybrid" : "roadmap"))}
        aria-label={mapType === "roadmap" ? "Switch to satellite view" : "Switch to map view"}
        className="absolute bottom-24 lg:bottom-5 right-3.5 z-30 px-2.5 py-1.5 rounded-xl bg-white/95 hover:bg-white text-neutral-800 border border-neutral-200 shadow-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        <Layers className="w-3.5 h-3.5" />
        <span>{mapType === "roadmap" ? "Satellite" : "Map"}</span>
      </button>

      {/* Loading Spinner Overlay */}
      {loading && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/40 backdrop-blur-xs rounded-3xl">
          <div className="flex flex-col items-center gap-2.5 bg-white/95 px-5 py-3.5 rounded-2xl shadow-lg border border-neutral-200">
            <div className="h-7 w-7 rounded-full border-3 border-slate-200 border-t-[#1E293B] animate-spin" />
            <p className="text-xs font-semibold text-neutral-800">
              Searching map stays...
            </p>
          </div>
        </div>
      )}

      <div
        ref={mapContainer}
        className="w-full h-full rounded-3xl overflow-hidden"
        style={{ borderRadius: "24px" }}
      />

      {!loading && properties?.length > 0 && selectedProperty && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-4 max-w-[420px] mx-auto lg:top-5 lg:left-5 lg:bottom-auto lg:right-auto lg:max-w-none z-40 pointer-events-auto"
        >
          <PropertyCard
            property={selectedProperty}
            onClose={() => handleSelectProperty(null)}
          />
        </div>
      )}
    </div>
  );
};

export default MapView;
