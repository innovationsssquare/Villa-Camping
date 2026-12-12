"use client";

import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Bed,
  HouseWifi,
  Tent,
  House,
  Sparkles,
} from "lucide-react";
import { fetchAllCategories } from "@/Redux/Slices/categorySlice";
import {
  setSelectedCategory,
  setSelectedCategoryname,
} from "@/Redux/Slices/bookingSlice";

const getCategoryIcon = (slug, isActive) => {
  const iconClass = `h-3.5 w-3.5 transition-colors ${isActive ? "text-white" : "text-[#1E293B]"
    }`;

  switch (slug?.toLowerCase()) {
    case "villa":
      return <HouseWifi className={iconClass} />;
    case "camping":
      return <Tent className={iconClass} />;
    case "cottage":
      return <House className={iconClass} />;
    case "hotel":
      return <Bed className={iconClass} />;
    default:
      return <Sparkles className={iconClass} />;
  }
};

export const FilterChips = ({
  selectedType,
  onTypeSelect,
  onFilterSelect,
  className = "px-2 py-2",
}) => {
  const dispatch = useDispatch();

  const { categories = [], loading, isLoaded } = useSelector(
    (state) => state.category
  );

  const { selectedCategoryId, selectedCategoryName } = useSelector(
    (state) => state.booking
  );

  useEffect(() => {
    if (!isLoaded && !loading) {
      dispatch(fetchAllCategories());
    }
  }, [isLoaded, loading, dispatch]);

  const handleAllClick = () => {
    dispatch(setSelectedCategory(null));
    dispatch(setSelectedCategoryname(null));
    onTypeSelect?.("all");
    onFilterSelect?.(null);
  };

  const handleCategoryClick = (category) => {
    const typeKey = (category.slug || category.name).toLowerCase();
    const isCurrentActive =
      selectedType !== undefined
        ? selectedType === typeKey
        : selectedCategoryId === category._id;

    const nextType = isCurrentActive ? "all" : typeKey;
    const nextId = isCurrentActive ? null : category._id;
    const nextName = isCurrentActive ? null : category.name;

    dispatch(setSelectedCategory(nextId));
    dispatch(setSelectedCategoryname(nextName));

    if (onTypeSelect) {
      onTypeSelect(nextType);
    }
    if (onFilterSelect) {
      onFilterSelect(nextId, category);
    }
  };

  if (loading || !categories.length) return null;

  const isAllActive =
    selectedType !== undefined
      ? selectedType === "all"
      : !selectedCategoryId && !selectedCategoryName;

  return (
    <div className={className}>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1">
        {/* All Stays Pill */}
        <button
          type="button"
          onClick={handleAllClick}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${isAllActive
            ? "bg-gradient-to-r from-[#1E293B] to-[#0F172A] text-white shadow-xs scale-[1.02]"
            : "bg-white text-neutral-700 border border-neutral-200/90 hover:border-[#1E293B]/40 hover:bg-neutral-50 shadow-xs"
            }`}
        >
          <Sparkles className={`h-3.5 w-3.5 ${isAllActive ? "text-white" : "text-[#1E293B]"}`} />
          <span>All Stays</span>
        </button>

        {/* Dynamic Category Pills */}
        {categories.map((category) => {
          const typeKey = (category.slug || category.name).toLowerCase();
          const isActive =
            selectedType !== undefined
              ? selectedType === typeKey
              : selectedCategoryId === category._id ||
              (selectedCategoryName &&
                selectedCategoryName.toLowerCase().startsWith(category.name.toLowerCase().slice(0, 4)));

          return (
            <button
              key={category._id}
              type="button"
              onClick={() => handleCategoryClick(category)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${isActive
                ? "bg-gradient-to-r from-[#1E293B] to-[#0F172A] text-white shadow-xs scale-[1.02]"
                : "bg-white text-neutral-700 border border-neutral-200/90 hover:border-[#1E293B]/40 hover:bg-neutral-50 shadow-xs"
                }`}
            >
              {getCategoryIcon(category.slug || category.name, isActive)}
              <span>{category.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

