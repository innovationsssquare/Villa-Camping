// Resilient single-shot loader for Google Maps JS API
export function loadGoogleMaps(apiKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only be loaded in the browser"));
  }
  if (!apiKey) {
    return Promise.reject(new Error("Google Maps API key is missing"));
  }
  if (window.google?.maps) {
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
      if (window.google?.maps) return resolve(window.google);
      existing.addEventListener("load", () => {
        if (window.google?.maps) resolve(window.google);
        else reject(new Error("Google Maps failed to initialize"));
      }, { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Maps")), { once: true });
    }).catch(clearOnError);
    return window.__googleMapsPromise;
  }

  const script = document.createElement("script");
  script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async`;
  script.async = true;
  script.defer = true;

  window.__googleMapsPromise = new Promise((resolve, reject) => {
    script.onload = async () => {
      try {
        if (window.google?.maps?.importLibrary) {
          await window.google.maps.importLibrary("maps");
        }
        if (window.google?.maps) resolve(window.google);
        else reject(new Error("Google Maps failed to initialize"));
      } catch (err) {
        reject(err);
      }
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
  }).catch(clearOnError);

  document.head.appendChild(script);
  return window.__googleMapsPromise;
}
