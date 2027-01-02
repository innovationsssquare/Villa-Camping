"use client";

import React, { useMemo, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import {
  SlidersHorizontal,
  HouseWifi,
  Tent,
  House,
  Bed,
  Check,
  RotateCcw,
} from "lucide-react";

import {
  PROPERTY_TYPES_BY_SLUG,
  POOL_FILTER_OPTIONS,
  VILLA_POOL_TYPE_OPTIONS,
  SUBTYPE_HEADINGS,
} from "@/lib/propertyTypes";

const DEFAULT_PRICE_RANGE = [1000, 60000];

const PROPERTY_TYPES = [
  { id: "villa", label: "Villa", icon: HouseWifi },
  { id: "camping", label: "Camping", icon: Tent },
  { id: "cottage", label: "Cottage", icon: House },
  { id: "hotel", label: "Hotel", icon: Bed },
];

// Uses shared canonical definitions from lib/propertyTypes.js
const SUBTYPE_CONFIG = {
  villa: { heading: SUBTYPE_HEADINGS.villa, options: PROPERTY_TYPES_BY_SLUG.villa },
  camping: { heading: SUBTYPE_HEADINGS.camping, options: PROPERTY_TYPES_BY_SLUG.camping },
  cottage: { heading: SUBTYPE_HEADINGS.cottage, options: PROPERTY_TYPES_BY_SLUG.cottage },
  hotel: { heading: SUBTYPE_HEADINGS.hotel, options: PROPERTY_TYPES_BY_SLUG.hotel },
};

const AMENITIES_BY_TYPE = {
  villa: [
    "Swimming Pool",
    "Garden / Lawn",
    "Free Parking",
    "Wi-Fi",
    "Power Backup",
    "AC Rooms",
    "Kitchen / Chef",
    "Pet Friendly",
    "Mountain View",
    "Caretaker",
    "BBQ Grill",
    "Music System",
  ],
  camping: [
    "Bonfire",
    "BBQ Grill",
    "Lake View",
    "Live Music",
    "Meals Included",
    "Washrooms",
    "Free Parking",
    "Power Backup",
    "Pet Friendly",
    "Indoor Games",
    "Stargazing",
  ],
  cottage: [
    "Garden / Lawn",
    "Private Balcony",
    "Mountain View",
    "Wi-Fi",
    "AC Rooms",
    "Kitchen / Chef",
    "Meals Included",
    "Free Parking",
    "Bonfire",
    "Pet Friendly",
    "Power Backup",
  ],
  hotel: [
    "Swimming Pool",
    "Wi-Fi",
    "AC Rooms",
    "Free Parking",
    "Restaurant",
    "Room Service",
    "Breakfast Included",
    "Power Backup",
    "Gym",
    "Spa",
    "Lift",
    "Conference Room",
  ],
  default: [
    "Swimming Pool",
    "Wi-Fi",
    "Free Parking",
    "AC Rooms",
    "Pet Friendly",
    "Power Backup",
    "Meals Included",
    "Mountain View",
    "Bonfire",
    "BBQ Grill",
    "Garden / Lawn",
    "Caretaker",
  ],
};

const GUEST_OPTIONS = [
  { id: "any", label: "Any" },
  { id: "2", label: "2+" },
  { id: "4", label: "4+" },
  { id: "6", label: "6+" },
  { id: "10", label: "10+" },
  { id: "15", label: "15+" },
];

export const FilterDrawer = ({
  isOpen,
  onOpenChange,
  side = "bottom",
  onApply,
  activeType = "all",
  initialFilters = null,
}) => {
  const normalizedActive = String(activeType || "all").toLowerCase();
  const initialTypes =
    initialFilters?.selectedTypes?.length > 0
      ? initialFilters.selectedTypes
      : normalizedActive !== "all" && SUBTYPE_CONFIG[normalizedActive]
        ? [normalizedActive]
        : [];

  const [priceRange, setPriceRange] = useState(
    initialFilters?.priceRange?.length === 2
      ? initialFilters.priceRange
      : DEFAULT_PRICE_RANGE
  );
  const [selectedTypes, setSelectedTypes] = useState(initialTypes);
  const [selectedSubtypes, setSelectedSubtypes] = useState(
    Array.isArray(initialFilters?.selectedSubtypes)
      ? initialFilters.selectedSubtypes
      : []
  );
  const [selectedAmenities, setSelectedAmenities] = useState(
    Array.isArray(initialFilters?.selectedAmenities)
      ? initialFilters.selectedAmenities
      : []
  );
  const [selectedGuests, setSelectedGuests] = useState(
    initialFilters?.selectedGuests || "any"
  );
  const [poolFilter, setPoolFilter] = useState(
    initialFilters?.poolFilter || "all"
  );
  const [poolType, setPoolType] = useState(initialFilters?.poolType || null);

  const toggleType = (type) => {
    setSelectedTypes((prev) => {
      const next = prev.includes(type)
        ? prev.filter((t) => t !== type)
        : [...prev, type];

      // Drop subtypes that no longer belong to any selected property type
      const allowedSubtypes = new Set(
        next.flatMap((t) => (SUBTYPE_CONFIG[t]?.options || []).map((o) => o.value))
      );
      setSelectedSubtypes((curr) =>
        next.length === 0 ? [] : curr.filter((s) => allowedSubtypes.has(s))
      );
      if (!next.includes("villa")) {
        setPoolFilter("all");
        setPoolType(null);
      }

      return next;
    });
  };

  const toggleSubtype = (subtype) => {
    setSelectedSubtypes((prev) =>
      prev.includes(subtype)
        ? prev.filter((s) => s !== subtype)
        : [...prev, subtype]
    );
  };

  const toggleAmenity = (amenity) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity]
    );
  };

  const clearAllFilters = () => {
    setPriceRange(DEFAULT_PRICE_RANGE);
    setSelectedTypes([]);
    setSelectedSubtypes([]);
    setSelectedAmenities([]);
    setSelectedGuests("any");
    setPoolFilter("all");
    setPoolType(null);
  };

  const applyFilters = () => {
    onApply?.({
      priceRange,
      selectedTypes,
      selectedSubtypes,
      selectedAmenities,
      selectedGuests,
      poolFilter: selectedTypes.includes("villa") ? poolFilter : "all",
      poolType:
        selectedTypes.includes("villa") && poolFilter === "with-pool"
          ? poolType
          : null,
      // Keep backward compatibility with legacy callers expecting selectedRooms
      selectedRooms: "any",
    });
    onOpenChange(false);
  };

  const activeSubtypeSections = useMemo(() => {
    if (selectedTypes.length === 0) return [];
    return selectedTypes
      .map((typeId) => {
        const cfg = SUBTYPE_CONFIG[typeId];
        if (!cfg) return null;
        return {
          typeId,
          heading:
            selectedTypes.length > 1
              ? `${cfg.heading} (${PROPERTY_TYPES.find((p) => p.id === typeId)?.label || typeId})`
              : cfg.heading,
          options: cfg.options,
        };
      })
      .filter(Boolean);
  }, [selectedTypes]);

  const visibleAmenities = useMemo(() => {
    if (selectedTypes.length === 1) {
      return AMENITIES_BY_TYPE[selectedTypes[0]] || AMENITIES_BY_TYPE.default;
    }
    if (selectedTypes.length > 1) {
      const merged = new Set();
      selectedTypes.forEach((t) => {
        (AMENITIES_BY_TYPE[t] || []).forEach((a) => merged.add(a));
      });
      return Array.from(merged);
    }
    return AMENITIES_BY_TYPE.default;
  }, [selectedTypes]);

  function formatRupee(amount) {
    if (amount == null || Number.isNaN(Number(amount))) return "₹0";
    const num = Number(amount);
    const formatted = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(num);
    return num >= 60000 ? `₹${formatted}+` : `₹${formatted}`;
  }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        className={
          side === "bottom"
            ? "h-[88vh] sm:h-[85vh] rounded-t-3xl border-none p-0 bg-white flex flex-col overflow-hidden"
            : "w-full sm:max-w-md h-full max-h-screen border-none p-0 bg-white flex flex-col overflow-hidden"
        }
      >
        <div className="flex flex-col h-full max-h-full bg-white overflow-hidden">
          {/* 1. Header */}
          <SheetHeader className="px-6 py-4 border-b border-neutral-200/90 shrink-0 bg-white z-10">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-left flex items-center gap-2 text-base md:text-lg font-semibold text-neutral-900">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[#1E293B]">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <span>Filters</span>
              </SheetTitle>

              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-neutral-500 hover:text-[#1E293B] flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear All</span>
              </button>
            </div>
          </SheetHeader>

          {/* 2. Scrollable Filter Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6 overscroll-contain">
            {/* Price Range */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm text-neutral-900">
                  Price Range (per night)
                </h3>
                <span className="text-xs font-semibold text-[#1E293B] bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                  {formatRupee(priceRange[0])} - {formatRupee(priceRange[1])}
                </span>
              </div>

              <div className="px-2 py-4">
                <Slider
                  min={1000}
                  max={60000}
                  step={1000}
                  value={priceRange}
                  onValueChange={setPriceRange}
                  className="w-full"
                />
                <div className="flex items-center justify-between text-xs text-neutral-400 font-medium mt-2">
                  <span>₹1,000</span>
                  <span>₹30,000</span>
                  <span>₹60,000+</span>
                </div>
              </div>
            </div>

            <Separator className="bg-neutral-150" />

            {/* Property Types */}
            <div>
              <h3 className="font-semibold text-sm text-neutral-900 mb-3">
                Property Type
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {PROPERTY_TYPES.map((type) => {
                  const Icon = type.icon;
                  const isSelected = selectedTypes.includes(type.id);

                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => toggleType(type.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex items-center gap-3 relative ${
                        isSelected
                          ? "border-[#1E293B] bg-slate-50 text-neutral-900 shadow-xs"
                          : "border-neutral-200/90 hover:border-neutral-300 bg-white text-neutral-700"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-[#1E293B] text-white"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <span className="font-semibold text-sm flex-1 truncate">
                        {type.label}
                      </span>

                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-[#1E293B] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Subtype Filter (BHK / Tent Type / Cottage Type / Room Type) */}
            {activeSubtypeSections.length > 0 ? (
              <>
                <Separator className="bg-neutral-150" />
                <div className="space-y-4">
                  {activeSubtypeSections.map((section) => (
                    <div key={section.typeId}>
                      <h3 className="font-semibold text-sm text-neutral-900 mb-3">
                        {section.heading}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {section.options.map((option) => {
                          const isSelected = selectedSubtypes.includes(option.value);
                          return (
                            <button
                              key={`${section.typeId}-${option.value}`}
                              type="button"
                              onClick={() => toggleSubtype(option.value)}
                              className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                                isSelected
                                  ? "bg-[#1E293B] text-white shadow-xs"
                                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80"
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              <span>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <Separator className="bg-neutral-150" />
                <p className="text-xs text-neutral-500 bg-neutral-50 border border-neutral-200/70 rounded-xl px-3.5 py-2.5">
                  Select a <strong>Property Type</strong> above to filter by Villa BHK, Tent Type, Cottage Type, or Hotel Room Type.
                </p>
              </>
            )}

            {/* Villa Pool Filter */}
            {selectedTypes.includes("villa") && (
              <>
                <Separator className="bg-neutral-150" />
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-sm text-neutral-900 mb-3">
                      Pool Availability
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {POOL_FILTER_OPTIONS.map((opt) => {
                        const isSelected = poolFilter === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setPoolFilter(opt.value);
                              if (opt.value !== "with-pool") setPoolType(null);
                            }}
                            className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                              isSelected
                                ? "bg-[#1E293B] text-white shadow-xs"
                                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {poolFilter === "with-pool" && (
                    <div>
                      <h4 className="font-semibold text-xs text-neutral-700 uppercase tracking-wider mb-2.5">
                        Pool Type
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {VILLA_POOL_TYPE_OPTIONS.map((opt) => {
                          const isSelected = poolType === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setPoolType(isSelected ? null : opt.value)
                              }
                              className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                                isSelected
                                  ? "bg-[#1E293B] text-white shadow-xs"
                                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80"
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <Separator className="bg-neutral-150" />

            {/* Universal Guests / Group Size */}
            <div>
              <h3 className="font-semibold text-sm text-neutral-900 mb-3">
                Guests Capacity
              </h3>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {GUEST_OPTIONS.map((g) => {
                  const isSelected = selectedGuests === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGuests(g.id)}
                      className={`h-9 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? "bg-[#1E293B] text-white shadow-xs"
                          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80"
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Separator className="bg-neutral-150" />

            {/* Amenities (tailored to selected property type) */}
            <div>
              <h3 className="font-semibold text-sm text-neutral-900 mb-3">
                {selectedTypes.length === 1
                  ? `${PROPERTY_TYPES.find((p) => p.id === selectedTypes[0])?.label} Amenities`
                  : "Popular Amenities"}
              </h3>
              <div className="flex flex-wrap gap-2">
                {visibleAmenities.map((amenity) => {
                  const isSelected = selectedAmenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleAmenity(amenity)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-slate-100 border border-[#1E293B] text-[#1E293B] shadow-xs"
                          : "bg-neutral-50 border border-neutral-200/80 text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                      <span>{amenity}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Sticky Footer */}
          <div className="p-4 border-t border-neutral-200/90 bg-white/98 backdrop-blur-md shrink-0 z-10">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                className="flex-1 h-11 rounded-xl text-neutral-700 border-neutral-200 font-semibold hover:bg-neutral-100 cursor-pointer"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] text-white font-semibold shadow-xs hover:shadow-md cursor-pointer"
                onClick={applyFilters}
              >
                Show Results
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
