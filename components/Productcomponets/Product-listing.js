"use client";

import { useEffect, useMemo, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Star,
  SlidersHorizontal,
  X,
  PanelLeftClose,
  RotateCcw,
  MapPin,
  ArrowUpDown,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Filter,
  Check,
} from "lucide-react";
import { FaMapMarkedAlt } from "react-icons/fa";
import { useRouter, useSearchParams } from "next/navigation";
import { addToast } from "@heroui/react";
import {
  addPriceRange,
  removePriceRange,
  setRating,
  setSearchQuery,
  setSortBy,
  clearAllFilters,
  setPriceMin,
  setPriceMax,
  setPropertyType,
  clearPropertyType,
  setPoolFilter,
  setPoolType,
  clearPoolFilters,
  setCurrentPage,
} from "@/Redux/Slices/propertyFilterSlice";
import { fetchAllProperties, fetchPropertylocation } from "@/Redux/Slices/propertiesSlice";
import {
  setSelectedCategory,
  setSelectedCategoryname,
  setCheckin,
  setCheckout,
  setSelectedGuest,
} from "@/Redux/Slices/bookingSlice";
import { fetchAllCategories } from "@/Redux/Slices/categorySlice";
import { SortDrawer } from "./SortDrawer";
import PropertyCardnew from "../Availableweekend/PropertyCard";
import PropertyCardSkeletonnew from "../Availableweekend/PropertyCardSkeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import {
  KNOWN_CATEGORY_IDS,
  matchCategory,
  normalizeCategoryStem,
} from "@/lib/categoryUtils";
import { LONAVALA_PRICE_PRESETS } from "@/lib/lonavalaSeo";
import {
  PROPERTY_TYPES_BY_SLUG,
  POOL_FILTER_OPTIONS,
  VILLA_POOL_TYPE_OPTIONS,
  SUBTYPE_HEADINGS,
} from "@/lib/propertyTypes";

export { PROPERTY_TYPES_BY_SLUG };

const PRICE_RANGE_OPTIONS = LONAVALA_PRICE_PRESETS;

const SORT_OPTIONS = [
  { id: "popular", label: "Most Popular" },
  { id: "low-high", label: "Price: Low → High" },
  { id: "high-low", label: "Price: High → Low" },
  { id: "rating", label: "Top Rated" },
];

export default function PropertyFilterListing({
  categorySlug,
  initialSearch,
  initialPriceMin,
  initialPriceMax,
  initialPriceRangeId,
  headingTitle,
  headingSubtitle,
  seoBadge,
  hideHeaderBanner = false,
  resetFiltersOnPreset = true,
}) {
  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [showFloatingBar, setShowFloatingBar] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();
  const { isVisible: isNavVisible } = useScrollDirection();

  // Butter-smooth scroll tracking with hysteresis to prevent edge jitter
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY;
          setShowFloatingBar((prev) => {
            if (!prev && currentY > 80) return true;
            if (prev && currentY < 40) return false;
            return prev;
          });
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const {
    selectedPriceRanges,
    selectedPropertyTypes,
    poolFilter,
    poolType,
    searchQuery,
    sortBy,
    currentPage,
    priceMin,
    priceMax,
  } = useSelector((state) => state.propertyFilter);

  const searchParams = useSearchParams();
  const paramCheckin = searchParams?.get("checkin") || searchParams?.get("checkIn");
  const paramCheckout = searchParams?.get("checkout") || searchParams?.get("checkOut");
  const paramAdults = searchParams?.get("adults");
  const paramChildren = searchParams?.get("children");
  const paramSearch = searchParams?.get("search");
  const paramLocation = searchParams?.get("location");
  const paramLocationId = searchParams?.get("locationId");
  const paramMinPrice = searchParams?.get("minPrice");
  const paramMaxPrice = searchParams?.get("maxPrice");
  const [selectedLocationFilter, setSelectedLocationFilter] = useState(
    paramLocationId || paramLocation || "all"
  );

  const hasRouteDefaults =
    initialSearch !== undefined ||
    initialPriceMin !== undefined ||
    initialPriceMax !== undefined ||
    initialPriceRangeId !== undefined ||
    paramSearch !== null ||
    paramMinPrice !== null ||
    paramMaxPrice !== null;

  const routePresetKey = `${categorySlug || ""}|${initialSearch ?? ""}|${
    initialPriceMin ?? ""
  }|${initialPriceMax ?? ""}|${initialPriceRangeId ?? ""}|${paramSearch ?? ""}|${
    paramMinPrice ?? ""
  }|${paramMaxPrice ?? ""}`;
  const [syncedRouteKey, setSyncedRouteKey] = useState(null);
  const appliedPresetRef = useMemo(() => ({ key: null }), []);
  const isRoutePresetReady = !hasRouteDefaults || syncedRouteKey === routePresetKey;

  useEffect(() => {
    if (!hasRouteDefaults) return;
    if (appliedPresetRef.key === routePresetKey) return;

    appliedPresetRef.key = routePresetKey;

    if (resetFiltersOnPreset && initialSearch !== undefined) {
      dispatch(clearAllFilters());
      dispatch(clearPropertyType());
    }

    const resolvedSearch = paramSearch !== null ? paramSearch : initialSearch;
    const resolvedMin =
      paramMinPrice !== null &&
      paramMinPrice !== "" &&
      !Number.isNaN(Number(paramMinPrice))
        ? Number(paramMinPrice)
        : initialPriceMin;
    const resolvedMax =
      paramMaxPrice !== null &&
      paramMaxPrice !== "" &&
      !Number.isNaN(Number(paramMaxPrice))
        ? Number(paramMaxPrice)
        : initialPriceMax;

    if (resolvedSearch !== undefined) {
      dispatch(setSearchQuery(resolvedSearch || ""));
    }
    if (resolvedMin !== undefined) {
      dispatch(setPriceMin(resolvedMin));
    }
    if (resolvedMax !== undefined) {
      dispatch(setPriceMax(resolvedMax));
    }
    if (initialPriceRangeId && paramMinPrice === null && paramMaxPrice === null) {
      const matchedPreset = PRICE_RANGE_OPTIONS.find(
        (r) => r.id === initialPriceRangeId
      );
      if (matchedPreset && matchedPreset.id !== "all") {
        dispatch(addPriceRange(matchedPreset.id));
      }
    }
    dispatch(setCurrentPage(1));
    setSyncedRouteKey(routePresetKey);

    return () => {
      appliedPresetRef.key = null;
      if (resetFiltersOnPreset && initialSearch !== undefined) {
        dispatch(clearAllFilters());
        dispatch(clearPropertyType());
      }
    };
  }, [
    hasRouteDefaults,
    routePresetKey,
    appliedPresetRef,
    resetFiltersOnPreset,
    initialSearch,
    initialPriceMin,
    initialPriceMax,
    initialPriceRangeId,
    paramSearch,
    paramMinPrice,
    paramMaxPrice,
    dispatch,
  ]);

  const { categories, isLoaded: categoriesLoaded, loading: categoriesLoading } = useSelector((state) => state.category);
  const { selectedCategoryId, selectedCategoryName, checkin, checkout } =
    useSelector((state) => state.booking);
  const { dataloading, data, pagination, locationData } = useSelector(
    (state) => state.properties
  );

  // Ensure locations are loaded for location filter dropdown
  useEffect(() => {
    if (!locationData?.length) {
      dispatch(fetchPropertylocation());
    }
  }, [locationData?.length, dispatch]);

  useEffect(() => {
    if (paramLocationId) setSelectedLocationFilter(paramLocationId);
    else if (paramLocation) setSelectedLocationFilter(paramLocation);
  }, [paramLocationId, paramLocation]);

  const buildMapViewHref = () => {
    const params = new URLSearchParams();
    if (selectedLocationFilter && selectedLocationFilter !== "all") {
      const match = locationData?.find(
        (l) =>
          l._id === selectedLocationFilter ||
          l.name?.toLowerCase() === String(selectedLocationFilter).toLowerCase()
      );
      if (match) {
        params.set("location", match.name);
        params.set("locationId", match._id);
      } else {
        params.set("location", String(selectedLocationFilter));
      }
    }
    if (categorySlug && categorySlug !== "all") {
      params.set("type", categorySlug.toLowerCase());
    }
    const qs = params.toString();
    return `/search-your-gateway${qs ? `?${qs}` : ""}`;
  };

  // 1. Ensure categories are loaded once
  useEffect(() => {
    if (!categoriesLoaded && !categoriesLoading) {
      dispatch(fetchAllCategories());
    }
  }, [categoriesLoaded, categoriesLoading, dispatch]);

  // 2. Sync URL search params (dates and guests) into Redux
  useEffect(() => {
    if (paramCheckin) dispatch(setCheckin(paramCheckin));
    if (paramCheckout) dispatch(setCheckout(paramCheckout));
    if (paramAdults || paramChildren) {
      dispatch(
        setSelectedGuest({
          adults: Number(paramAdults) || 1,
          childrenn: Number(paramChildren) || 0,
        })
      );
    }
  }, [paramCheckin, paramCheckout, paramAdults, paramChildren, dispatch]);

  // 3. Sync categorySlug parameter with Redux category state
  useEffect(() => {
    if (categorySlug && categories?.length > 0) {
      const matchedCategory = matchCategory(categorySlug, categories);
      if (matchedCategory) {
        dispatch(setSelectedCategory(matchedCategory._id));
        dispatch(setSelectedCategoryname(matchedCategory.name));
        dispatch(clearPropertyType());
        if (matchedCategory.slug !== "villa") {
          dispatch(clearPoolFilters());
        }
        dispatch(setCurrentPage(1));
      } else {
        const fallback = categories[0];
        if (fallback) {
          dispatch(setSelectedCategory(fallback._id));
          dispatch(setSelectedCategoryname(fallback.name));
          dispatch(clearPropertyType());
          if (fallback.slug !== "villa") {
            dispatch(clearPoolFilters());
          }
          dispatch(setCurrentPage(1));
        }
      }
    }
  }, [categorySlug, categories, dispatch]);

  // Stable string key for selectedPropertyTypes array to prevent reference instability loops
  const propertyTypesKey = Array.isArray(selectedPropertyTypes)
    ? selectedPropertyTypes.join(",")
    : selectedPropertyTypes || "";

  // Resolve Active Category Object
  const activeCategory = useMemo(() => {
    if (!selectedCategoryId || !categories?.length) return null;
    return categories.find((c) => c._id === selectedCategoryId) || null;
  }, [selectedCategoryId, categories]);

  const activeCategorySlug = useMemo(() => {
    if (activeCategory?.slug) return String(activeCategory.slug).toLowerCase();
    if (categorySlug) return String(categorySlug).toLowerCase();
    return "";
  }, [activeCategory, categorySlug]);

  // 4. Fetch properties from backend with pagination & filters
  useEffect(() => {
    if (!isRoutePresetReady) return;

    // Resolve category ID with matchCategory
    let effectiveCategory = null;
    if (categorySlug) {
      const matched = matchCategory(categorySlug, categories);
      if (matched) {
        effectiveCategory = matched._id;
      }
    }
    if (!effectiveCategory) {
      effectiveCategory =
        selectedCategoryId ||
        (categories?.length > 0 ? categories[0]._id : KNOWN_CATEGORY_IDS.VILLA);
    }
    if (effectiveCategory) {
      const upper = String(effectiveCategory).trim().toUpperCase();
      if (KNOWN_CATEGORY_IDS[upper]) {
        effectiveCategory = KNOWN_CATEGORY_IDS[upper];
      }
    }

    const effectiveCheckIn = paramCheckin || checkin || "";
    const effectiveCheckOut = paramCheckout || checkout || "";
    const isVillaActive =
      activeCategorySlug === "villa" ||
      String(effectiveCategory) === KNOWN_CATEGORY_IDS.VILLA;

    if (effectiveCategory) {
      const isObjId = /^[a-f\d]{24}$/i.test(String(selectedLocationFilter || ""));
      dispatch(
        fetchAllProperties({
          categoryId: effectiveCategory,
          checkIn: effectiveCheckIn,
          checkOut: effectiveCheckOut,
          subtype: selectedPropertyTypes,
          pool: isVillaActive && poolFilter && poolFilter !== "all" ? poolFilter : undefined,
          poolType:
            isVillaActive && poolFilter === "with-pool" && poolType
              ? poolType
              : undefined,
          priceMin: priceMin,
          priceMax: priceMax,
          sortBy: sortBy,
          search: searchQuery,
          locationId: selectedLocationFilter !== "all" && isObjId ? selectedLocationFilter : undefined,
          location: selectedLocationFilter !== "all" && !isObjId ? selectedLocationFilter : undefined,
          page: currentPage || 1,
          limit: 6,
        })
      );
    }
  }, [
    dispatch,
    isRoutePresetReady,
    selectedCategoryId,
    activeCategorySlug,
    categorySlug,
    checkin,
    checkout,
    paramCheckin,
    paramCheckout,
    propertyTypesKey,
    poolFilter,
    poolType,
    priceMin,
    priceMax,
    sortBy,
    searchQuery,
    selectedLocationFilter,
    currentPage,
  ]);

  // Subtypes based on active category
  const availableSubtypes = useMemo(() => {
    if (!activeCategorySlug) return [];
    return PROPERTY_TYPES_BY_SLUG[activeCategorySlug] || [];
  }, [activeCategorySlug]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategoryId) count++;
    if (selectedPropertyTypes) count++;
    if (activeCategorySlug === "villa" && poolFilter && poolFilter !== "all") count++;
    if (activeCategorySlug === "villa" && poolFilter === "with-pool" && poolType) count++;
    if (priceMin != null || priceMax != null) count++;
    if (searchQuery) count++;
    if (sortBy && sortBy !== "popular") count++;
    return count;
  }, [
    selectedCategoryId,
    selectedPropertyTypes,
    activeCategorySlug,
    poolFilter,
    poolType,
    priceMin,
    priceMax,
    searchQuery,
    sortBy,
  ]);

  const handlePriceRangeChange = (rangeId) => {
    selectedPriceRanges.forEach((r) => dispatch(removePriceRange(r)));
    dispatch(setCurrentPage(1));

    if (rangeId === "all") {
      dispatch(setPriceMin(null));
      dispatch(setPriceMax(null));
      return;
    }

    const range = PRICE_RANGE_OPTIONS.find((r) => r.id === rangeId);
    if (!range) return;

    dispatch(addPriceRange(rangeId));
    dispatch(setPriceMin(range.min));
    dispatch(setPriceMax(range.max));
  };

  const clearAllFiltersHandler = () => {
    dispatch(clearAllFilters());
    dispatch(clearPropertyType());
    dispatch(clearPoolFilters());
    dispatch(setCurrentPage(1));
  };

  const formatPrice = (val) => {
    if (val == null) return "0";
    return Number(val).toLocaleString("en-IN");
  };

  const activePriceRangeId = useMemo(() => {
    if (selectedPriceRanges.length > 0) return selectedPriceRanges[0];
    if (priceMin != null || priceMax != null) {
      const matched = PRICE_RANGE_OPTIONS.find(
        (r) =>
          r.id !== "all" &&
          (r.min ?? 0) === (priceMin ?? 0) &&
          (r.max ?? null) === (priceMax ?? null)
      );
      if (matched) return matched.id;
    }
    return "all";
  }, [selectedPriceRanges, priceMin, priceMax]);

  // Pagination calculation
  const totalItems =
    pagination?.total != null ? pagination.total : data?.length || 0;
  const limit = pagination?.limit || 6;
  const totalPages =
    pagination?.totalPages != null
      ? pagination.totalPages
      : Math.max(1, Math.ceil(totalItems / limit));
  const currentActivePage =
    pagination?.page != null ? pagination.page : currentPage || 1;

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentActivePage)
      return;
    dispatch(setCurrentPage(newPage));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 100, behavior: "smooth" });
    }
  };

  const getPageNumbers = (current, total) => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 3) {
      return [1, 2, 3, 4, "...", total];
    }
    if (current >= total - 2) {
      return [1, "...", total - 3, total - 2, total - 1, total];
    }
    return [1, "...", current - 1, current, current + 1, "...", total];
  };

  return (
    <div className="w-full bg-neutral-50/60 min-h-screen pb-28 md:pb-16 text-neutral-900">
      {/* ========================================================================= */}
      {/* DESKTOP TOP STICKY FILTER & SEARCH BAR (Sticks Flush to Navbar with 0 Gap)*/}
      {/* ========================================================================= */}
      <div className="hidden md:block sticky md:top-16 z-30 w-full bg-white/98 backdrop-blur-md border-b border-neutral-200/90 shadow-2xs mb-5 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          {/* Desktop Toolbar */}
          <div className="flex items-center justify-between gap-4">
            {/* Left: Filter Toggle & Search Input */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowFilterSidebar(!showFilterSidebar)}
                className={`h-10 px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-2xs ${showFilterSidebar
                    ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                    : "bg-white text-neutral-800 border-neutral-200/90 hover:border-neutral-400"
                  }`}
                title={showFilterSidebar ? "Hide Filters" : "Show Filters"}
              >
                {showFilterSidebar ? (
                  <PanelLeftClose className="w-4 h-4 text-[#1E293B]" />
                ) : (
                  <SlidersHorizontal className="w-4 h-4 text-[#1E293B]" />
                )}
                <span>{showFilterSidebar ? "Hide Filters" : "Filters"}</span>
                {activeFiltersCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#1E293B] text-white text-[10px] flex items-center justify-center font-semibold ml-0.5">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              <div className="relative w-64 lg:w-72">
                <input
                  type="text"
                  placeholder="Search by name or area..."
                  value={searchQuery}
                  onChange={(e) => {
                    dispatch(setSearchQuery(e.target.value));
                    dispatch(setCurrentPage(1));
                  }}
                  className="w-full h-10 pl-9 pr-8 bg-neutral-50 hover:bg-neutral-100/70 focus:bg-white rounded-xl border border-neutral-200/90 focus:border-[#1E293B] text-xs font-medium placeholder-neutral-400 text-neutral-900 outline-none transition-all"
                />
                <Search className="w-4 h-4 text-[#1E293B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(setSearchQuery(""));
                      dispatch(setCurrentPage(1));
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Right: Quick Price Range, Sort, and Map View */}
            <div className="flex items-center gap-2.5">
              {/* Price Range Select */}
              <Select
                value={activePriceRangeId}
                onValueChange={handlePriceRangeChange}
              >
                <SelectTrigger className="w-[160px] h-10 text-xs font-semibold bg-white border-neutral-200/90 hover:border-neutral-400 rounded-xl text-neutral-800 shadow-2xs">
                  <SelectValue placeholder="Price Range" />
                </SelectTrigger>
                <SelectContent className="bg-white border-neutral-200 rounded-xl shadow-lg">
                  {PRICE_RANGE_OPTIONS.map((range) => (
                    <SelectItem
                      key={range.id}
                      value={range.id}
                      className="text-xs font-medium text-neutral-800 hover:bg-slate-100 hover:text-[#1E293B] cursor-pointer"
                    >
                      {range.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sort Select */}
              <Select
                value={sortBy || "popular"}
                onValueChange={(value) => {
                  dispatch(setSortBy(value));
                  dispatch(setCurrentPage(1));
                }}
              >
                <SelectTrigger className="w-[150px] h-10 text-xs font-semibold bg-white border-neutral-200/90 hover:border-neutral-400 rounded-xl text-neutral-800 shadow-2xs">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent className="bg-white border-neutral-200 rounded-xl shadow-lg">
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.id}
                      value={opt.id}
                      className="text-xs font-medium cursor-pointer"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Location Filter */}
              {locationData?.length > 0 && (
                <Select
                  value={selectedLocationFilter}
                  onValueChange={(val) => {
                    setSelectedLocationFilter(val);
                    dispatch(setCurrentPage(1));
                  }}
                >
                  <SelectTrigger className="w-[155px] h-10 text-xs font-semibold bg-white border-neutral-200/90 hover:border-neutral-400 rounded-xl text-neutral-800 shadow-2xs">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 mr-1 shrink-0" />
                    <SelectValue placeholder="All Locations" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-neutral-200 rounded-xl shadow-lg">
                    <SelectItem value="all" className="text-xs font-medium cursor-pointer">
                      All Locations
                    </SelectItem>
                    {locationData.map((loc) => (
                      <SelectItem
                        key={loc._id}
                        value={loc._id}
                        className="text-xs font-medium cursor-pointer"
                      >
                        {loc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Map Button */}
              <button
                type="button"
                onClick={() => router.push(buildMapViewHref())}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-xs cursor-pointer"
              >
                <FaMapMarkedAlt className="w-3.5 h-3.5 text-white" />
                <span>Map View</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* PAGE BODY (Banner, Sidebar, Property Cards & Pagination)                 */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mobile Quick Search Bar */}
        <div className="md:hidden relative w-full mb-4 mt-2">
          <input
            type="text"
            placeholder="Search stays by name or area..."
            value={searchQuery}
            onChange={(e) => {
              dispatch(setSearchQuery(e.target.value));
              dispatch(setCurrentPage(1));
            }}
            className="w-full h-10 pl-9 pr-8 bg-white rounded-2xl border border-neutral-200/90 shadow-2xs text-xs font-medium placeholder-neutral-400 text-neutral-900 outline-none focus:border-[#1E293B]"
          />
          <Search className="w-4 h-4 text-[#1E293B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                dispatch(setSearchQuery(""));
                dispatch(setCurrentPage(1));
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Header Banner */}
        {!hideHeaderBanner && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-[#1E293B] bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                  {seoBadge || "Handpicked Getaways"}
                </span>
                {checkin && checkout && (
                  <span className="text-[10px] font-semibold text-neutral-500 bg-white border border-neutral-200 px-2 py-0.5 rounded-full">
                    Dates Selected
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-neutral-900 tracking-tight">
                {headingTitle || selectedCategoryName || "Stays"}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                {headingSubtitle ||
                  "Verified premium stays with private pools, mountain views & instant confirmation"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-neutral-700 bg-white border border-neutral-200/90 shadow-2xs px-3 py-1.5 rounded-full">
                ✨ {totalItems} {totalItems === 1 ? "Stay" : "Stays"} Available
              </span>
            </div>
          </div>
        )}

        {/* Main Layout: Desktop Sidebar + Property Cards */}
        <div className="flex flex-col md:flex-row items-start gap-6 lg:gap-8">
          {/* Desktop Filter Sidebar */}
          {showFilterSidebar && (
            <div className="hidden md:block w-72 lg:w-80 shrink-0 sticky top-32">
              <div className="bg-white rounded-3xl border border-neutral-200/90 shadow-xs overflow-hidden">
                <ScrollArea className="h-[calc(100vh-150px)]">
                  <div className="p-5 space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-150">
                      <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-[#1E293B]" />
                        <span className="font-semibold text-sm text-neutral-900">
                          Filters
                        </span>
                        {activeFiltersCount > 0 && (
                          <span className="w-5 h-5 rounded-full bg-[#1E293B] text-white text-[11px] font-semibold flex items-center justify-center">
                            {activeFiltersCount}
                          </span>
                        )}
                      </div>

                      {activeFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={clearAllFiltersHandler}
                          className="text-xs font-semibold text-[#1E293B] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>

                    {/* Stay Categories */}
                    <div>
                      <h4 className="text-xs font-semibold text-neutral-800 uppercase tracking-wider mb-3">
                        Category
                      </h4>
                      <div className="space-y-1.5">
                        {categories?.map((cat) => {
                          const isSelected =
                            selectedCategoryId === cat._id ||
                            (selectedCategoryName &&
                              normalizeCategoryStem(selectedCategoryName) ===
                                normalizeCategoryStem(cat.name));
                          return (
                            <button
                              key={cat._id}
                              type="button"
                              onClick={() => {
                                dispatch(setSelectedCategory(cat._id));
                                dispatch(setSelectedCategoryname(cat.name));
                                dispatch(clearPropertyType());
                                if (cat.slug !== "villa") {
                                  dispatch(clearPoolFilters());
                                }
                                dispatch(setCurrentPage(1));
                                const p = new URLSearchParams();
                                const inD = paramCheckin || checkin;
                                const outD = paramCheckout || checkout;
                                if (inD) p.set("checkin", inD);
                                if (outD) p.set("checkout", outD);
                                if (paramAdults) p.set("adults", paramAdults);
                                if (paramChildren) p.set("children", paramChildren);
                                const q = p.toString();
                                router.push(
                                  `/category/${cat.slug || cat.name.toLowerCase()}${q ? `?${q}` : ""}`
                                );
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isSelected
                                  ? "bg-slate-100 text-[#1E293B] border border-slate-200 shadow-2xs"
                                  : "text-neutral-700 hover:bg-neutral-100"
                                }`}
                            >
                              <span>{cat.name}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-[#1E293B]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subtype / Room Type */}
                    {availableSubtypes.length > 0 && (
                      <div className="pt-3 border-t border-neutral-150">
                        <h4 className="text-xs font-semibold text-neutral-800 uppercase tracking-wider mb-3">
                          {SUBTYPE_HEADINGS[activeCategorySlug] || "Property Type"}
                        </h4>
                        <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
                          {availableSubtypes.map((opt) => {
                            const isSelected = selectedPropertyTypes === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    dispatch(clearPropertyType());
                                  } else {
                                    dispatch(setPropertyType(opt.value));
                                  }
                                  dispatch(setCurrentPage(1));
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isSelected
                                    ? "bg-slate-900 text-white shadow-xs"
                                    : "bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700"
                                  }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Villa Pool Filter */}
                    {activeCategorySlug === "villa" && (
                      <div className="pt-3 border-t border-neutral-150 space-y-3">
                        <div>
                          <h4 className="text-xs font-semibold text-neutral-800 uppercase tracking-wider mb-2.5">
                            Pool Availability
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {POOL_FILTER_OPTIONS.map((opt) => {
                              const isSelected = (poolFilter || "all") === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    dispatch(setPoolFilter(opt.value));
                                    dispatch(setCurrentPage(1));
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                    isSelected
                                      ? "bg-slate-900 text-white shadow-xs"
                                      : "bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {poolFilter === "with-pool" && (
                          <div>
                            <h5 className="text-[11px] font-semibold text-neutral-600 uppercase tracking-wider mb-2">
                              Pool Type
                            </h5>
                            <div className="flex flex-wrap gap-1.5">
                              {VILLA_POOL_TYPE_OPTIONS.map((opt) => {
                                const isSelected = poolType === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      dispatch(setPoolType(isSelected ? null : opt.value));
                                      dispatch(setCurrentPage(1));
                                    }}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                      isSelected
                                        ? "bg-slate-900 text-white shadow-xs"
                                        : "bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Price Range Slider */}
                    <div className="pt-3 border-t border-neutral-150">
                      <div className="flex items-baseline justify-between mb-2">
                        <h4 className="text-xs font-semibold text-neutral-800 uppercase tracking-wider">
                          Price Range
                        </h4>
                        <span className="text-xs font-semibold text-[#1E293B]">
                          ₹{formatPrice(priceMin ?? 0)} – ₹
                          {formatPrice(priceMax ?? 60000)}
                        </span>
                      </div>

                      <div className="py-2">
                        <Slider
                          min={0}
                          max={60000}
                          step={1000}
                          value={[priceMin ?? 0, priceMax ?? 60000]}
                          onValueChange={([min, max]) => {
                            dispatch(setPriceMin(min));
                            dispatch(setPriceMax(max));
                            dispatch(setCurrentPage(1));
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}

          {/* Main Properties List Column */}
          <div className="flex-1 w-full min-w-0">
            {/* Property Cards Container */}
            <div className="flex flex-col gap-6 mb-8">
              {dataloading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <PropertyCardSkeletonnew key={`skeleton-${index}`} />
                ))
              ) : data && data.length > 0 ? (
                data.map((property) => (
                  <PropertyCardnew key={property._id} property={property} />
                ))
              ) : (
                /* Empty Results State */
                <div className="bg-white rounded-3xl border border-neutral-200/90 p-8 sm:p-12 text-center shadow-xs">
                  <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 text-[#1E293B] flex items-center justify-center mx-auto mb-4">
                    <Search className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-900 mb-1">
                    No properties match your filters
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto mb-5">
                    Try adjusting your price range, clearing subtype options, or browsing another stay category.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFiltersHandler}
                    className="px-5 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear All Filters</span>
                  </button>
                </div>
              )}
            </div>

            {/* ========================================================================= */}
            {/* PAGINATION COMPONENT                                                      */}
            {/* ========================================================================= */}
            {totalPages > 1 ? (
              <div className="mt-8 pt-6 border-t border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Results Count Summary */}
                <div className="text-xs font-medium text-neutral-500">
                  Showing{" "}
                  <span className="font-semibold text-neutral-800">
                    {(currentActivePage - 1) * limit + 1}
                  </span>
                  –
                  <span className="font-semibold text-neutral-800">
                    {Math.min(currentActivePage * limit, totalItems)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-neutral-800">
                    {totalItems}
                  </span>{" "}
                  stays
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-1.5">
                  {/* Previous Button */}
                  <button
                    type="button"
                    disabled={currentActivePage <= 1 || dataloading}
                    onClick={() => handlePageChange(currentActivePage - 1)}
                    className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all ${currentActivePage <= 1
                        ? "opacity-40 cursor-not-allowed border-neutral-200 text-neutral-400 bg-neutral-50"
                        : "border-neutral-200/90 hover:border-[#1E293B] text-neutral-800 bg-white hover:bg-slate-50 cursor-pointer shadow-2xs"
                      }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Previous</span>
                  </button>

                  {/* Page Numbers */}
                  {getPageNumbers(currentActivePage, totalPages).map((p, idx) => {
                    if (p === "...") {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-8 text-center text-neutral-400 text-xs font-semibold"
                        >
                          ...
                        </span>
                      );
                    }
                    const isActive = p === currentActivePage;
                    return (
                      <button
                        key={`page-${p}`}
                        type="button"
                        disabled={dataloading}
                        onClick={() => handlePageChange(p)}
                        className={`w-9 h-9 rounded-xl text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${isActive
                            ? "bg-gradient-to-r from-[#1E293B] to-[#0F172A] text-white shadow-xs scale-105"
                            : "bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200/80 hover:border-neutral-300"
                          }`}
                      >
                        {p}
                      </button>
                    );
                  })}

                  {/* Next Button */}
                  <button
                    type="button"
                    disabled={currentActivePage >= totalPages || dataloading}
                    onClick={() => handlePageChange(currentActivePage + 1)}
                    className={`h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-all ${currentActivePage >= totalPages
                        ? "opacity-40 cursor-not-allowed border-neutral-200 text-neutral-400 bg-neutral-50"
                        : "border-neutral-200/90 hover:border-[#1E293B] text-neutral-800 bg-white hover:bg-slate-50 cursor-pointer shadow-2xs"
                      }`}
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              totalItems > 0 && (
                <div className="mt-8 pt-5 border-t border-neutral-200/60 text-center text-xs text-neutral-400 font-medium">
                  Showing all {totalItems} available {totalItems === 1 ? "stay" : "stays"}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE FLOATING ACTION PILL: FILTERS & MAP (Airbnb Signature UX)         */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showFloatingBar && (
          <motion.div
            key="mobile-floating-action-pill"
            initial={{ opacity: 0, y: 22, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.92 }}
            transition={{
              duration: 0.28,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={cn(
              "fixed left-1/2 -translate-x-1/2 z-40 md:hidden flex items-center h-10 rounded-full bg-slate-900/95 backdrop-blur-md border border-white/20 shadow-[0_6px_24px_rgba(0,0,0,0.35)] px-1.5 py-1 text-white transition-[bottom] duration-300 whitespace-nowrap min-w-max",
              isNavVisible ? "bottom-20" : "bottom-5"
            )}
          >
            <SortDrawer
              trigger={
                <button
                  type="button"
                  className="h-8 px-4 rounded-full hover:bg-white/10 active:bg-white/20 transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="whitespace-nowrap">Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-white text-slate-900 text-[10px] flex items-center justify-center font-semibold ml-0.5 shrink-0">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
              }
            />

            <div className="w-px h-3.5 bg-white/20 shrink-0 mx-0.5" />

            <button
              type="button"
              onClick={() => router.push(buildMapViewHref())}
              className="h-8 px-4 rounded-full hover:bg-white/10 active:bg-white/20 transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap shrink-0"
            >
              <FaMapMarkedAlt className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="whitespace-nowrap">Map View</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
