import { BaseUrl } from "@/lib/API/Baseurl";
import { fetchCategoryPropertyById } from "../fetchCategoryPropertyById";

export const GetVillabyid = async (id) =>
  fetchCategoryPropertyById(`/Villa/get/villa/${id}`);

export const Checkvillaavailability = async ({ propertyId, checkIn, checkOut }) => {
  try {
    let result = await fetch(
      `${BaseUrl}/User/villa/check-availability?propertyId=${encodeURIComponent(
        propertyId
      )}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
        checkOut
      )}`,
      {
        method: "GET",
        headers: {
          "Content-type": "application/json",
        },
      }
    );
    result = await result.json();
    return result;
  } catch (error) {
    return { success: false, available: false, message: error.message };
  }
};
