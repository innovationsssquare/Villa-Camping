const CACHE_TTL_MS = 15 * 60 * 1000;
const geocodeCache = new Map();

function extractCityAndCountry(address = {}) {
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.suburb ||
    address.state_district ||
    address.county ||
    address.state ||
    null;
  const country = address.country || null;
  return { city, country };
}

function getCachedLocation(key) {
  const cached = geocodeCache.get(key);
  if (!cached) return null;
  if (Date.now() > cached.expiresAt) {
    geocodeCache.delete(key);
    return null;
  }
  return cached.value;
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return Response.json(
      { success: false, city: null, country: null, message: "Invalid coordinates" },
      { status: 400 }
    );
  }

  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = getCachedLocation(cacheKey);
  if (cached) {
    return Response.json({ success: true, ...cached, fromCache: true });
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}`,
      {
        headers: {
          "User-Agent": "ThevillaCamp/1.0 (https://thevillacamp.com)",
          "Accept-Language": "en",
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.ok) {
      const data = await response.json();
      const parsed = extractCityAndCountry(data?.address);
      if (parsed.city || parsed.country) {
        geocodeCache.set(cacheKey, {
          value: parsed,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        return Response.json({ success: true, ...parsed });
      }
    }
  } catch {
    // Fall through to graceful fallback response
  }

  return Response.json({
    success: false,
    city: null,
    country: null,
  });
}
