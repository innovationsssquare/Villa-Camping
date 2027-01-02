"use client";

import React, { useEffect, useState, useMemo } from "react";
import Navbar from "@/components/Navbarcomponents/Navbar";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/Googlemapsearch/SearchBar";
import { FilterChips } from "@/components/Googlemapsearch/FilterChips";
import MapView from "@/components/Googlemapsearch/MapView";
import { PropertyCountHeader } from "@/components/Googlemapsearch/PropertyCountHeade";
import { FilterDrawer } from "@/components/Googlemapsearch/FilterDrawer";
import { PropertiesListDrawer } from "@/components/Googlemapsearch/PropertiesListDrawer";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchPropertiesBymap,
  fetchPropertylocation,
  setselectedLocationId,
} from "@/Redux/Slices/propertiesSlice";
import { setSelectedCategory } from "@/Redux/Slices/bookingSlice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import {
  SlidersHorizontal,
  MapPin,
  RotateCcw,
  ChevronDown,
  Tag,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { PropertyCard } from "@/components/Googlemapsearch/PropertyCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import PropertyCardSkeletonnew from "@/components/Availableweekend/PropertyCardSkeleton";
import { matchesUnitSubtype, matchesPoolFilter } from "@/lib/propertyTypes";

const Mappropertyview = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locationParam = searchParams?.get("location");
  const locationIdParam = searchParams?.get("locationId");
  const typeParam = searchParams?.get("type");

  const dispatch = useDispatch();

  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isPropertiesDrawerOpen, setIsPropertiesDrawerOpen] = useState(false);

  // Price popover state
  const [isPricePopoverOpen, setIsPricePopoverOpen] = useState(false);
  const [tempPriceRange, setTempPriceRange] = useState([1000, 50000]);

  // Active / selected property state (for active card border & map popup sync)
  const [activePropertyId, setActivePropertyId] = useState(null);

  // Sorting & Filtering states
  const [sortBy, setSortBy] = useState("price-low");
  const [selectedType, setSelectedType] = useState(typeParam?.toLowerCase() || "all");
  const [customFilters, setCustomFilters] = useState(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const {
    mapLoading,
    mapData,
    mapLocation,
    locationData,
    selectedLocationId,
  } = useSelector((state) => state.properties);

  const initialSyncRef = React.useRef(false);

  // Monitor screen size for responsiveness
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mediaQuery.matches);

    const listener = (e) => setIsDesktop(e.matches);
    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  // 1. Initial mount: Fetch available locations list
  useEffect(() => {
    dispatch(fetchPropertylocation());
  }, [dispatch]);

  // 2. Initial synchronization: Resolve starting location once locationData is available
  useEffect(() => {
    if (!locationData?.length) return;
    if (initialSyncRef.current) return;

    initialSyncRef.current = true;

    let targetLoc = null;
    if (locationIdParam) {
      targetLoc = locationData.find((loc) => loc._id === locationIdParam);
    }
    if (!targetLoc && locationParam) {
      targetLoc = locationData.find(
        (loc) => loc.name?.toLowerCase() === locationParam.toLowerCase()
      );
    }
    if (!targetLoc && selectedLocationId) {
      targetLoc = locationData.find((loc) => loc._id === selectedLocationId);
    }
    if (!targetLoc) {
      targetLoc =
        locationData.find((loc) => loc.isPopular) || locationData[0];
    }

    if (targetLoc?._id) {
      dispatch(setselectedLocationId(targetLoc._id));
      dispatch(
        fetchPropertiesBymap({
          locationId: targetLoc._id,
          categoryId: null,
        })
      );
    } else {
      dispatch(
        fetchPropertiesBymap({
          locationId: locationIdParam || locationParam || "",
          categoryId: null,
        })
      );
    }

    if (typeParam) {
      setSelectedType(typeParam.toLowerCase());
    }
  }, [locationData, locationIdParam, locationParam, dispatch]);

  // 3. Handle external URL back/forward changes after initialization
  useEffect(() => {
    if (!initialSyncRef.current || !locationData?.length) return;
    if (locationIdParam && locationIdParam !== selectedLocationId) {
      dispatch(setselectedLocationId(locationIdParam));
      dispatch(
        fetchPropertiesBymap({
          locationId: locationIdParam,
          categoryId: null,
        })
      );
    }
  }, [locationIdParam, locationData]);

  // Dismiss any open popup card / active card whenever location, filters, or loading changes
  useEffect(() => {
    setActivePropertyId(null);
  }, [selectedLocationId, selectedType, customFilters, sortBy, mapLoading]);

  // 4. Handle user selecting a location from desktop dropdown or mobile search bar
  const handleLocationSelect = (locationId) => {
    if (!locationId) return;
    setActivePropertyId(null);
    dispatch(setselectedLocationId(locationId));

    const selectedLoc = locationData?.find((loc) => loc._id === locationId);
    if (selectedLoc) {
      // Seamlessly update browser URL with the newly selected location
      router.replace(
        `/search-your-gateway?location=${encodeURIComponent(selectedLoc.name)}&locationId=${selectedLoc._id}`,
        { scroll: false }
      );
    }

    dispatch(
      fetchPropertiesBymap({
        locationId: locationId,
        categoryId: null,
      })
    );
  };

  const handleCategorySelect = (categoryId, category) => {
    setActivePropertyId(null);
    const nextType = !category
      ? "all"
      : (category.slug || category.name).toLowerCase();
    setSelectedType(nextType);
    setCustomFilters((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        selectedTypes: nextType === "all" ? [] : [nextType],
        selectedSubtypes: [],
        poolFilter: nextType === "villa" ? prev.poolFilter : "all",
        poolType: nextType === "villa" ? prev.poolType : null,
      };
    });
  };

  const handleApplyDrawerFilters = (filters) => {
    setActivePropertyId(null);
    setCustomFilters(filters);
    if (filters?.priceRange) {
      setTempPriceRange(filters.priceRange);
    }
    if (Array.isArray(filters?.selectedTypes)) {
      if (filters.selectedTypes.length === 1) {
        setSelectedType(filters.selectedTypes[0].toLowerCase());
      } else {
        setSelectedType("all");
      }
    }
  };

  const resetAllFilters = () => {
    setActivePropertyId(null);
    setSelectedType("all");
    setCustomFilters(null);
    setTempPriceRange([1000, 50000]);
    setSortBy("price-low");
    dispatch(setSelectedCategory(null));
    dispatch(
      fetchPropertiesBymap({
        locationId: selectedLocationId || "",
        categoryId: null,
      })
    );
  };

  // Pricing helper
  const isWeekendIST = () => {
    const now = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );
    const day = now.getDay();
    return day === 0 || day === 6;
  };

  const getEffectivePrice = (property) => {
    return isWeekendIST()
      ? property.price?.weekendPrice ?? 0
      : property.price?.weekdayPrice ?? 0;
  };

  // Filter & Sort pipeline
  const filteredAndSortedProperties = useMemo(() => {
    let list = [...(mapData || [])];

    // 1. Filter by property type (Villa, Camping, Cottage, Hotel)
    if (selectedType !== "all") {
      list = list.filter(
        (p) =>
          (p.type || p.category || "").toLowerCase() ===
          selectedType.toLowerCase()
      );
    }

    // 2. Filter by drawer/popover filters (price range, types, subtypes, pool, guests, amenities)
    if (customFilters) {
      if (customFilters.priceRange?.length === 2) {
        const [minPrice, rawMaxPrice] = customFilters.priceRange;
        const maxPrice = rawMaxPrice >= 60000 ? Infinity : rawMaxPrice;
        list = list.filter((p) => {
          const price = getEffectivePrice(p);
          return price >= minPrice && price <= maxPrice;
        });
      }

      if (customFilters.selectedTypes?.length > 0) {
        list = list.filter((p) => {
          const pType = (p.type || p.category || "").toLowerCase();
          return customFilters.selectedTypes.some((t) => t.toLowerCase() === pType);
        });
      }

      if (customFilters.selectedSubtypes?.length > 0) {
        list = list.filter((p) =>
          customFilters.selectedSubtypes.some((wanted) =>
            matchesUnitSubtype(p, wanted)
          )
        );
      }

      if (
        selectedType === "villa" &&
        ((customFilters.poolFilter && customFilters.poolFilter !== "all") ||
          customFilters.poolType)
      ) {
        list = list.filter((p) => {
          const pType = (p.type || p.category || "").toLowerCase();
          if (pType !== "villa") return false;
          return matchesPoolFilter(p, customFilters.poolFilter, customFilters.poolType);
        });
      }

      if (customFilters.selectedGuests && customFilters.selectedGuests !== "any") {
        const minGuests = parseInt(customFilters.selectedGuests, 10);
        if (Number.isFinite(minGuests) && minGuests > 0) {
          list = list.filter((p) => Number(p.maxCapacity || 0) >= minGuests);
        }
      }

      if (customFilters.selectedAmenities?.length > 0) {
        list = list.filter((p) => {
          const merged = [
            ...(Array.isArray(p.topamenities) ? p.topamenities : []),
            ...(Array.isArray(p.amenities) ? p.amenities : []),
          ].map((a) =>
            typeof a === "string" ? a.toLowerCase() : a?.name?.toLowerCase() || ""
          );
          return customFilters.selectedAmenities.every((amenity) => {
            const needle = amenity.toLowerCase().split(" / ")[0].trim();
            return merged.some((pa) => pa.includes(needle) || pa.includes(amenity.toLowerCase()));
          });
        });
      }

      if (
        customFilters.selectedRooms &&
        customFilters.selectedRooms !== "any"
      ) {
        const targetRooms = parseInt(customFilters.selectedRooms, 10);
        list = list.filter((p) => {
          if (customFilters.selectedRooms === "5+") {
            return (p.rooms || 0) >= 5;
          }
          return (p.rooms || 0) === targetRooms;
        });
      }
    }

    // 3. Sort
    list.sort((a, b) => {
      const priceA = getEffectivePrice(a);
      const priceB = getEffectivePrice(b);

      switch (sortBy) {
        case "price-low":
          return priceA - priceB;
        case "price-high":
          return priceB - priceA;
        default:
          return 0;
      }
    });

    return list.map((property) => ({
      ...property,
      id: property.id || property._id,
    }));
  }, [mapData, selectedType, customFilters, sortBy]);

  const currentLocation = useMemo(() => {
    if (selectedLocationId && locationData?.length) {
      const match = locationData.find((l) => l._id === selectedLocationId);
      if (match) return match;
    }
    if (locationParam && locationData?.length) {
      const match = locationData.find(
        (l) => l.name?.toLowerCase() === locationParam.toLowerCase()
      );
      if (match) return match;
    }
    return null;
  }, [selectedLocationId, locationData, locationParam]);

  const currentLocationName =
    currentLocation?.name ||
    (locationParam ? decodeURIComponent(locationParam) : null) ||
    mapData?.[0]?.location ||
    "Destination";

  const currentLocationCoordinates =
    mapLocation?.coordinates || currentLocation?.coordinates || [18.7557, 73.4091];
  const currentLocationBoundary =
    mapLocation?.boundary || currentLocation?.boundary || null;
  const currentLocationRadiusKm =
    mapLocation?.radiusKm || currentLocation?.radiusKm || null;

  const handleSearchBounds = (bounds) => {
    setActivePropertyId(null);
    dispatch(
      fetchPropertiesBymap({
        ...bounds,
        categoryId: selectedType !== "all" ? selectedType : null,
      })
    );
  };

  // Automatically clear active property ID when 0 properties are found
  useEffect(() => {
    if (filteredAndSortedProperties.length === 0) {
      setActivePropertyId(null);
    }
  }, [filteredAndSortedProperties.length]);

  // When card in list is clicked -> set active & highlight marker/popup on map
  const handleCardClick = (property) => {
    setActivePropertyId(property.id);
  };

  // When marker on map is clicked -> set active & scroll card into view
  const handleMarkerSelect = (property) => {
    if (property) {
      setActivePropertyId(property.id);
      const cardElement = document.getElementById(`property-card-${property.id}`);
      if (cardElement) {
        cardElement.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    } else {
      setActivePropertyId(null);
    }
  };

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-white z-50 flex flex-col font-sans">
      {/* ======================================================== */}
      {/* 📱 MOBILE VIEW (Full Map + Floating Search + Bottom Drawer) */}
      {/* ======================================================== */}
      <div className="flex flex-col flex-1 relative lg:hidden h-full overflow-hidden">
        {/* Floating Top Search & Categories Bar */}
        <div className="absolute top-3 left-3 right-3 z-30 flex flex-col gap-2">
          <SearchBar
            locations={locationData}
            placeholder="Search destination..."
            onLocationSelect={handleLocationSelect}
            onFilterClick={() => setIsFilterDrawerOpen(true)}
          />

          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-md border border-neutral-200/90 px-2 py-0.5">
            <FilterChips
              selectedType={selectedType}
              onTypeSelect={setSelectedType}
              onFilterSelect={handleCategorySelect}
              className="px-1 py-1"
            />
          </div>
        </div>

        {/* Full-Screen Interactive Google Map (mounted only on mobile) */}
        {!isDesktop && (
          <div className="h-full w-full">
            <MapView
              googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
              selectedLocation={currentLocationName}
              locationBoundary={currentLocationBoundary}
              locationRadiusKm={currentLocationRadiusKm}
              centerCoordinates={currentLocationCoordinates}
              properties={filteredAndSortedProperties}
              loading={mapLoading}
              activePropertyId={activePropertyId}
              onPropertySelect={handleMarkerSelect}
              onSearchBounds={handleSearchBounds}
            />
          </div>
        )}

        {/* Mobile Bottom Peek Bar (Smoothly hides when a property card is selected on the map) */}
        <div
          className={`fixed bottom-0 left-0 right-0 z-20 transition-all duration-300 ${activePropertyId
            ? "translate-y-full opacity-0 pointer-events-none"
            : "translate-y-0 opacity-100"
            }`}
        >
          <PropertyCountHeader
            count={filteredAndSortedProperties.length || 0}
            location={currentLocationName}
            onToggleDrawer={() =>
              setIsPropertiesDrawerOpen(!isPropertiesDrawerOpen)
            }
            isDrawerOpen={isPropertiesDrawerOpen}
          />
        </div>

        {/* Mobile Properties List Bottom Sheet */}
        <PropertiesListDrawer
          isOpen={isPropertiesDrawerOpen}
          onOpenChange={setIsPropertiesDrawerOpen}
          properties={filteredAndSortedProperties}
          location={currentLocationName}
          totalCount={filteredAndSortedProperties.length || 0}
        />
      </div>

      {/* ======================================================== */}
      {/* 💻 DESKTOP VIEW (Actual App Navbar + Filters + Split Map) */}
      {/* ======================================================== */}
      <div className="hidden lg:flex flex-col flex-1 h-screen overflow-hidden">
        {/* 1. ACTUAL WEBSITE NAVBAR (User Request) */}
        <Navbar />

        {/* 2. MAIN DESKTOP BODY (Offset below fixed Navbar ~136px) */}
        <div className="flex flex-col flex-1 h-full pt-[70px] overflow-hidden bg-white">
          {/* FILTER STRIP (Location, Filters, Price, Type of Place, Sort) */}
          <div className="border-b border-neutral-200/90 bg-white px-8 py-3 flex items-center justify-between shrink-0 gap-4 z-20">
            {/* Left: Filter Buttons */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* 1. LOCATION DROPDOWN (User Request: Fetch/Select Locations) */}
              <div className="w-44 sm:w-48">
                <Select
                  value={selectedLocationId || ""}
                  onValueChange={handleLocationSelect}
                >
                  <SelectTrigger className="rounded-full border-neutral-300 hover:border-neutral-900 text-xs h-9 font-semibold text-neutral-800 bg-white cursor-pointer px-3.5 shadow-2xs">
                    <MapPin className="w-3.5 h-3.5 text-[#1E293B] mr-1.5 shrink-0" />
                    <SelectValue placeholder="Select Destination">
                      {currentLocationName}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl shadow-xl border border-neutral-200 max-h-72 bg-white z-50">
                    {locationData?.map((loc) => (
                      <SelectItem
                        key={loc._id}
                        value={loc._id}
                        className="font-semibold text-xs py-2 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#1E293B] shrink-0" />
                          <span>{loc.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* [Filters] Button */}
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${customFilters
                  ? "border-[#1E293B] bg-slate-50 text-[#1E293B] font-semibold shadow-xs"
                  : "border-neutral-300 hover:border-neutral-900 text-neutral-800 bg-white"
                  }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {customFilters && (
                  <span className="w-4 h-4 rounded-full bg-[#1E293B] text-white text-[10px] font-semibold flex items-center justify-center">
                    ✓
                  </span>
                )}
              </button>

              {/* [Price ⌵] Popover */}
              <Popover
                open={isPricePopoverOpen}
                onOpenChange={setIsPricePopoverOpen}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${customFilters?.priceRange
                      ? "border-[#1E293B] bg-slate-50 text-[#1E293B] font-semibold"
                      : "border-neutral-300 hover:border-neutral-900 text-neutral-800 bg-white"
                      }`}
                  >
                    <span>
                      {customFilters?.priceRange
                        ? `₹${customFilters.priceRange[0].toLocaleString()} - ₹${customFilters.priceRange[1].toLocaleString()}`
                        : "Price"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-neutral-500" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-80 p-5 rounded-2xl shadow-xl border border-neutral-200 bg-white"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-900">
                        Price per night
                      </span>
                      {customFilters?.priceRange && (
                        <button
                          onClick={() => {
                            setCustomFilters((prev) =>
                              prev ? { ...prev, priceRange: [1000, 50000] } : null
                            );
                            setTempPriceRange([1000, 50000]);
                          }}
                          className="text-[11px] font-semibold text-[#1E293B] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold text-neutral-800">
                      <span>₹{tempPriceRange[0].toLocaleString()}</span>
                      <span>₹{tempPriceRange[1].toLocaleString()}</span>
                    </div>
                    <Slider
                      value={tempPriceRange}
                      min={1000}
                      max={50000}
                      step={500}
                      onValueChange={setTempPriceRange}
                      className="my-3"
                    />
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsPricePopoverOpen(false)}
                        className="text-xs rounded-xl h-8 cursor-pointer"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setCustomFilters((prev) => ({
                            ...(prev || {}),
                            priceRange: tempPriceRange,
                          }));
                          setIsPricePopoverOpen(false);
                        }}
                        className="bg-[#1E293B] hover:bg-[#0F172A] text-white text-xs rounded-xl h-8 cursor-pointer font-semibold"
                      >
                        Apply
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {/* [Type of place ⌵] Select Dropdown (Villa, Camping, Cottage, Hotel) */}
              <div className="w-40">
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="rounded-full border-neutral-300 hover:border-neutral-900 text-xs h-9 font-semibold text-neutral-800 bg-white cursor-pointer px-4">
                    <SelectValue placeholder="Type of place" />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl shadow-xl border border-neutral-200">
                    <SelectItem value="all" className="font-semibold text-xs">
                      All Types
                    </SelectItem>
                    <SelectItem value="villa" className="font-semibold text-xs">
                      Villa
                    </SelectItem>
                    <SelectItem value="camping" className="font-semibold text-xs">
                      Camping
                    </SelectItem>
                    <SelectItem value="cottage" className="font-semibold text-xs">
                      Cottage
                    </SelectItem>
                    <SelectItem value="hotel" className="font-semibold text-xs">
                      Hotel
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Reset All Filters Button */}
              {(selectedType !== "all" || customFilters) && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-[#1E293B] hover:underline px-2 cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {/* Right: Total Stays count & Sort */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-neutral-500 font-medium hidden sm:inline">
                {filteredAndSortedProperties.length} stays found
              </span>

              <div className="w-44">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="rounded-full border-neutral-300 text-xs h-9 font-semibold text-neutral-800 bg-white cursor-pointer">
                    <SlidersHorizontal className="w-3 h-3 mr-1 text-neutral-500" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl shadow-xl border border-neutral-200">
                    <SelectItem value="price-low" className="font-semibold text-xs">
                      Price: Low to High
                    </SelectItem>
                    <SelectItem value="price-high" className="font-semibold text-xs">
                      Price: High to Low
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* 3. SPLIT-SCREEN MAIN CONTENT */}
          <div className="flex-1 flex overflow-hidden">
            {/* LEFT SIDE: Property Listings Feed */}
            <div className="w-[52%] xl:w-[48%] 2xl:w-[46%] h-full flex flex-col bg-white border-r border-neutral-200/90 shrink-0">
              <ScrollArea className="flex-1 h-full px-6 py-5">
                {/* Heading */}
                <div className="mb-5">
                  <div className="flex items-center justify-between gap-2">
                    <h1 className="text-xl md:text-2xl font-semibold text-neutral-900 tracking-tight">
                      {filteredAndSortedProperties.length > 0
                        ? `Over ${filteredAndSortedProperties.length} homes in ${currentLocationName}`
                        : `No homes found in ${currentLocationName}`}
                    </h1>
                    <div className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-600 bg-neutral-100 px-2.5 py-1 rounded-full">
                      <Tag className="w-3 h-3 text-[#1E293B]" />
                      <span className="font-medium">Prices include all fees</span>
                    </div>
                  </div>
                </div>

                {/* Cards List (Horizontal Airbnb Cards with Active Orange Border & Direct Routing) */}
                {mapLoading ? (
                  <div className="space-y-4 pb-16">
                    <PropertyCardSkeletonnew />
                    <PropertyCardSkeletonnew />
                    <PropertyCardSkeletonnew />
                  </div>
                ) : filteredAndSortedProperties.length > 0 ? (
                  <div className="space-y-4 pb-20">
                    {filteredAndSortedProperties.map((property) => {
                      const isActive = activePropertyId === property.id;
                      return (
                        <div
                          key={property.id}
                          id={`property-card-${property.id}`}
                          className="transition-all duration-200"
                        >
                          <PropertyCard
                            property={property}
                            horizontal={true}
                            isActive={isActive}
                            onClick={() => handleCardClick(property)}
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-28 text-center px-4">
                    <div className="w-14 h-14 rounded-full bg-slate-50 text-[#1E293B] flex items-center justify-center mb-4 shadow-xs">
                      <MapPin className="h-7 w-7" />
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-900 mb-1">
                      No properties found in {currentLocationName}
                    </h3>
                    <p className="text-xs text-neutral-500 max-w-xs mb-5">
                      Try adjusting your filters, location, or price range to view available stays.
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#1E293B] to-[#0F172A] text-white font-semibold text-xs shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All Filters</span>
                    </button>
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* RIGHT SIDE: Framed Rounded Google Map (mounted only on desktop) */}
            {isDesktop && (
              <div className="flex-1 h-full p-4 lg:p-6 bg-neutral-50/40 relative overflow-hidden flex flex-col">
                <MapView
                  googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
                  selectedLocation={currentLocationName}
                  locationBoundary={currentLocationBoundary}
                  locationRadiusKm={currentLocationRadiusKm}
                  centerCoordinates={currentLocationCoordinates}
                  properties={filteredAndSortedProperties}
                  loading={mapLoading}
                  activePropertyId={activePropertyId}
                  onPropertySelect={handleMarkerSelect}
                  onSearchBounds={handleSearchBounds}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Responsive Filter Drawer */}
      <FilterDrawer
        key={`${isFilterDrawerOpen ? "open" : "closed"}-${selectedType}`}
        isOpen={isFilterDrawerOpen}
        onOpenChange={setIsFilterDrawerOpen}
        side={isDesktop ? "right" : "bottom"}
        activeType={selectedType}
        initialFilters={customFilters}
        onApply={handleApplyDrawerFilters}
      />
    </div>
  );
};

export default function SearchGatewayPage() {
  return (
    <React.Suspense
      fallback={
        <div className="fixed inset-0 bg-white flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#1E293B] border-t-transparent animate-spin" />
        </div>
      }
    >
      <Mappropertyview />
    </React.Suspense>
  );
}
