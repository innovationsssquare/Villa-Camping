"use client";

import PremiumPropertyHero from "./premium-property-hero";
import PropertyHeaderSection from "./property-header-section";
import StickyTabsNavigation from "./sticky-tabs-navigation";
import PropertyContentSections from "./property-content-sections";
import StickyBookingWidget from "./sticky-booking-widget";
import VillaDetailHeader from "./villa-detail-header";
import PropertyViewState from "./property-view-state";
import { useParams } from "next/navigation";
import { fetchCottageById, hydrateCottage } from "@/Redux/Slices/cottageSlice";
import { usePropertyDetail } from "@/hooks/usePropertyDetail";
import { CottageProvider } from "@/lib/context/CottageContext";
import { VillaProvider } from "@/lib/context/VillaContext";

export default function CottageDetails({ initialCottage = null }) {
  const params = useParams();
  const id = params?.id;
  const { property: cottage, error, retry } = usePropertyDetail({
    sliceKey: "cottage",
    id,
    initialProperty: initialCottage,
    hydrateAction: hydrateCottage,
    fetchAction: fetchCottageById,
  });

  if (!cottage) {
    return (
      <PropertyViewState
        view="desktop"
        status={error ? "error" : "loading"}
        errorMessage={error}
        propertyLabel="cottage"
        onRetry={retry}
      />
    );
  }

  return (
    <VillaProvider villa={cottage}>
      <CottageProvider cottage={cottage}>
        <div
          className="min-h-screen bg-gray-50 hidden md:block"
          style={{
            fontFamily:
              'Airbnb Cereal VF, Circular, -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", sans-serif',
          }}
        >
          {/* Unified StayVista-style Property Header */}
          <VillaDetailHeader />

          <main className="w-full mx-auto">
            <PremiumPropertyHero />
            <StickyTabsNavigation />

            <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Overview Header + Content Sections */}
                <div className="lg:col-span-2 space-y-8">
                  <PropertyHeaderSection />
                  <PropertyContentSections />
                </div>

                {/* Right Column: Sticky Booking Widget */}
                <div className="lg:col-span-1 relative">
                  <StickyBookingWidget />
                </div>
              </div>
            </div>
          </main>
        </div>
      </CottageProvider>
    </VillaProvider>
  );
}
