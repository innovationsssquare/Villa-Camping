import { getBaseUrl } from "../Baseurl";
import { getStoredUser } from "../../auth";
import Cookies from "js-cookie";

const getAuthContext = () => {
  const storedUser = getStoredUser();
  const cookieToken = Cookies.get("token");
  const lsToken =
    typeof window !== "undefined" ? localStorage.getItem("thevilla_token") : null;
  const token = cookieToken || storedUser?.token || lsToken || "";
  const uid =
    storedUser?._id ||
    Cookies.get("customer_id") ||
    (typeof window !== "undefined" ? localStorage.getItem("thevilla_user_id") : null);

  return { token, uid };
};

export const MyBooking = async (id) => {
  const { token } = getAuthContext();

  try {
    let result = await fetch(`${getBaseUrl()}/Booking/customer/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { token, Authorization: `Bearer ${token}` } : {}),
      },
    });
    result = await result.json();
    return result;
  } catch (error) {
    return error.message;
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

