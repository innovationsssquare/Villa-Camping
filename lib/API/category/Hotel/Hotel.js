import {
  checkCategoryAvailabilityRange,
  fetchCategoryDayDetails,
  fetchCategoryPropertyById,
} from "../fetchCategoryPropertyById";

export const GetHotelbyid = async (id) =>
  fetchCategoryPropertyById(`/Hotel/get/hotel/${id}`);

export const Gethotelavability = async (payload) =>
  checkCategoryAvailabilityRange("/Hotel/check-availability-range", payload);

export const Gethoteldaydetails = async (id, date) =>
  fetchCategoryDayDetails("/Hotel/day-details", id, date);
