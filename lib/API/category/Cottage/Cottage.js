import {
  checkCategoryAvailabilityRange,
  fetchCategoryDayDetails,
  fetchCategoryPropertyById,
} from "../fetchCategoryPropertyById";

export const GetCottagebyid = async (id) =>
  fetchCategoryPropertyById(`/Cottage/get/cottage/${id}`);

export const Getcottageavability = async (payload) =>
  checkCategoryAvailabilityRange(
    "/Cottage/cottage/check-availability-range",
    payload
  );

export const Getcottagedaydetails = async (id, date) =>
  fetchCategoryDayDetails("/Cottage/day-details", id, date);
