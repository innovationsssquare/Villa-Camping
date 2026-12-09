import { BaseUrl } from "@/lib/API/Baseurl";
import { getCustomerAuthHeaders } from "@/lib/auth";
import { KNOWN_CATEGORY_IDS } from "@/lib/categoryUtils";

const resolveCategoryId = (id) => {
  if (!id) return id;
  const str = String(id).trim().toUpperCase();
  if (KNOWN_CATEGORY_IDS[str]) return KNOWN_CATEGORY_IDS[str];
  return id;
};

async function fetchPropertyEndpoint(endpointPath, fallbackMessage) {
  try {
    const res = await fetch(`${BaseUrl}${endpointPath}`, {
      method: "GET",
      headers: getCustomerAuthHeaders(),
    });
    const result = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        message: result?.message || `${fallbackMessage} (${res.status})`,
      };
    }
    return result || { success: false, message: fallbackMessage };
  } catch (error) {
    return {
      success: false,
      message: error?.message || fallbackMessage,
    };
  }
}

export const GetAllproperties = async ({
  categoryId,
  checkIn,
  checkOut,
  subtype,
  sortBy,
  priceMin,
  priceMax,
  search,
  page,
  limit,
}) => {
  const params = new URLSearchParams();
  if (page) params.append("page", page);
  if (limit) params.append("limit", limit);
  if (categoryId) params.append("categoryId", resolveCategoryId(categoryId));
  if (checkIn) params.append("checkIn", checkIn);
  if (checkOut) params.append("checkOut", checkOut);
  if (subtype) params.append("subtype", subtype);
  if (sortBy) params.append("sortBy", sortBy);
  if (priceMax) params.append("priceMax", priceMax);
  if (priceMin) params.append("priceMin", priceMin);
  if (search) params.append("search", search);

  return fetchPropertyEndpoint(
    `/User/properties/available?${params.toString()}`,
    "Failed to fetch properties"
  );
};

export const Getropertiesbyweekend = async ({ categoryId } = {}) => {
  const params = new URLSearchParams();
  if (categoryId && categoryId !== "all") {
    params.append("categoryId", resolveCategoryId(categoryId));
  }
  return fetchPropertyEndpoint(
    `/User/available-this-weekend?${params.toString()}`,
    "Failed to fetch weekend properties"
  );
};

export const Getropertiesbymap = async ({ locationId, categoryId }) => {
  const params = new URLSearchParams();
  if (locationId) params.append("locationId", locationId);
  if (categoryId) params.append("categoryId", resolveCategoryId(categoryId));

  return fetchPropertyEndpoint(
    `/User/map/properties?${params.toString()}`,
    "Failed to fetch map properties"
  );
};

export const Getpropertybyid = async ({ categoryId, propertyId }) =>
  fetchPropertyEndpoint(
    `/User/property/${encodeURIComponent(resolveCategoryId(categoryId))}/${encodeURIComponent(propertyId)}`,
    "Failed to fetch property"
  );

export const Getpropertylocation = async () =>
  fetchPropertyEndpoint("/Location/get/locations", "Failed to fetch locations");

export const GetDestinations = async () =>
  fetchPropertyEndpoint("/Location/highlights", "Failed to fetch destinations");

export const GetAllreels = async () =>
  fetchPropertyEndpoint("/User/api/reels", "Failed to fetch reels");
