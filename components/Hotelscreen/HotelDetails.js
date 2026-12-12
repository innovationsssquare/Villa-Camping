"use client";
import React from "react";
import CustomAmenityIcon from "@/components/ui/CustomAmenityIcon";
import {
  Star,
  Users,
  Hotel,
  Bath,
  Heart,
  Trees,
  Mountain,
} from "lucide-react";
import {
  FaFilePdf,
  FaPeopleGroup,
  FaChild,
  FaUmbrellaBeach,
} from "react-icons/fa6";
import { useHotel } from "@/lib/context/HotelContext";
import Link from "next/link";
import { getPropertyRating } from "@/lib/ratingUtils";

const HotelDetails = () => {
  const hotel = useHotel();
  const { rating, reviewCount } = getPropertyRating(hotel);

  const greatForIcons = {
    "Mountain View": <Mountain className="w-4 h-4 text-gray-600" />,
    "Ideal for Families": <FaChild className="w-4 h-4 text-gray-600" />,
    "Ideal for Groups": <FaPeopleGroup className="w-4 h-4 text-gray-600" />,
    Beachfront: <FaUmbrellaBeach className="w-4 h-4 text-gray-600" />,
    "Nature Retreat": <Trees className="w-4 h-4 text-gray-600" />,
    "Romantic Getaway": <Heart className="w-4 h-4 text-gray-600" />,
  };

  const totalRoomsCount =
    hotel?.rooms?.reduce(
      (acc, r) => acc + (r?.totaltents || r?.totalRooms || 1),
      0
    ) ||
    hotel?.totalRooms ||
    hotel?.rooms?.length ||
    1;

  const totalMaxCapacity =
    hotel?.maxCapacity ||
    hotel?.rooms?.reduce(
      (acc, r) =>
        acc +
        (Number(r?.maxCapacity) || 2) *
          (r?.totaltents || r?.totalRooms || 1),
      0
    ) ||
    10;

  return (
    <div className="relative z-10 -mt-6 rounded-t-3xl bg-white pt-5 px-4 pb-3 space-y-3 w-full overflow-hidden shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
      {/* Title and Location */}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">
          {hotel?.name} {hotel?.address?.addressLine ? `- ${hotel.address.addressLine}` : ""}
        </h1>
        <div className="flex justify-between items-center mt-0.5">
          <p className="text-xs font-medium text-gray-500">
            {hotel?.address?.addressLine ? `${hotel.address.addressLine}, ` : ""}{hotel?.address?.city || "Destination"}
          </p>
          {hotel?.brochure && (
            <a
              href={hotel.brochure}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex justify-center items-center gap-1.5 text-[#1E293B] text-xs font-semibold bg-slate-50 border border-slate-200/80 hover:bg-slate-100 px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
            >
              <FaFilePdf /> View Brochure
            </a>
          )}
        </div>
      </div>

      {/* Rating and Reviews */}
      <div className="flex items-center space-x-3">
        <div className="bg-slate-50/80 border border-slate-200/70 px-2.5 py-0.5 rounded-full">
          <span className="text-xs font-semibold text-slate-800">Guest Favourite</span>
        </div>
        <div className="flex items-center space-x-1">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-sm text-gray-900">{rating}</span>
          <span className="text-gray-400 text-xs">/ 5</span>
        </div>
        <Link
          href="#reviews"
          scroll={true}
          className="text-[#1E293B] text-xs font-semibold underline underline-offset-2"
        >
          {reviewCount} Reviews
        </Link>
      </div>

      {/* Accommodation Details Badges */}
      <div className="flex items-center w-full space-x-2 text-xs">
        <div className="flex-1 flex items-center justify-center py-2 px-2 gap-1.5 rounded-xl bg-neutral-100/90 border border-neutral-200/60 font-medium text-gray-800">
          <Users className="w-3.5 h-3.5 text-[#1E293B]" />
          <span>Up to {totalMaxCapacity} Guests</span>
        </div>
        <div className="flex-1 flex items-center justify-center py-2 px-2 gap-1.5 rounded-xl bg-neutral-100/90 border border-neutral-200/60 font-medium text-gray-800">
          <Hotel className="w-3.5 h-3.5 text-[#1E293B]" />
          <span>{totalRoomsCount} Rooms</span>
        </div>
        {hotel?.baths > 0 && (
          <div className="flex-1 flex items-center justify-center py-2 px-2 gap-1.5 rounded-xl bg-neutral-100/90 border border-neutral-200/60 font-medium text-gray-800">
            <Bath className="w-3.5 h-3.5 text-[#1E293B]" />
            <span>{hotel.baths} Baths</span>
          </div>
        )}
      </div>

      {/* Great For Section */}
      {hotel?.greatFor?.length > 0 && (
        <div className="pt-1">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mr-1">Great for:</span>
            {hotel.greatFor.map((item, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-neutral-100 border border-neutral-200/70 text-gray-800 text-[11px] font-medium"
              >
                {greatForIcons[item] || null}
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Top Amenities Preview */}
      {hotel?.topamenities?.length > 0 && (
        <div className="pt-2 border-t border-neutral-100">
          <div className="grid grid-cols-4 gap-2">
            {hotel.topamenities.slice(0, 4).map((amenity, index) => (
              <div
                key={index}
                className="flex flex-col items-center justify-center p-2 rounded-xl bg-neutral-50 border border-neutral-200/70 text-center"
              >
                <CustomAmenityIcon name={amenity} className="w-5 h-5 text-[#1E293B] mb-1" />
                <span className="text-[10px] font-medium text-gray-700 truncate w-full">
                  {amenity}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default HotelDetails;
