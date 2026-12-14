"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import { SectionReveal } from "@/components/ui/HomeReveal";

const features = [
  {
    id: 1,
    title: "Higher revenue, low maintenance",
    description:
      "Dynamic pricing, design upgrades, and a dedicated sales manager working for your villa.",
  },
  {
    id: 2,
    title: "Access 8L+ verified travellers",
    description:
      "80% book directly with us, not through third-party platforms.",
  },
  {
    id: 3,
    title: "Hassle-free, end-to-end management",
    description:
      "Onboarding, staff training, marketing, and F&B, all handled.",
  },
  {
    id: 4,
    title: "Curated experiences",
    description:
      "Tailored F&B and celebratory experiences that turn guests into repeat bookers.",
  },
];

export default function ListYourProperty() {
  return (
    <section className="w-full py-8 sm:py-12 md:py-14 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 xl:gap-16 items-center">
          {/* Left Column: Luxury Villa Image */}
          <SectionReveal className="lg:col-span-6 w-full">
            <div className="relative aspect-[4/3] w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm border border-neutral-200/80 group">
              <Image
                src="/Homeasset/list-your-property.jpg"
                alt="Luxury Villa with Pool - List Your Property With Us"
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                priority={false}
              />
              {/* Ambient Vignette Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

              {/* Bottom Visual Badge matching WhyChooseUs */}
              <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white text-[10px] sm:text-xs font-semibold shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
                <span>Verified Host Program</span>
              </div>
            </div>
          </SectionReveal>

          {/* Right Column: Content & Features */}
          <SectionReveal delay={0.08} className="lg:col-span-6 w-full flex flex-col justify-center">
            {/* Eyebrow Badge - Matching WhyChooseUs & ShopbyCategory */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-slate-100 border border-slate-200 text-[#1E293B] text-[10px] sm:text-xs font-semibold mb-2 sm:mb-2.5 shadow-2xs self-start">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#1E293B]" />
              <span>Partner With Us</span>
              <span className="w-1 h-1 rounded-full bg-slate-400 mx-0.5" />
              <span className="text-neutral-600 font-normal">Host Community</span>
            </div>

            {/* Heading - App-Like Compact Typography */}
            <h2 className="text-lg sm:text-2xl md:text-3xl font-semibold text-neutral-900 tracking-tight leading-snug">
              List Your Property{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1E293B] to-[#475569]">
                With Us
              </span>
            </h2>

            {/* Subtitle */}
            <p className="text-[11px] sm:text-xs md:text-sm text-neutral-500 mt-1 sm:mt-1.5 mb-5 sm:mb-6 leading-relaxed max-w-lg">
              Join Maharashtra’s premier luxury villa collective. Maximize your rental income while we handle guest curation, operations, and marketing.
            </p>

            {/* Feature List */}
            <div className="space-y-3.5 sm:space-y-4 mb-6 sm:mb-8">
              {features.map((feature) => (
                <div key={feature.id} className="flex items-start gap-3 sm:gap-3.5">
                  {/* Brand Check Icon Badge */}
                  <div className="w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full bg-gradient-to-br from-[#1E293B] to-[#475569] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs shadow-slate-900/15">
                    <Check className="w-3.5 h-3.5 stroke-[3] text-white" />
                  </div>

                  {/* Feature Text */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-neutral-900 text-xs sm:text-sm md:text-base leading-snug">
                      {feature.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs md:text-sm leading-relaxed text-neutral-500 mt-0.5">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <div>
              <Link
                href="/become-host"
                className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#1E293B] to-[#0F172A] hover:from-[#0F172A] hover:to-[#0F172A] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-semibold text-xs sm:text-sm shadow-md shadow-slate-900/15 active:scale-[0.98] transition-all group cursor-pointer"
              >
                <span>List your villa now</span>
                <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </div>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
