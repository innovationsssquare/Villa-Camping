import React, { useState } from "react";
import { Star, Check, ExternalLink } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

const filterCategories = [
  "All",
  "Amenities",
  "Stay",
  "Food",
  "Service",
  "View",
];
const sortOptions = ["Most Popular", "Most Recent"];
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Image from "next/image";

dayjs.extend(relativeTime);

const ReviewsTab = ({ Reviews }) => {
  const [activeFilter, setActiveFilter] = useState("All");
  const [activeSort, setActiveSort] = useState("Most Popular");

  const filteredReviews = Reviews.filter(
    (review) =>
      activeFilter === "All" || review.categories.includes(activeFilter)
  );

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    if (activeSort === "Most Recent") {
      return a._id - b._id; // Assuming lower ID means more recent
    }
    return b.rating - a.rating; // Most Popular by rating
  });

  return (
    <div className="p-3 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 border-l-3 border-[#1E293B] pl-2">
          Guest Reviews
        </h3>

        {/* Rating Summary */}
        <div className="text-center mb-6 ">
          <div className="flex justify-center mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className="w-6 h-6 fill-yellow-400 text-yellow-400"
              />
            ))}
          </div>
          <div className="text-xl font-semibold mb-1">
            5<span className="text-lg text-villa-text-light">/5</span>
          </div>
          <div className="bg-villa-orange/10 inline-block px-3 py-1 rounded-full mb-2">
            <span className="text-sm font-medium">Guest Favourite</span>
          </div>
          <Drawer>
            <DrawerTrigger asChild>
              <button className="text-blue-500 text-sm underline">
                ({Reviews.length} Reviews)
              </button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>All Reviews ({Reviews.length})</DrawerTitle>
              </DrawerHeader>
              <div className="px-4 pb-4 max-h-96 overflow-y-auto">
                <div className="space-y-4">
                  {Reviews.map((review) => (
                    <div
                      key={review._id}
                      className="bg-villa-grey/30 p-4 rounded-lg"
                    >
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 bg-[#1E293B] rounded-full flex items-center justify-center text-white font-medium">
                          {(review?.userId?.fullName || review?.name || review?.userName || "Guest")?.charAt(0)?.toUpperCase() || "G"}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium">{review?.name}</h4>
                            {review.isTopReview && (
                              <span className="text-xs bg-villa-green text-white px-2 py-1 rounded-full">
                                Top Review
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-villa-text-light mb-2">
                            {dayjs(review.createdAt).fromNow()}
                          </p>
                          <div className="flex items-center space-x-1 mb-2">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="text-sm font-medium">
                              {review.rating}
                            </span>
                            <span className="text-xs text-villa-text-light">
                              /5
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {review.categories.map((category) => (
                              <span
                                key={category}
                                className="px-2 py-1 bg-villa-green/20 text-villa-green rounded text-xs"
                              >
                                ✓ {category}
                              </span>
                            ))}
                          </div>
                          <p className="text-sm text-villa-text-light">
                            {review.comment}
                          </p>
                          {review.images?.length > 0 && (
                            <div className="flex gap-2 mt-3 flex-wrap">
                              {review.images.map((img, idx) => (
                                <Image
                                  unoptimized
                                  width={20}
                                  height={20}
                                  key={idx}
                                  src={img}
                                  alt="Review"
                                  className="w-20 h-20 object-cover rounded-lg border"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </div>

        {/* Filter Tags - Horizontally Scrollable */}
        <div
          className="overflow-x-auto scrollbar-hide mb-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div className="flex gap-2 min-w-max">
            {filterCategories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveFilter(category)}
                className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                  activeFilter === category
                    ? "bg-green-50 text-green-500  border border-green-500"
                    : "bg-gray-50 border border-gray-300 text-gray-500 hover:bg-villa-grey/70"
                }`}
              >
                {activeFilter === category ? "✓ " : ""}
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Sort Options */}
        <div className="flex items-center space-x-4 mb-4 text-sm">
          <span>Sort by:</span>
          {sortOptions.map((option) => (
            <button
              key={option}
              onClick={() => setActiveSort(option)}
              className={`px-3 py-1 rounded-full ${
                activeSort === option
                  ? "bg-green-50  text-green-500 border border-green-500"
                  : "bg-villa-grey border border-gray-300 text-gray-500 hover:bg-villa-grey/70"
              }`}
            >
              {activeSort === option ? "✓ " : ""}
              {option}
            </button>
          ))}
        </div>

        {/* Review Items */}
        <div className="space-y-4">
          {sortedReviews.map((review) => (
            <div key={review._id} className="bg-villa-grey/30 p-4 rounded-lg">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-[#1E293B] rounded-full flex items-center justify-center text-white font-medium">
                  {(review?.userId?.fullName || review?.name || review?.userName || "Guest")?.charAt(0)?.toUpperCase() || "G"}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-medium">{review.name}</h4>
                    {review.isTopReview && (
                      <span className="text-xs bg-green-500 text-white px-2 py-1 rounded-full">
                        Top Review
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-villa-text-light mb-2">
                    {dayjs(review.createdAt).fromNow()}
                  </p>
                  <div className="flex items-center space-x-1 mb-2">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">{review.rating}</span>
                    <span className="text-xs text-villa-text-light">/5</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {review.categories.map((category) => (
                      <span
                        key={category}
                        className="px-2 py-1 bg-green-500/20 text-villa-green rounded text-xs"
                      >
                        ✓ {category}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-villa-text-light">
                    {review.comment}
                  </p>

                  {review.images?.length > 0 && (
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {review.images.map((img, idx) => (
                        <Image
                          key={idx}
                          unoptimized
                          width={20}
                          height={20}
                          src={img}
                          alt="Review"
                          className="w-20 h-20 object-cover rounded-lg border"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ReviewsTab;
