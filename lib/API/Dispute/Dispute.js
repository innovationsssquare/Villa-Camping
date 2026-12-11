import { BaseUrl } from "@/lib/API/Baseurl";
import { customerFetch } from "@/lib/auth";

/**
 * 1. Customer creates a dispute / raises concern regarding a booking
 */
export const CreateDisputeAPI = async (payload) => {
  try {
    const res = await customerFetch(`${BaseUrl}/Dispute`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (error) {
    console.error("CreateDisputeAPI error:", error);
    return { success: false, message: error.message };
  }
};

/**
 * 2. Fetch all disputes raised by a customer
 */
export const GetCustomerDisputesAPI = async (customerId, email = "") => {
  try {
    const query = email ? `?email=${encodeURIComponent(email)}` : "";
    const res = await customerFetch(`${BaseUrl}/Dispute/customer/${customerId || "me"}${query}`, {
      method: "GET",
    });
    return await res.json();
  } catch (error) {
    console.error("GetCustomerDisputesAPI error:", error);
    return { success: false, message: error.message };
  }
};
