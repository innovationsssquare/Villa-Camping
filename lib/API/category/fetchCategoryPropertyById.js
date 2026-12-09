import { getBaseUrl } from "@/lib/API/Baseurl";
import { getCustomerAuthHeaders } from "@/lib/auth";

/**
 * Shared fetcher for single property detail endpoints (Hotel, Villa, Cottage, Camping).
 * Ensures HTTP/network failures return structured { success: false, message } so thunks reject cleanly.
 */
export async function fetchCategoryPropertyById(endpointPath) {
  try {
    const result = await fetch(`${getBaseUrl()}${endpointPath}`, {
      method: "GET",
      headers: getCustomerAuthHeaders(),
    });

    const data = await result.json().catch(() => null);
    if (!result.ok || !data) {
      return {
        success: false,
        message: data?.message || `Request failed with status ${result.status}`,
      };
    }

    return data;
  } catch (error) {
    return {
      success: false,
      message: error?.message || "Failed to fetch property details",
    };
  }
}

/**
 * Shared availability range check helper for category modules (Camping, Cottage, Hotel).
 * Fails closed with `{ success: false, available: false }` on HTTP/network errors.
 */
export async function checkCategoryAvailabilityRange(endpointPath, payload) {
  try {
    const result = await fetch(`${getBaseUrl()}${endpointPath}`, {
      method: "POST",
      headers: getCustomerAuthHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await result.json().catch(() => null);
    if (!result.ok || !data) {
      return {
        success: false,
        available: false,
        message: data?.message || `Availability check failed (${result.status})`,
      };
    }

    return data;
  } catch (error) {
    return {
      success: false,
      available: false,
      message: error?.message || "Failed to check availability",
    };
  }
}

/**
 * Shared day-details fetcher for category modules (Camping, Cottage, Hotel).
 */
export async function fetchCategoryDayDetails(endpointPath, id, date) {
  try {
    const params = new URLSearchParams();
    if (date) params.append("date", date);
    const result = await fetch(
      `${getBaseUrl()}${endpointPath}/${encodeURIComponent(id)}?${params.toString()}`,
      {
        method: "GET",
        headers: getCustomerAuthHeaders(),
      }
    );

    const data = await result.json().catch(() => null);
    if (!result.ok || !data) {
      return {
        success: false,
        message: data?.message || `Failed to load day details (${result.status})`,
      };
    }

    return data;
  } catch (error) {
    return {
      success: false,
      message: error?.message || "Failed to load day details",
    };
  }
}

export function getPropertyResponseError(
  response,
  fallbackMessage = "Failed to load property details"
) {
  if (!response) return fallbackMessage;
  if (typeof response === "string") return response;
  if (response.success === false || !response.data) {
    return response.message || fallbackMessage;
  }
  if (response.data.isapproved !== "approved" || response.data.isLive === false) {
    return "This property is unavailable or pending verification";
  }
  return null;
}
