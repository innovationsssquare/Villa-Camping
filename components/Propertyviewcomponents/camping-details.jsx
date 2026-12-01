"use client";

import PremiumPropertyHero from "./premium-property-hero";
import PropertyHeaderSection from "./property-header-section";
import StickyTabsNavigation from "./sticky-tabs-navigation";
import PropertyContentSections from "./property-content-sections";
import StickyBookingWidget from "./sticky-booking-widget";
import PropertyViewState from "./property-view-state";
import { useParams } from "next/navigation";
import { fetchCampingById, hydrateCamping } from "@/Redux/Slices/campingSlice";
import { usePropertyDetail } from "@/hooks/usePropertyDetail";
import { CampingProvider } from "@/lib/context/CampingContext";
import { VillaProvider } from "@/lib/context/VillaContext";
import CampingDetailHeader from "./camping-detail-header";

export default function CampingDetails({ initialCamping = null }) {
  const params = useParams();
  const id = params?.id;
  const { property: camping, error, retry } = usePropertyDetail({
    sliceKey: "camping",
    id,
    initialProperty: initialCamping,
    hydrateAction: hydrateCamping,
    fetchAction: fetchCampingById,
  });

  if (!camping) {
    return (
      <PropertyViewState
        view="desktop"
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
        <div
          className="min-h-screen bg-gray-50 hidden md:block"
          style={{
            fontFamily:
              'Airbnb Cereal VF, Circular, -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", sans-serif',
          }}
        >
          {/* Modern StayVista-style Camping Header */}
          <CampingDetailHeader />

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
      </CampingProvider>
    </VillaProvider>
  );
}
