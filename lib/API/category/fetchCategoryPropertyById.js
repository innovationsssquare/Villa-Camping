import { getBaseUrl } from "@/lib/API/Baseurl";
import Cookies from "js-cookie";

/**
 * Shared fetcher for single property detail endpoints (Hotel, Villa, Cottage, Camping).
 * Ensures HTTP/network failures return structured { success: false, message } so thunks reject cleanly.
 */
export async function fetchCategoryPropertyById(endpointPath) {
  const cookieToken = Cookies.get("token");
  const token =
    cookieToken ||
    (typeof window !== "undefined" ? localStorage.getItem("thevilla_token") : null) ||
    "";

  try {
    const result = await fetch(`${getBaseUrl()}${endpointPath}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { token, Authorization: `Bearer ${token}` } : {}),
      },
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
