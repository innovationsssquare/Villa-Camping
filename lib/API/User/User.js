import { getBaseUrl } from "../Baseurl";
import { clearCustomerAuth, getCustomerToken, getStoredUser } from "../../auth";
import Cookies from "js-cookie";

const getAuthContext = () => {
  const storedUser = getStoredUser();
  const token = getCustomerToken() || "";
  const uid =
    storedUser?._id ||
    Cookies.get("customer_id") ||
    (typeof window !== "undefined" ? localStorage.getItem("thevilla_user_id") : null);

  return { token, uid };
};

export const MyBooking = async (id) => {
  const { token } = getAuthContext();
  if (!token) {
    return { success: false, error: true, message: "Authentication required", data: [] };
  }

  try {
    const res = await fetch(`${getBaseUrl()}/Booking/customer/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        token,
        Authorization: `Bearer ${token}`,
      },
    });
    const result = await res.json().catch(() => ({}));
    if (res.status === 401) {
      clearCustomerAuth({ dispatchEvent: true });
    }
    return result;
  } catch (error) {
    return { success: false, error: true, message: error.message };
  }
};

export const Mywishlist = async (userId) => {
  const { token, uid: storedUid } = getAuthContext();
  const uid = userId || storedUid;

  try {
    const baseUrl = getBaseUrl();
    const url = uid
      ? `${baseUrl}/Wishlist/wishlist?userId=${encodeURIComponent(uid)}`
      : `${baseUrl}/Wishlist/wishlist`;

    let result = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { token, Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await result.json();
    if (!result.ok) {
      return {
        success: false,
        data: [],
        message: data?.message || `Failed to load wishlist (${result.status})`,
      };
    }
    return data;
  } catch (error) {
    return { success: false, data: [], message: error.message };
  }
};

