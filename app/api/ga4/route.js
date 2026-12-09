const EVENT_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]{0,39}$/;
const CLIENT_ID_REGEX = /^[a-zA-Z0-9._-]{4,128}$/;

function isSameOriginRequest(req) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) {
    return process.env.NODE_ENV !== "production";
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function sanitizeEventParams(rawParams) {
  if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
    return {};
  }
  const clean = {};
  const entries = Object.entries(rawParams).slice(0, 25);
  for (const [key, value] of entries) {
    if (!EVENT_NAME_REGEX.test(key)) continue;
    if (typeof value === "string") {
      clean[key] = value.slice(0, 200);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return clean;
}

export async function POST(req) {
  try {
    if (!isSameOriginRequest(req)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: "Invalid analytics payload" }, { status: 400 });
    }

    const clientId = typeof body.client_id === "string" ? body.client_id.trim() : "";
    const rawEvents = Array.isArray(body.events) ? body.events : [];
    if (!CLIENT_ID_REGEX.test(clientId) || rawEvents.length === 0 || rawEvents.length > 10) {
      return Response.json({ error: "Invalid client_id or events" }, { status: 400 });
    }

    const sanitizedEvents = rawEvents
      .map((ev) => {
        if (!ev || typeof ev !== "object" || !EVENT_NAME_REGEX.test(String(ev.name || ""))) {
          return null;
        }
        return {
          name: String(ev.name),
          params: sanitizeEventParams(ev.params),
        };
      })
      .filter(Boolean);

    if (sanitizedEvents.length === 0) {
      return Response.json({ error: "No valid events provided" }, { status: 400 });
    }

    const measurementId = process.env.GA4_MEASUREMENT_ID;
    const apiSecret = process.env.GA4_API_SECRET;
    if (!measurementId || !apiSecret) {
      return Response.json({ error: "GA4 not configured" }, { status: 500 });
    }

    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
      measurementId
    )}&api_secret=${encodeURIComponent(apiSecret)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, events: sanitizedEvents }),
      signal: AbortSignal.timeout(5000),
    });

    if (!resp.ok) {
      return Response.json({ error: "Analytics forwarding failed" }, { status: 502 });
    }
    return Response.json({ success: true }, { status: 204 });
  } catch (err) {
    console.error("GA4 route error:", err?.message || err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
