import { BaseUrl } from "@/lib/API/Baseurl";
import { fetchCategoryPropertyById } from "../fetchCategoryPropertyById";

export const GetHotelbyid = async (id) =>
  fetchCategoryPropertyById(`/Hotel/get/hotel/${id}`);

export const Gethotelavability = async (payload) => {
  try {
    let result = await fetch(
      `${BaseUrl}/Hotel/check-availability-range`,
      {
        method: "POST",
        body: JSON.stringify(payload),

        headers: {
          "content-type": "application/json",
        },
      }
    );
    result = await result.json();
    return result;
  } catch (error) {
    return error.message;
  }
};

export const Gethoteldaydetails = async (id, date) => {
  try {
    const params = new URLSearchParams();
    if (date) params.append("date", date);
    let result = await fetch(
      `${BaseUrl}/Hotel/day-details/${id}?${params.toString()}`,
      {
        method: "GET",
        headers: {
          "content-type": "application/json",
        },
      }
    );
    result = await result.json();
    return result;
  } catch (error) {
    return error.message;
  }
};
