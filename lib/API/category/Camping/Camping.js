import {
  checkCategoryAvailabilityRange,
  fetchCategoryDayDetails,
  fetchCategoryPropertyById,
} from "../fetchCategoryPropertyById";

export const GetCampingbyid = async (id) =>
  fetchCategoryPropertyById(`/Camping/get/camping/${id}`);

export const Getcampingavability = async (payload) =>
  checkCategoryAvailabilityRange(
    "/Camping/camping/check-availability-range",
    payload
  );

export const Getcampingdaydetails = async (id, date) =>
  fetchCategoryDayDetails("/Camping/day-details", id, date);
