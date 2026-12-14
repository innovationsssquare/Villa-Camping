"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Weekendcard from "./Weekendcard";
import { Getropertiesbyweekend } from "@/lib/API/properties/Property";
import { KNOWN_CATEGORY_IDS, matchCategory } from "@/lib/categoryUtils";
import { fetchAllCategories } from "@/Redux/Slices/categorySlice";
import {
  setSelectedCategory,
  setSelectedCategoryname,
} from "@/Redux/Slices/bookingSlice";
import { PropertySkeleton } from "./Property-skeleton";
import { CardReveal, SectionReveal } from "@/components/ui/HomeReveal";

const BASE_WEEKEND_SECTIONS = [
  {
    key: "villa",
    slug: "villa",
    fallbackId: KNOWN_CATEGORY_IDS.VILLA,
    fallbackName: "Villa",
    title: "Villas available this weekend",
  },
  {
    key: "camping",
    slug: "camping",
    fallbackId: KNOWN_CATEGORY_IDS.CAMPING,
    fallbackName: "Camping",
    title: "Camping available this weekend",
  },
  {
    key: "cottage",
    slug: "cottage",
    fallbackId: KNOWN_CATEGORY_IDS.COTTAGE,
    fallbackName: "Cottage",
    title: "Cottages available this weekend",
  },
  {
    key: "hotel",
    slug: "hotel",
    fallbackId: KNOWN_CATEGORY_IDS.HOTEL,
    fallbackName: "Hotel",
    title: "Hotels available this weekend",
  },
];

const CARD_ITEM_CLASSES =
  "pl-3 sm:pl-4 basis-[45%] sm:basis-[235px] md:basis-[256px] lg:basis-[276px] xl:basis-[288px] shrink-0";

function CategoryWeekendCarousel({
  section,
  items,
  isLoading,
  onExploreCategory,
}) {
  return (
    <SectionReveal className="w-full">
      {/* Left-aligned Category Heading + Right Circular Arrow (Airbnb style) */}
      <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
        <button
          type="button"
          onClick={() => onExploreCategory(section)}
          className="text-left group cursor-pointer"
        >
          <h2 className="text-[17px] sm:text-xl md:text-[22px] font-semibold text-neutral-900 tracking-tight leading-snug group-hover:text-slate-700 transition-colors">
            {section.title}
          </h2>
        </button>

        <button
          type="button"
          onClick={() => onExploreCategory(section)}
          aria-label={`View all ${section.title}`}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200/80 flex items-center justify-center text-slate-900 shrink-0 transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex gap-3 sm:gap-4 overflow-hidden w-full py-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="basis-[45%] sm:basis-[235px] md:basis-[256px] lg:basis-[276px] xl:basis-[288px] shrink-0"
            >
              <PropertySkeleton />
            </div>
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="relative py-1">
          <Carousel className="w-full" opts={{ align: "start", dragFree: true }}>
            <CarouselContent className="-ml-3 sm:-ml-4">
              {items.map((property, idx) => (
                <CarouselItem key={property._id} className={CARD_ITEM_CLASSES}>
                  <CardReveal index={idx}>
                    <Weekendcard property={property} />
                  </CardReveal>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden sm:flex -left-4 bg-white border border-neutral-200 text-neutral-800 hover:text-black shadow-md hover:scale-105" />
            <CarouselNext className="hidden sm:flex -right-4 bg-white border border-neutral-200 text-neutral-800 hover:text-black shadow-md hover:scale-105" />
          </Carousel>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-5">
          <p className="text-xs sm:text-sm font-medium text-neutral-600">
            All {section.categoryName} stays are booked for this weekend.
          </p>
          <button
            type="button"
            onClick={() => onExploreCategory(section)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-900 hover:underline shrink-0 cursor-pointer"
          >
            <span>Explore all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </SectionReveal>
  );
}

export function AvailableThisWeekend() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { categories, loading, isLoaded } = useSelector((state) => state.category);
  const { checkin, checkout, selectedGuest } = useSelector(
    (state) => state.booking || {}
  );

  const [sectionState, setSectionState] = useState(() => {
    const initial = {};
    for (const sec of BASE_WEEKEND_SECTIONS) {
      initial[sec.key] = { data: [], loading: true };
    }
    return initial;
  });
  const completedFetchKeyRef = useRef("");

  useEffect(() => {
    if (!isLoaded && !loading) {
      dispatch(fetchAllCategories());
    }
  }, [isLoaded, loading, dispatch]);

  const sections = useMemo(() => {
    return BASE_WEEKEND_SECTIONS.map((base) => {
      const matched = matchCategory(base.slug, categories);
      return {
        ...base,
        categoryId: matched?._id || base.fallbackId,
        categoryName: matched?.name || matched?.categoryname || base.fallbackName,
      };
    });
  }, [categories]);

  const sectionFetchKey = useMemo(
    () => sections.map((s) => `${s.key}:${s.categoryId}`).join("|"),
    [sections]
  );

  useEffect(() => {
    if (completedFetchKeyRef.current === sectionFetchKey) return;

    let isMounted = true;

    const loadAllWeekendCategories = async () => {
      const results = await Promise.allSettled(
        sections.map(async (sec) => {
          const response = await Getropertiesbyweekend({
            categoryId: sec.categoryId,
          });
          const list = Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response)
            ? response
            : [];
          return { key: sec.key, data: list };
        })
      );

      if (!isMounted) return;
      completedFetchKeyRef.current = sectionFetchKey;

      setSectionState((prev) => {
        const next = { ...prev };
        results.forEach((result, idx) => {
          const key = sections[idx].key;
          if (result.status === "fulfilled") {
            next[key] = { data: result.value.data, loading: false };
          } else {
            next[key] = { data: [], loading: false };
          }
        });
        return next;
      });
    };

    loadAllWeekendCategories();

    return () => {
      isMounted = false;
    };
  }, [sectionFetchKey, sections]);

  const handleExploreCategory = (section) => {
    if (section.categoryId) {
      dispatch(setSelectedCategory(section.categoryId));
      dispatch(setSelectedCategoryname(section.categoryName));
    }
    const params = new URLSearchParams();
    if (checkin) params.set("checkin", checkin);
    if (checkout) params.set("checkout", checkout);
    if (selectedGuest?.adults) {
      params.set("adults", selectedGuest.adults.toString());
    }
    if (selectedGuest?.childrenn) {
      params.set("children", selectedGuest.childrenn.toString());
    }
    const qs = params.toString();
    router.push(`/category/${section.slug}${qs ? `?${qs}` : ""}`);
  };

  return (
    <section className="w-full py-4 sm:py-6 md:py-8 bg-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-7 sm:space-y-9">
        {sections.map((section) => {
          const current = sectionState[section.key] || { data: [], loading: true };
          return (
            <CategoryWeekendCarousel
              key={section.key}
              section={section}
              items={current.data}
              isLoading={current.loading}
              onExploreCategory={handleExploreCategory}
            />
          );
        })}
      </div>
    </section>
  );
}

export default AvailableThisWeekend;
