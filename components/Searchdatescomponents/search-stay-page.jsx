"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, Calendar, Users, Phone, MessageCircle, Sparkles, Search, RotateCcw } from "lucide-react";
import { FaHome, FaCalendarCheck } from "react-icons/fa";
import { MdPeopleAlt } from "react-icons/md";
import { Button, addToast } from "@heroui/react";
import { SearchInputCard } from "./search-input-card";
import { GuestSelectionDrawer } from "./guest-selection-drawer";
import { CategorySelectionDrawer } from "./category-selection-drawer";
import { HolidayCard } from "./holiday-card";
import { useIndianHolidays } from "@/hooks/useIndianHolidays";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllCategories } from "@/Redux/Slices/categorySlice";
import {
  setSelectedCategory,
  setSelectedCategoryImage,
  setSelectedCategoryname,
  setCheckin,
  setCheckout,
  updateGuestCount,
  setIsGuestSelected,
} from "@/Redux/Slices/bookingSlice";
import moment from "moment-timezone";
import { fetchAllProperties } from "@/Redux/Slices/propertiesSlice";
import ButtonLoader from "../Loadercomponents/button-loader";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function SearchStayPage() {
  const [isGuestDrawerOpen, setIsGuestDrawerOpen] = useState(false);
  const [isCategoryDrawerOpen, setIsCategoryDrawerOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch();

  const { categories, isLoaded, loading } = useSelector((state) => state.category);
  const {
    selectedCategoryId,
    selectedCategoryName,
    checkin,
    checkout,
    selectedGuest,
    isGuestSelected,
    selectedCategoryImage,
  } = useSelector((state) => state.booking);

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const { longWeekends, allHolidays } = useIndianHolidays(currentYear);

  useEffect(() => {
    if (!isLoaded && !loading) {
      dispatch(fetchAllCategories());
    }
  }, [isLoaded, loading, dispatch]);

  // Default to first category only if nothing is selected yet
  useEffect(() => {
    if (categories && categories.length > 0 && !selectedCategoryId && !selectedCategoryName) {
      const firstCategory = categories[0];
      const key = firstCategory?.name?.toLowerCase() || "";
      const defaultImg =
        key.includes("camp")
          ? "/Aboutusasset/Campbanner.jpg"
          : key.includes("cottage")
            ? "/Aboutusasset/Cottagebanner.jpg"
            : key.includes("hotel")
              ? "/Aboutusasset/Hotelbanner.jpg"
              : "/Aboutusasset/Villabanner.jpg";

      const validImg =
        firstCategory?.image &&
        !firstCategory.image.includes("Productasset") &&
        !firstCategory.image.includes("Villaimg") &&
        !firstCategory.image.includes("Campimg")
          ? firstCategory.image
          : defaultImg;

      dispatch(setSelectedCategory(firstCategory?._id));
      dispatch(setSelectedCategoryname(firstCategory?.name));
      dispatch(setSelectedCategoryImage(validImg));
    }
  }, [categories, selectedCategoryId, selectedCategoryName, dispatch]);

  // Guest summary calculation
  const guestSummary = useMemo(() => {
    if (!isGuestSelected) return "Add guests";
    const totalGuests = (selectedGuest.adults || 1) + (selectedGuest.childrenn || 0);
    const parts = [`${totalGuests} Guest${totalGuests > 1 ? "s" : ""}`];

    if (selectedGuest.infants > 0) {
      parts.push(
        `${selectedGuest.infants} Infant${selectedGuest.infants > 1 ? "s" : ""}`
      );
    }
    if (selectedGuest.pets > 0) {
      parts.push(
        `${selectedGuest.pets} Pet${selectedGuest.pets > 1 ? "s" : ""}`
      );
    }

    return parts.join(", ");
  }, [selectedGuest, isGuestSelected]);

  // Nights count
  const nights = useMemo(() => {
    if (!checkin || !checkout) return 0;
    const checkInDate = moment(checkin);
    const checkOutDate = moment(checkout);
    const diff = checkOutDate.diff(checkInDate, "days");
    return diff > 0 ? diff : 0;
  }, [checkin, checkout]);

  // Formatted date display string
  const dateDisplay = useMemo(() => {
    if (checkin && checkout) {
      const inStr = moment(checkin).format("MMM DD");
      const outStr = moment(checkout).format("MMM DD, YYYY");
      return `${inStr} – ${outStr}`;
    }
    if (checkin) {
      return `${moment(checkin).format("MMM DD")} (Select checkout)`;
    }
    return "Select Check-in & Check-out";
  }, [checkin, checkout]);

  // Combined upcoming holidays & long weekends for quick mobile selection
  const upcomingHolidayCards = useMemo(() => {
    const todayStr = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");
    const cards = [];

    // Add long weekends
    (longWeekends || []).forEach((lw) => {
      if (lw.endDate >= todayStr) {
        cards.push({
          id: lw.id,
          name: lw.holidayNames?.[0] || lw.title,
          type: `${lw.totalDays} Days in a row`,
          totalDays: lw.totalDays,
          startDate: lw.startDate,
          endDate: lw.endDate,
          dateRange: `${moment(lw.startDate).format("MMM DD")} – ${moment(lw.endDate).format("MMM DD")}`,
          isLw: true,
        });
      }
    });

    // Add individual upcoming gazetted holidays (if not already covered)
    (allHolidays || []).forEach((h) => {
      if (h.date >= todayStr && cards.length < 8) {
        const alreadyInLw = cards.some(
          (c) => c.startDate <= h.date && c.endDate >= h.date
        );
        if (!alreadyInLw) {
          const mDate = moment(h.date).tz("Asia/Kolkata");
          const mNext = mDate.clone().add(1, "day");
          cards.push({
            id: `hol-${h.date}`,
            name: h.name,
            type: "Gazetted Holiday",
            totalDays: 1,
            startDate: h.date,
            endDate: mNext.format("YYYY-MM-DD"),
            dateRange: `${mDate.format("MMM DD")} – ${mNext.format("MMM DD")}`,
            isLw: false,
          });
        }
      }
    });

    return cards.slice(0, 7);
  }, [longWeekends, allHolidays]);

  // Handle tapping a holiday card
  const handleSelectHolidayCard = (card) => {
    const s = moment.tz(card.startDate, "Asia/Kolkata").startOf("day").format();
    const e = moment.tz(card.endDate, "Asia/Kolkata").startOf("day").format();

    // Toggle off if already selected
    if (checkin && checkout && moment(checkin).isSame(s, "day") && moment(checkout).isSame(e, "day")) {
      dispatch(setCheckin(null));
      dispatch(setCheckout(null));
    } else {
      dispatch(setCheckin(s));
      dispatch(setCheckout(e));
    }
  };

  // Reset all filters
  const handleResetAll = () => {
    dispatch(setSelectedCategory(null));
    dispatch(setSelectedCategoryname(null));
    dispatch(setSelectedCategoryImage(null));
    dispatch(setCheckin(null));
    dispatch(setCheckout(null));
    dispatch(updateGuestCount({ type: "adults", value: 1 }));
    dispatch(updateGuestCount({ type: "childrenn", value: 0 }));
    dispatch(updateGuestCount({ type: "infants", value: 0 }));
    dispatch(updateGuestCount({ type: "pets", value: 0 }));
    dispatch(setIsGuestSelected(false));
  };

  const handleSearch = () => {
    setIsSearching(true);

    try {
      const targetSlug =
        selectedCategoryName
          ? selectedCategoryName.toLowerCase()
          : "villa";

      const params = new URLSearchParams();
      if (checkin) params.set("checkin", checkin);
      if (checkout) params.set("checkout", checkout);
      if (selectedGuest?.adults) params.set("adults", selectedGuest.adults.toString());
      if (selectedGuest?.childrenn) params.set("children", selectedGuest.childrenn.toString());
      const queryStr = params.toString();

      router.push(`/category/${targetSlug}${queryStr ? `?${queryStr}` : ""}`);
    } catch (error) {
      console.error("Search error:", error);
      const targetSlug =
        selectedCategoryName
          ? selectedCategoryName.toLowerCase()
          : "villa";
      router.push(`/category/${targetSlug}`);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50/70 text-neutral-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/80 px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <Button
            onPress={() => router.back()}
            isIconOnly
            variant="light"
            className="w-9 h-9 min-w-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-base font-semibold text-neutral-900 leading-tight">
              Search your Stay
            </h1>
            <p className="text-[11px] text-neutral-500">
              Personalize dates, guests & stay type
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="text-xs font-semibold text-neutral-500 hover:text-[#1E293B] active:scale-95 transition-all cursor-pointer px-2.5 py-1.5 rounded-lg flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </header>

      {/* Main Search Configuration Body */}
      <main className="flex-1 p-4 max-w-lg mx-auto w-full space-y-3.5">
        {/* Card 1: Stay Type / Category */}
        <SearchInputCard
          icon={
            selectedCategoryImage ? (
              <div className="w-10 h-10 rounded-full p-[1.5px] bg-white border-2 border-[#1E293B]/70 overflow-hidden relative shadow-2xs shrink-0 flex items-center justify-center">
                <div className="w-full h-full rounded-full overflow-hidden relative">
                  <Image
                    src={selectedCategoryImage}
                    fill
                    sizes="40px"
                    alt={selectedCategoryName || "Category"}
                    className="object-cover"
                  />
                </div>
              </div>
            ) : (
              <FaHome className="w-5 h-5 text-[#1E293B]" />
            )
          }
          label="Stay Type"
          value={selectedCategoryName || "Select Stay Type"}
          subtitle="Villas, Campings, Cottages & Hotels"
          onClick={() => setIsCategoryDrawerOpen(true)}
        />

        {/* Card 2: Check-in & Check-out Dates */}
        <Link href="/date-selection" passHref className="block">
          <SearchInputCard
            icon={<FaCalendarCheck className="w-5 h-5 text-[#1E293B]" />}
            label="Dates"
            value={dateDisplay}
            subtitle={
              nights > 0
                ? `${nights} Night${nights > 1 ? "s" : ""} selected`
                : "Flexible or custom weekend dates"
            }
            badge={nights > 0 ? `${nights} Night${nights > 1 ? "s" : ""}` : null}
          />
        </Link>

        {/* Upcoming Indian Long Weekends & Holidays Strip (Invisible Scrollbar) */}
        {upcomingHolidayCards.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Sparkles className="w-4 h-4 text-[#1E293B]" />
                <span>Upcoming Indian Holidays & Long Weekends</span>
              </div>
              <span className="text-[10px] font-semibold text-[#1E293B] bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Tap to select
              </span>
            </div>

            {/* Horizontal Scroll with completely invisible scrollbar */}
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {upcomingHolidayCards.map((h) => {
                const isSelected =
                  checkin &&
                  checkout &&
                  moment(checkin).isSame(moment(h.startDate), "day") &&
                  moment(checkout).isSame(moment(h.endDate), "day");

                return (
                  <HolidayCard
                    key={h.id}
                    type={h.type}
                    totalDays={h.totalDays}
                    dateRange={h.dateRange}
                    name={h.name}
                    isSelected={isSelected}
                    onClick={() => handleSelectHolidayCard(h)}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Card 3: Guests & Capacity */}
        <SearchInputCard
          icon={<MdPeopleAlt className="w-5 h-5 text-[#1E293B]" />}
          label="Total Guests"
          value={guestSummary}
          subtitle="Adults, children, infants & pets"
          onClick={() => {
            if (!checkin) {
              addToast({
                title: "Select check-in date first",
                description: "Please choose your stay dates before customizing guests",
                color: "warning",
              });
              router.push("/date-selection");
              return;
            }
            if (!checkout) {
              addToast({
                title: "Select check-out date first",
                description: "Please choose your departure date before customizing guests",
                color: "warning",
              });
              router.push("/date-selection");
              return;
            }
            setIsGuestDrawerOpen(true);
          }}
        />

        {/* Search CTA Button */}
        <div className="pt-2">
          <Button
            onPress={handleSearch}
            disabled={isSearching}
            className="w-full h-13 text-sm font-semibold bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] text-white rounded-2xl shadow-md hover:shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSearching ? (
              <ButtonLoader />
            ) : (
              <>
                <Search className="w-4.5 h-4.5 stroke-[2.5]" />
                <span>SEARCH STAYS</span>
              </>
            )}
          </Button>
        </div>
      </main>

      {/* Footer Support Section */}
      <footer className="p-4 text-center border-t border-neutral-200/80 bg-white mt-auto">
        <p className="text-xs text-neutral-500 mb-2.5">
          Finding your ideal vacation spot should be easy, we're here to help!
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <a
            href="tel:+918669186483"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-[#1E293B] hover:bg-slate-200 font-semibold text-xs border border-slate-200 transition-colors shadow-2xs"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>+91 86691 86483</span>
          </a>
          <a
            href="tel:+917588166017"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-[#1E293B] hover:bg-slate-200 font-semibold text-xs border border-slate-200 transition-colors shadow-2xs"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>+91 75881 66017</span>
          </a>
          <a
            href="https://wa.me/917588166017?text=Hi%20The%20Villa%20Camp%2C%20I%20need%20help%20finding%20a%20stay"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs border border-emerald-200 transition-colors shadow-2xs"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp Concierge</span>
          </a>
        </div>
        <div className="text-center text-[11px] text-neutral-400 mt-2.5 font-medium">
          www.thevillacamp.com
        </div>
      </footer>

      {/* Category Selection Bottom Sheet Drawer */}
      <CategorySelectionDrawer
        isOpen={isCategoryDrawerOpen}
        onClose={() => setIsCategoryDrawerOpen(false)}
      />

      {/* Guest Selection Bottom Sheet Drawer */}
      <GuestSelectionDrawer
        isOpen={isGuestDrawerOpen}
        onClose={() => setIsGuestDrawerOpen(false)}
      />
    </div>
  );
}
