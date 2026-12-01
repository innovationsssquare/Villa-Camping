import { BaseUrl } from "@/lib/API/Baseurl";
import { fetchCategoryPropertyById } from "../fetchCategoryPropertyById";

export const GetCampingbyid = async (id) =>
  fetchCategoryPropertyById(`/Camping/get/camping/${id}`);

export const Getcampingavability = async (payload) => {
  try {
    let result = await fetch(
      `${BaseUrl}/Camping/camping/check-availability-range`,
      {
        method: "POST",
        body: JSON.stringify(payload),

        headers: {
          "content-type": "application/json",
        },
      }
    );
    result = await result.json();
    console.log(result)
    return result;
  } catch (error) {
    return error.message;
  }
};

export const Getcampingdaydetails = async (id, date) => {
  try {
    const params = new URLSearchParams();
    if (date) params.append("date", date);
    let result = await fetch(
      `${BaseUrl}/Camping/day-details/${id}?${params.toString()}`,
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
