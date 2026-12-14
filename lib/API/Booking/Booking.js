import { BaseUrl } from "@/lib/API/Baseurl";
import { customerFetch } from "@/lib/auth";

async function requestBookingEndpoint(path, options, fallbackMessage) {
  try {
    const res = await customerFetch(`${BaseUrl}${path}`, options);
    const result = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        message: result?.message || `HTTP error ${res.status}`,
        data: result?.data,
      };
    }
    return result || { success: true };
  } catch (error) {
    return {
      success: false,
      message: error?.message || fallbackMessage,
    };
  }
}

export const Createbooking = async (data) =>
  requestBookingEndpoint(
    "/Booking/create",
    { method: "POST", body: JSON.stringify(data) },
    "Failed to create booking"
  );

export const Verifybooking = async (data) =>
  requestBookingEndpoint(
    "/Booking/verify",
    { method: "POST", body: JSON.stringify(data) },
    "Failed to verify booking"
  );

export const Writereview = async (data) =>
  requestBookingEndpoint(
    "/Booking/write-review",
    { method: "POST", body: JSON.stringify(data) },
    "Failed to submit review"
  );

export const GetBookingById = async (id) =>
  requestBookingEndpoint(
    `/Booking/${id}`,
    { method: "GET" },
    "Failed to load booking details"
  );

export const RequestCancellationAPI = async (bookingId, reason) =>
  requestBookingEndpoint(
    `/Booking/request-cancellation/${bookingId}`,
    { method: "PUT", body: JSON.stringify({ reason }) },
    "Failed to submit cancellation request"
  );

export const GetBookingCheckInPassAPI = async (bookingId) =>
  requestBookingEndpoint(
    `/Booking/${encodeURIComponent(bookingId)}/checkin-pass`,
    { method: "GET" },
    "Failed to load QR check-in pass"
  );

export const SendBookingCheckInPassAPI = async (bookingId, payload) =>
  requestBookingEndpoint(
    `/Booking/${encodeURIComponent(bookingId)}/send-checkin-pass`,
    {
      method: "POST",
      body: JSON.stringify(payload || {}),
    },
    "Failed to send QR check-in pass"
  );

