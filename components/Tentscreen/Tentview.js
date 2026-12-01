"use client";
import React, { useState, useRef, useEffect } from "react";
import StickyTabs from "./StickyTabs";
import AllTabsContent from "./AllTabsContent";
import FixedBookingBar from "./FixedBookingBar";
import TentHeader from "./TentHeader";
import TentHero from "./TentHero";
import TentDetails from "./TentDetails";
import { CampingProvider } from "@/lib/context/CampingContext";
import { VillaProvider } from "@/lib/context/VillaContext";
import { useParams } from "next/navigation";
import { fetchCampingById, hydrateCamping } from "@/Redux/Slices/campingSlice";
import { usePropertyDetail } from "@/hooks/usePropertyDetail";
import PropertyViewState from "../Propertyviewcomponents/property-view-state";
import { BaseUrl } from "@/lib/API/Baseurl";

const tabs = [
  { id: "highlights", label: "Highlights" },
  { id: "events", label: "Events" },
  { id: "refund-policy", label: "Refund Policy" },
  { id: "spaces", label: "Spaces" },
  { id: "reviews", label: "Reviews" },
  { id: "amenities", label: "Amenities" },
  { id: "meals", label: "Meals" },
  { id: "location", label: "Location" },
  { id: "experiences", label: "Experiences" },
  { id: "faqs", label: "FAQ's" },
];

const Tentview = ({ initialCamping = null }) => {
  const [activeTab, setActiveTab] = useState("highlights");
  const [events, setEvents] = useState([]);
  const isManualScrollingRef = useRef(false);
  const manualTimerRef = useRef(null);

  const params = useParams();
  const id = params?.id;
  const { property: camping, error, retry } = usePropertyDetail({
    sliceKey: "camping",
    id,
    initialProperty: initialCamping,
    hydrateAction: hydrateCamping,
    fetchAction: fetchCampingById,
  });

  useEffect(() => {
    if (id) {
      fetch(`${BaseUrl}/PropertyEvent/property/camping/${id}`)
        .then((res) => res.json())
        .then((json) => {
          if (json?.success && Array.isArray(json?.events)) {
            setEvents(json.events);
          }
        })
        .catch(() => {});
    }
  }, [id]);

  const hasEvents =
    (camping?.events && camping.events.length > 0) ||
    events.some(
      (e) => e.isActive !== false && (!e.endDate || new Date(e.endDate) >= new Date())
    );

  // Sequential Scroll-Spy logic
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (isManualScrollingRef.current) {
            ticking = false;
            return;
          }

          const headerOffset = 96;
          const isNearBottom =
            window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 60;

          let targetTab = "highlights";

          if (isNearBottom) {
            targetTab = tabs[tabs.length - 1].id;
          } else {
            for (const tab of tabs) {
              const el = document.getElementById(tab.id);
              if (el) {
                const rect = el.getBoundingClientRect();
                if (rect.top <= headerOffset + 30) {
                  targetTab = tab.id;
                }
              }
            }
          }

          setActiveTab(targetTab);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (manualTimerRef.current) clearTimeout(manualTimerRef.current);
    };
  }, []);

  const handleTabChange = (tabId) => {
    isManualScrollingRef.current = true;
    setActiveTab(tabId);
    const element = document.getElementById(tabId);
    if (element) {
      const offset = 96; // Account for sticky header (48px) + tabs (48px)
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: "smooth",
      });
    }

    if (manualTimerRef.current) clearTimeout(manualTimerRef.current);
    manualTimerRef.current = setTimeout(() => {
      isManualScrollingRef.current = false;
    }, 800);
  };

  if (!camping) {
    return (
      <PropertyViewState
        view="mobile"
        status={error ? "error" : "loading"}
        errorMessage={error}
        propertyLabel="camping"
        onRetry={retry}
      />
    );
  }

  return (
    <VillaProvider villa={camping}>
      <CampingProvider camping={camping}>
        <div className="min-h-screen bg-background relative md:hidden">
          {/* Sticky Header at top-0 */}
          <TentHeader />

          <TentHero />
          <TentDetails />

          {/* Sticky Tabs Bar - Sticks directly below the 48px header at top-12 (48px) */}
          <div className="sticky top-12 z-40 bg-white border-b border-gray-200 shadow-xs">
            <StickyTabs
              tabs={tabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              isSticky={true}
              hasEvents={hasEvents}
            />
          </div>

          <div>
            <AllTabsContent />
          </div>

          <FixedBookingBar />
        </div>
      </CampingProvider>
    </VillaProvider>
  );
};

export default Tentview;
