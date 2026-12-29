export const DEFAULT_CENTER = { lat: 18.7557, lng: 73.4091 }; // Lonavala
export const BOUNDARY_COLOR = "#F43F5E"; // Pink/coral dotted border

function toFiniteNumber(v) {
  if (v === null || v === undefined || v === "" || typeof v === "boolean") {
    return NaN;
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

export function isValidLatLng(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) return false;
  return true;
}

/**
 * Parses [lat, lng], GeoJSON [lng, lat] (India heuristic), GeoJSON Point, or {lat, lng}.
 */
export function parseCoordinates(input) {
  if (!input) return null;

  if (
    typeof input === "object" &&
    !Array.isArray(input) &&
    input.type === "Point" &&
    Array.isArray(input.coordinates) &&
    input.coordinates.length >= 2
  ) {
    const lng = toFiniteNumber(input.coordinates[0]);
    const lat = toFiniteNumber(input.coordinates[1]);
    return isValidLatLng(lat, lng) ? { lat, lng } : null;
  }

  if (typeof input === "object" && !Array.isArray(input)) {
    const lat = toFiniteNumber(input.lat ?? input.latitude);
    const lng = toFiniteNumber(input.lng ?? input.longitude ?? input.lon);
    return isValidLatLng(lat, lng) ? { lat, lng } : null;
  }

  if (Array.isArray(input) && input.length >= 2) {
    const a = toFiniteNumber(input[0]);
    const b = toFiniteNumber(input[1]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

    let lat = a;
    let lng = b;
    if (Math.abs(a) > 90 && Math.abs(a) <= 180 && Math.abs(b) <= 90) {
      lat = b;
      lng = a;
    } else if (Math.abs(b) > 90 && Math.abs(b) <= 180 && Math.abs(a) <= 90) {
      lat = a;
      lng = b;
    } else if (a > 50 && a <= 98 && b > 5 && b < 45) {
      lat = b;
      lng = a;
    }
    return isValidLatLng(lat, lng) ? { lat, lng } : null;
  }

  return null;
}

export function extractPropertyCoordinates(property) {
  if (!property) return null;
  return (
    parseCoordinates(property.coordinates) ||
    parseCoordinates(property.geoLocation) ||
    parseCoordinates(property.address?.coordinates) ||
    parseCoordinates(property.location?.coordinates) ||
    null
  );
}

export function buildDirectionsUrl(coords, fallbackQuery = "") {
  const parsed = parseCoordinates(coords);
  if (parsed) {
    return `https://www.google.com/maps/dir/?api=1&destination=${parsed.lat},${parsed.lng}`;
  }
  if (fallbackQuery) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`;
  }
  return null;
}

export function boundaryToGoogleRings(boundary) {
  if (!boundary || !Array.isArray(boundary.coordinates)) return [];
  const toPath = (ring) =>
    (Array.isArray(ring) ? ring : [])
      .map((pt) => {
        if (!Array.isArray(pt) || pt.length < 2) return null;
        const lng = toFiniteNumber(pt[0]);
        const lat = toFiniteNumber(pt[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return { lat, lng };
      })
      .filter(Boolean);

  if (boundary.type === "Polygon") {
    return boundary.coordinates.map(toPath).filter((p) => p.length >= 3);
  }
  if (boundary.type === "MultiPolygon") {
    const out = [];
    boundary.coordinates.forEach((poly) => {
      if (Array.isArray(poly)) {
        poly.forEach((ring) => {
          const path = toPath(ring);
          if (path.length >= 3) out.push(path);
        });
      }
    });
    return out;
  }
  return [];
}

export function circleToGooglePath(lat, lng, radiusKm, steps = 64) {
  const R = 6371;
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const d = radiusKm / R;
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const brng = (i * 2 * Math.PI) / steps;
    const pLat = Math.asin(
      Math.sin(latRad) * Math.cos(d) + Math.cos(latRad) * Math.sin(d) * Math.cos(brng)
    );
    const pLng =
      lngRad +
      Math.atan2(
        Math.sin(brng) * Math.sin(d) * Math.cos(latRad),
        Math.cos(d) - Math.sin(latRad) * Math.sin(pLat)
      );
    path.push({ lat: (pLat * 180) / Math.PI, lng: (pLng * 180) / Math.PI });
  }
  return path;
}

/**
 * Renders the pink/coral dotted location border (matching Google Maps place boundary highlight).
 */
export function renderDottedBoundaryOnGoogleMap(
  map,
  { boundary, center, radiusKm, color = BOUNDARY_COLOR } = {}
) {
  const gmaps = typeof window !== "undefined" ? window.google?.maps : null;
  if (!map || !gmaps) return { overlays: [], bounds: null };

  const overlays = [];
  const bounds = new gmaps.LatLngBounds();

  const dotSymbol = {
    path: gmaps.SymbolPath.CIRCLE,
    scale: 2.3,
    fillColor: "#FFFFFF",
    fillOpacity: 1,
    strokeColor: color,
    strokeOpacity: 1,
    strokeWeight: 1.5,
  };

  let paths = boundaryToGoogleRings(boundary);
  const parsedCenter = parseCoordinates(center);
  if (paths.length === 0 && parsedCenter && Number(radiusKm) > 0) {
    paths = [circleToGooglePath(parsedCenter.lat, parsedCenter.lng, Number(radiusKm))];
  }

  paths.forEach((path) => {
    const closed =
      path.length > 0 &&
      (path[0].lat !== path[path.length - 1].lat || path[0].lng !== path[path.length - 1].lng)
        ? [...path, path[0]]
        : path;

    closed.forEach((pt) => bounds.extend(pt));

    const fill = new gmaps.Polygon({
      paths: path,
      fillColor: color,
      fillOpacity: 0.08,
      strokeOpacity: 0,
      strokeWeight: 0,
      clickable: false,
      zIndex: 1,
      map,
    });
    const haloLine = new gmaps.Polyline({
      path: closed,
      strokeColor: "#FFFFFF",
      strokeOpacity: 0.55,
      strokeWeight: 4,
      clickable: false,
      zIndex: 2,
      map,
    });
    const dottedLine = new gmaps.Polyline({
      path: closed,
      strokeOpacity: 0,
      icons: [{ icon: dotSymbol, offset: "0", repeat: "9px" }],
      clickable: false,
      zIndex: 3,
      map,
    });
    overlays.push(fill, haloLine, dottedLine);
  });

  return { overlays, bounds: paths.length > 0 ? bounds : null };
}
