"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { CardReveal, SectionReveal } from "@/components/ui/HomeReveal";
import { fetchAllCategories } from "@/Redux/Slices/categorySlice";
import {
  setSelectedCategory,
  setSelectedCategoryname,
} from "@/Redux/Slices/bookingSlice";

// Real High-Definition Category Photography
import VillaBanner from "@/public/Aboutusasset/Villabanner.jpg";
import CampBanner from "@/public/Aboutusasset/Campbanner.jpg";
import CottageBanner from "@/public/Aboutusasset/Cottagebanner.jpg";
import HotelBanner from "@/public/Aboutusasset/Hotelbanner.jpg";

// Curated Category Metadata with Fallback Images matching Thevillacamp app
const CATEGORY_META = {
  villa: {
    name: "Villa",
    displayName: "Villas &\nHomestays",
    subtitle: "Private Pool & Luxury Estates",
    tag: "Most Popular",
    badge: "250+",
    count: "250+ Stays",
    fallbackImage: VillaBanner,
    realImage: VillaBanner,
  },
  camp: {
    name: "Camp",
    displayName: "Lakeside\nCamping",
    subtitle: "Lakeside Glamping & Bonfires",
    tag: "Scenic Pawna",
    badge: "Pawna",
    count: "80+ Camps",
    fallbackImage: CampBanner,
    realImage: CampBanner,
  },
  camping: {
    name: "Camp",
    displayName: "Lakeside\nCamping",
    subtitle: "Lakeside Glamping & Bonfires",
    tag: "Scenic Pawna",
    badge: "Pawna",
    count: "80+ Camps",
    fallbackImage: CampBanner,
    realImage: CampBanner,
  },
  cottage: {
    name: "Cottage",
    displayName: "Wooden\nCottages",
    subtitle: "Cozy Wooden & Hill Retreats",
    tag: "Nature Vibe",
    badge: "Nature",
    count: "110+ Cottages",
    fallbackImage: CottageBanner,
    realImage: CottageBanner,
  },
  hotel: {
    name: "Hotel",
    displayName: "Luxury\nResorts",
    subtitle: "Boutique Suites & Luxury Resorts",
    tag: "Top Rated",
    badge: "Top Pick",
    count: "60+ Resorts",
    fallbackImage: HotelBanner,
    realImage: HotelBanner,
  },
};

const DEFAULT_CATEGORIES = [
  { _id: "6881f134f913338ef00dc750", name: "Villa", slug: "villa" },
  { _id: "688277b8b1e412cebf53db1b", name: "Camping", slug: "camping" },
  { _id: "688cd5a16933bde04818ebea", name: "Cottage", slug: "cottage" },
  { _id: "688de083f45eb5f578d74bbf", name: "Hotel", slug: "hotel" },
];

/**
 * Robust Category Image Component
 * Prioritizes dynamic backend image URL, falling back gracefully to static local banner
 * if no image exists or if network load errors out.
 */
const CategoryImage = ({
  src,
  fallback,
  alt = "Category",
  className = "",
  sizes,
  fill = true,
}) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const imgSrc = src && src !== failedSrc ? src : fallback;

  return (
    <Image
      src={imgSrc || fallback}
      alt={alt}
      fill={fill}
      sizes={sizes}
      className={className}
      onError={() => {
        if (src && failedSrc !== src) {
          setFailedSrc(src);
        }
      }}
    />
  );
};

const ShopbyCategory = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [carouselApi, setCarouselApi] = useState(null);

  const { categories, loading, isLoaded } = useSelector((state) => state.category);
  const {
    selectedCategoryName,
    checkin,
    checkout,
    selectedGuest,
  } = useSelector((state) => state.booking);

  useEffect(() => {
    if (!isLoaded && !loading) {
      dispatch(fetchAllCategories());
    }
  }, [isLoaded, loading, dispatch]);

  const handleSelectCategory = (id, name) => {
    dispatch(setSelectedCategory(id));
    dispatch(setSelectedCategoryname(name));

    const params = new URLSearchParams();
    if (checkin) params.set("checkin", checkin);
    if (checkout) params.set("checkout", checkout);
    if (selectedGuest?.adults) params.set("adults", selectedGuest.adults.toString());
    if (selectedGuest?.childrenn) params.set("children", selectedGuest.childrenn.toString());
    const queryStr = params.toString();

    const targetSlug = name ? name.toLowerCase() : "villa";
    router.push(`/category/${targetSlug}${queryStr ? `?${queryStr}` : ""}`);
  };

  const getMeta = (name = "") => {
    const key = (name || "").toLowerCase().trim();
    if (CATEGORY_META[key]) return CATEGORY_META[key];
    if (key.includes("camp")) return CATEGORY_META.camping;
    if (key.includes("cottage")) return CATEGORY_META.cottage;
    if (key.includes("hotel") || key.includes("resort")) return CATEGORY_META.hotel;
    if (key.includes("villa")) return CATEGORY_META.villa;

    return {
      name,
      displayName: name.includes(" ") ? name.replace(" ", "\n") : `${name}\nStays`,
      subtitle: "Handpicked Stays",
      tag: "Curated",
      badge: "Popular",
      count: "Verified",
      fallbackImage: VillaBanner,
      realImage: VillaBanner,
    };
  };

  const isSelected = (catName) => {
    return selectedCategoryName?.toLowerCase() === catName?.toLowerCase();
  };

  const displayCategories =
    categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  useEffect(() => {
    if (!carouselApi) return;

    const updateScrollState = () => {
      setCanScrollPrev(carouselApi.canScrollPrev());
      setCanScrollNext(carouselApi.canScrollNext());
    };

    updateScrollState();
    carouselApi.on("select", updateScrollState);
    carouselApi.on("reInit", updateScrollState);

    return () => {
      carouselApi.off("select", updateScrollState);
      carouselApi.off("reInit", updateScrollState);
    };
  }, [carouselApi]);

  const scrollPrev = () => {
    if (carouselApi?.canScrollPrev()) {
      carouselApi.scrollPrev();
    }
  };

  const scrollNext = () => {
    if (carouselApi?.canScrollNext()) {
      carouselApi.scrollNext();
    }
  };

  return (
    <section className="w-full relative -mt-5 sm:-mt-4 md:-mt-9 z-20 rounded-t-[1.75rem] sm:rounded-t-[2.5rem] md:rounded-t-[1.5rem] bg-white py-5 sm:py-8 md:py-12 overflow-hidden shadow-[0_-10px_40px_rgba(0,0,0,0.06)]">
      <SectionReveal className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Mobile Sheet Handle Indicator (App-like UX) */}
        <div className="w-10 h-1 rounded-full bg-neutral-200 mx-auto mb-2.5 sm:hidden" />

        {/* Section Header Wrapper - Aligned with Carousel Grid Width (max-w-6xl) */}
        <div className="relative max-w-6xl mx-auto mb-4 sm:mb-6 md:mb-8">
          {/* Centered Heading & Subtitle */}
          <div className="text-center max-w-2xl mx-auto px-2">
            {/* Eyebrow Badge */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-slate-100 border border-slate-200 text-[#1E293B] text-[10px] sm:text-xs font-semibold mb-1.5 sm:mb-2 shadow-2xs">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#1E293B]" />
              <span>Handpicked Getaways</span>
              <span className="w-1 h-1 rounded-full bg-slate-400 mx-0.5" />
              <span className="text-neutral-600 font-normal">Choose Your Vibe</span>
            </div>

            {/* Heading */}
            <h2 className="text-lg sm:text-2xl md:text-3xl font-semibold text-neutral-900 tracking-tight leading-snug">
              Explore by{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1E293B] to-[#475569]">
                Categories
              </span>
            </h2>
            <p className="text-[11px] sm:text-xs md:text-sm text-neutral-500 mt-1 leading-relaxed max-w-md mx-auto">
              From private pool villas to lakeside glamping, swipe through our real verified stays.
            </p>
          </div>

          {/* Desktop Navigation Arrow Controls - Positioned cleanly at the top-right of the card grid */}
          <div className="hidden sm:flex absolute right-0 bottom-0 items-center gap-1.5">
            <button
              type="button"
              onClick={scrollPrev}
              disabled={!canScrollPrev}
              className="w-8 h-8 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-black transition-all hover:scale-105 active:scale-95 shadow-2xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:scale-100"
              aria-label="Previous categories"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={scrollNext}
              disabled={!canScrollNext}
              className="w-8 h-8 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-black transition-all hover:scale-105 active:scale-95 shadow-2xs cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:scale-100"
              aria-label="Next categories"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MOBILE VIEW ONLY: Rounded Story Circles (Matching Thevillacamp Mobile App) */}
        {/* ========================================================================= */}
        <div className="block sm:hidden w-full">
          {loading ? (
            <div className="flex items-center justify-around px-1 py-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col items-center w-[78px] animate-pulse">
                  <div className="w-[74px] h-[74px] rounded-full bg-neutral-200" />
                  <div className="w-12 h-3 rounded bg-neutral-200 mt-2.5" />
                  <div className="w-8 h-2.5 rounded bg-neutral-100 mt-1" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-start justify-around gap-1.5 px-1 py-1 overflow-x-auto no-scrollbar">
              {displayCategories.map((category, idx) => {
                const meta = getMeta(category.name);
                const selected = isSelected(category.name);

                return (
                  <CardReveal
                    key={category._id || category.name}
                    index={idx}
                    className="shrink-0"
                  >
                    <div
                      onClick={() =>
                        handleSelectCategory(category._id, category.name)
                      }
                      className="flex flex-col items-center shrink-0 w-[78px] cursor-pointer select-none active:scale-95 transition-transform"
                    >
                    {/* Outer Ring Border */}
                    <div
                      className={`w-[74px] h-[74px] rounded-full p-[3px] bg-white border-[2.2px] transition-all flex items-center justify-center relative shadow-xs ${
                        selected
                          ? "border-[#1E293B] ring-2 ring-[#1E293B]/20 bg-slate-50"
                          : "border-slate-200 hover:border-[#1E293B]"
                      }`}
                    >
                      {/* Inner Circular Image Container */}
                      <div className="w-full h-full rounded-full overflow-hidden bg-neutral-100 relative">
                        <CategoryImage
                          src={category.image}
                          fallback={meta.fallbackImage}
                          alt={category.name}
                          fill
                          sizes="70px"
                          className="object-cover"
                        />
                      </div>

                      {/* Mini Tag Badge */}
                      {meta.badge && (
                        <span
                          className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[8.5px] font-semibold border shadow-2xs whitespace-nowrap transition-colors ${
                            selected
                              ? "bg-[#1E293B] text-white border-[#1E293B]"
                              : "bg-white text-neutral-600 border-neutral-200"
                          }`}
                        >
                          {meta.badge}
                        </span>
                      )}
                    </div>

                    {/* 2-Line Centered Label Below Circle */}
                    <span
                      className={`text-[11.5px] font-semibold text-center mt-2.5 leading-[14px] whitespace-pre-line transition-colors ${
                        selected ? "text-[#1E293B] font-semibold" : "text-neutral-700"
                      }`}
                    >
                      {meta.displayName || category.name}
                    </span>
                    </div>
                  </CardReveal>
                );
              })}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* DESKTOP VIEW ONLY: Card Carousel (Preserved 100% Unchanged)               */}
        {/* ========================================================================= */}
        <div className="hidden sm:block w-full">
          {loading ? (
            <div className="flex gap-2.5 sm:gap-4 overflow-hidden md:justify-center">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1/3 md:w-1/4 max-w-[280px] shrink-0 rounded-xl sm:rounded-2xl bg-neutral-100 h-36 sm:h-52 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <Carousel
                setApi={setCarouselApi}
                opts={{
                  align: "start",
                  dragFree: true,
                  loop: false,
                }}
                className="w-full max-w-6xl mx-auto"
              >
                <CarouselContent className="-ml-2.5 sm:-ml-4 md:justify-center">
                  {displayCategories.map((category, idx) => {
                    const meta = getMeta(category.name);
                    const selected = isSelected(category.name);

                    return (
                      <CarouselItem
                        key={category._id || category.name}
                        className="pl-2.5 sm:pl-4 basis-[30%] md:basis-1/4 lg:basis-1/4 max-w-[280px] md:max-w-none"
                      >
                        <CardReveal index={idx} className="h-full">
                        <motion.div
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() =>
                            handleSelectCategory(category._id, category.name)
                          }
                          className={`group relative flex flex-col rounded-xl sm:rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer h-full ${
                            selected
                              ? "border-[#1E293B] shadow-[0_6px_20px_rgba(15,23,42,0.12)] ring-2 ring-[#1E293B]/20"
                              : "border-neutral-200/90 bg-white hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5"
                          }`}
                        >
                          {/* Dynamic Image Container from Backend with Fallback */}
                          <div className="relative h-36 md:h-44 lg:h-48 w-full overflow-hidden">
                            <CategoryImage
                              src={category.image}
                              fallback={meta.fallbackImage}
                              alt={category.name}
                              fill
                              sizes="(max-width: 1024px) 25vw, 20vw"
                              className="object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                            />

                            {/* Dark Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />

                            {/* Top Floating Badges */}
                            <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10">
                              <span className="text-[9px] md:text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 shadow-2xs truncate max-w-[55%]">
                                {meta.tag}
                              </span>
                              <span className="text-[9px] md:text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#1E293B] text-white shadow-2xs shrink-0">
                                {meta.count}
                              </span>
                            </div>

                            {/* Bottom Category Info Overlaid on Photo */}
                            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10">
                              <h3 className="text-white font-semibold text-sm md:text-base leading-tight drop-shadow-sm group-hover:text-slate-200 transition-colors">
                                {category.name}
                              </h3>
                              <p className="text-white/85 text-[10px] md:text-xs mt-0.5 line-clamp-1 font-medium">
                                {meta.subtitle}
                              </p>
                            </div>
                          </div>

                          {/* Bottom Action Footer */}
                          <div className="px-2.5 py-2 sm:py-2.5 bg-white flex items-center justify-between text-xs font-semibold text-[#1E293B] group-hover:bg-slate-50 transition-colors">
                            <span className="truncate">Explore {category.name}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </motion.div>
                        </CardReveal>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
              </Carousel>
            </div>
          )}
        </div>
      </SectionReveal>
    </section>
  );
};

export default ShopbyCategory;
