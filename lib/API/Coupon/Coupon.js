import { BaseUrl } from "@/lib/API/Baseurl";
import { getCustomerAuthHeaders } from "@/lib/auth";

export const Applycoupon = async (data) => {
  try {
    const res = await fetch(`${BaseUrl}/Coupon/ApplyCoupon`, {
      method: "POST",
      headers: getCustomerAuthHeaders(),
      body: JSON.stringify(data),
    });
    const result = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        message: result?.message || `Coupon validation failed (${res.status})`,
      };
    }
    return result;
  } catch (error) {
    return { success: false, message: error?.message || "Failed to apply coupon" };
  }
};

export const Getallcouponbypropertyid = async (id) => {
  try {
    const res = await fetch(`${BaseUrl}/Coupon/property/${encodeURIComponent(id)}`, {
      method: "GET",
      headers: getCustomerAuthHeaders(),
    });
    const result = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        data: [],
        message: result?.message || `Failed to fetch coupons (${res.status})`,
      };
    }
    return result;
  } catch (error) {
    return { success: false, data: [], message: error?.message || "Failed to fetch coupons" };
  }
};
