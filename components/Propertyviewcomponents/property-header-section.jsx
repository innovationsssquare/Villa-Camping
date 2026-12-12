"use client";

import {
  FaStar,
  FaUsers,
  FaHome,
  FaMapMarkerAlt,
  FaAward,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useVilla } from "@/lib/context/VillaContext";
import { Tent, Home, Hotel, Heart } from "lucide-react";
import CustomAmenityIcon from "@/components/ui/CustomAmenityIcon";
import { useWishlist } from "@/hooks/useWishlist";
import { getPropertyRating } from "@/lib/ratingUtils";

export default function PropertyHeaderSection() {
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const villa = useVilla();
  const { rating, reviewCount } = getPropertyRating(villa);
  const { isLiked, handleWishlist } = useWishlist({
    property: villa,
    propertyType: "villa",
  });

  const allAmenities = villa?.amenities || [];
  const displayedAmenities = showAllAmenities
    ? allAmenities
    : allAmenities.slice(0, 5);
  const remainingCount = Math.max(0, (allAmenities.length || 0) - 5);

  return (
    <div id="overview" className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-150 shadow-xs relative">
      {/* Property Title & Location */}
      <div className="mb-5">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-gray-900 mb-2.5 tracking-tight">
          {villa?.name} {villa?.address?.addressLine ? `- ${villa.address.addressLine}` : ""}
        </h1>
        <div className="flex items-center gap-2 text-gray-600">
          <FaMapMarkerAlt className="w-4 h-4 text-[#1E293B] flex-shrink-0" />
          <span className="text-sm font-medium text-gray-700">
            {villa?.address?.area ? `${villa.address.area}, ` : ""}{villa?.address?.city || "Destination"}
          </span>
        </div>
      </div>

      {/* Rating & Reviews + Wishlist Action */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div className="flex items-center gap-4 flex-wrap">
          <Badge
            variant="secondary"
            className="bg-slate-100 text-[#1E293B] border border-slate-200 px-3.5 py-1.5 rounded-full font-semibold shadow-xs"
          >
            <FaAward className="w-4 h-4 mr-1.5 text-[#1E293B]" />
            Like a 5⭐ Hotel
          </Badge>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1 rounded-full border border-neutral-200/80">
              <FaStar className="w-4 h-4 text-amber-400" />
              <span className="font-semibold text-base text-gray-900">
                {rating}
              </span>
              <span className="text-gray-400 text-xs">/5</span>
            </div>
            <Button
              variant="link"
              className="text-gray-700 hover:text-[#1E293B] p-0 h-auto font-medium text-sm transition-colors underline-offset-4 hover:underline"
            >
              {reviewCount} Verified Reviews
            </Button>
          </div>
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlist}
          className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-all cursor-pointer active:scale-95 shadow-2xs ${
            isLiked
              ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
              : "bg-white border-neutral-200/80 text-gray-700 hover:bg-neutral-50 hover:text-red-500"
          }`}
          aria-label={isLiked ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isLiked ? "fill-red-500 text-red-500" : "text-gray-600"
            }`}
          />
          <span>{isLiked ? "Saved" : "Save"}</span>
        </button>
      </div>

      {/* Property Details Badges */}
      <div className="flex flex-wrap items-center gap-2.5 mb-6">
        <Badge
          variant="secondary"
          className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
        >
          <FaUsers className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
          Up to {villa?.maxCapacity || 10} Guests
        </Badge>
        {villa?.tents && villa.tents.length > 0 ? (
          <Badge
            variant="secondary"
            className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
          >
            <Tent className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {villa.tents.length} {villa.tents.length === 1 ? "Tent Type" : "Tent Types"} ({villa.tents.reduce((s, t) => s + (t.totaltents || 1), 0)} Total Tents)
          </Badge>
        ) : villa?.cottages && villa.cottages.length > 0 ? (
          <Badge
            variant="secondary"
            className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
          >
            <Home className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {villa.cottages.length} {villa.cottages.length === 1 ? "Cottage Type" : "Cottage Types"} ({villa.cottages.reduce((s, c) => s + (c.totaltents || c.totalCottages || 1), 0)} Total Cottages)
          </Badge>
        ) : villa?.rooms && villa.rooms.length > 0 ? (
          <Badge
            variant="secondary"
            className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
          >
            <Hotel className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {villa.rooms.length} {villa.rooms.length === 1 ? "Room Type" : "Room Types"} ({villa.rooms.reduce((s, r) => s + (r.totaltents || r.totalRooms || 1), 0)} Total Rooms)
          </Badge>
        ) : villa?.bhkType ? (
          <Badge
            variant="secondary"
            className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
          >
            <FaHome className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {villa.bhkType}
          </Badge>
        ) : null}
        {villa?.topamenities?.slice(0, 3).map((amenity, index) => (
          <Badge
            key={index}
            variant="secondary"
            className="bg-neutral-100/90 text-gray-800 border border-neutral-200/60 px-4 py-2 rounded-full font-medium"
          >
            <CustomAmenityIcon name={amenity} className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {amenity}
          </Badge>
        ))}
      </div>

      {/* Premium Amenities Preview */}
      <div className="flex flex-wrap items-center gap-2.5 w-full pt-4 border-t border-neutral-100">
        {displayedAmenities.map((amenity, index) => (
          <Badge
            key={index}
            variant="outline"
            className="bg-neutral-50 border border-neutral-200/80 text-gray-800 px-3.5 py-2 rounded-xl hover:border-slate-300 hover:bg-slate-100 transition-all font-normal text-xs"
          >
            <CustomAmenityIcon name={amenity} className="w-3.5 h-3.5 mr-2 text-[#1E293B]" />
            {amenity}
          </Badge>
        ))}
        {remainingCount > 0 && (
          <Button
            variant="link"
            className="text-[#1E293B] hover:text-[#0F172A] p-0 h-auto font-semibold text-sm transition-colors ml-2"
            onClick={() => setShowAllAmenities(!showAllAmenities)}
          >
            {showAllAmenities
              ? "Show Less"
              : `+${remainingCount} More Amenities`}
          </Button>
        )}
      </div>
    </div>
  );
}
