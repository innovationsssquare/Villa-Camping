const MAPS_CALLBACK_NAME = "__villaWebGoogleMapsReady";

function hasRequiredMapsConstructors() {
  const gmaps = window.google?.maps;
  return Boolean(
    gmaps &&
      typeof gmaps.Map === "function" &&
      typeof gmaps.LatLngBounds === "function" &&
      typeof gmaps.LatLng === "function" &&
      typeof gmaps.OverlayView === "function" &&
      typeof gmaps.Polygon === "function" &&
      typeof gmaps.Polyline === "function" &&
      typeof gmaps.Marker === "function" &&
      gmaps.SymbolPath
  );
}

async function ensureMapsLibrariesLoaded() {
  if (hasRequiredMapsConstructors()) {
    return window.google;
  }

  const gmaps = window.google?.maps;
  if (typeof gmaps?.importLibrary === "function") {
    // loading=async initially exposes only the importLibrary bootstrap stub.
    // Explicitly load maps/core/marker so global constructors used across components are ready.
    await Promise.all([
      gmaps.importLibrary("maps"),
      gmaps.importLibrary("core"),
      gmaps.importLibrary("marker"),
    ]);
  }

  if (hasRequiredMapsConstructors()) {
    return window.google;
  }

  throw new Error("Google Maps constructors failed to initialize");
}

// Resilient single-shot loader for Google Maps JS API
export function loadGoogleMaps(apiKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only be loaded in the browser"));
  }
  if (!apiKey) {
    return Promise.reject(new Error("Google Maps API key is missing"));
  }
  if (hasRequiredMapsConstructors()) {
    return Promise.resolve(window.google);
  }
  if (window.__googleMapsPromise) {
    return window.__googleMapsPromise;
  }

  const clearOnError = (err) => {
    delete window.__googleMapsPromise;
    throw err;
  };

  window.gm_authFailure = () => {
    delete window.__googleMapsPromise;
    window.dispatchEvent(new CustomEvent("google-maps-auth-failure"));
  };

  const existing = Array.from(document.getElementsByTagName("script")).find(
    (s) => s.src && s.src.includes("maps.googleapis.com/maps/api/js")
  );

  if (existing) {
    window.__googleMapsPromise = new Promise((resolve, reject) => {
      if (hasRequiredMapsConstructors() || typeof window.google?.maps?.importLibrary === "function") {
        ensureMapsLibrariesLoaded().then(resolve).catch(reject);
        return;
      }
      const onLoad = () => {
        ensureMapsLibrariesLoaded().then(resolve).catch(reject);
      };
      const onError = () => reject(new Error("Failed to load Google Maps"));
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", onError, { once: true });
    }).catch(clearOnError);
    return window.__googleMapsPromise;
  }

  window.__googleMapsPromise = new Promise((resolve, reject) => {
    let settled = false;
    let initPromise = null;
    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      // Keep a no-op instead of deleting in case Google's async callback fires after script.onload resolves.
      window[MAPS_CALLBACK_NAME] = () => {};
      fn(val);
    };

    const runInit = () => {
      if (!initPromise) {
        initPromise = ensureMapsLibrariesLoaded();
      }
      initPromise
        .then((g) => finish(resolve, g))
        .catch((err) => finish(reject, err));
    };

    window[MAPS_CALLBACK_NAME] = runInit;

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&callback=${MAPS_CALLBACK_NAME}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (hasRequiredMapsConstructors() || typeof window.google?.maps?.importLibrary === "function") {
        runInit();
      }
    };
    script.onerror = () => finish(reject, new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  }).catch(clearOnError);

  return window.__googleMapsPromise;
}
