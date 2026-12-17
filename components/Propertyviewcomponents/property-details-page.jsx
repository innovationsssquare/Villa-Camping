"use client"

import { MessageCircle } from "lucide-react"
import {
  WHATSAPP_BUSINESS_DISPLAY,
  buildWhatsAppUrl,
} from "@/lib/socialLinks"
import PremiumPropertyHero from "./premium-property-hero"
import StickyTabsNavigation from "./sticky-tabs-navigation"
import StickyBookingWidget from "./sticky-booking-widget"
import PropertyContentSections from "./property-content-sections"
import PropertyHeaderSection from "./property-header-section"

export default function PropertyDetailsPage() {
  return (
    <div
      className="min-h-screen bg-gray-50"
      style={{
        fontFamily:
          'Airbnb Cereal VF, Circular, -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", sans-serif',
      }}
    >
      {/* Hero Section */}
      <PremiumPropertyHero />

      {/* Property Header Section (not sticky) */}
      <PropertyHeaderSection />

      {/* Sticky Navigation (only tabs) */}
      <StickyTabsNavigation />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Content Sections */}
          <div className="lg:col-span-2">
            <PropertyContentSections />
          </div>

          {/* Sticky Booking Widget */}
          <div className="lg:col-span-1 relative">
            <StickyBookingWidget />
          </div>
        </div>
      </div>

      {/* Footer */}
   

      {/* WhatsApp Floating Button */}
      <div className="fixed bottom-6 left-6 z-50">
        <a
          href={buildWhatsAppUrl(
            "Hi The Villa Camp, I am interested in booking a luxury stay!"
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp (${WHATSAPP_BUSINESS_DISPLAY})`}
          title={`WhatsApp Business: ${WHATSAPP_BUSINESS_DISPLAY}`}
          className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl transition-all duration-200"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="hidden sm:group-hover:flex absolute left-full ml-3 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-medium whitespace-nowrap shadow-xl items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#25D366]" />
            <span>WhatsApp • {WHATSAPP_BUSINESS_DISPLAY}</span>
          </span>
        </a>
      </div>
    </div>
  )
}
