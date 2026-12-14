"use client";

import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Play,
  Eye,
  Sparkles,
  ArrowRight,
  RefreshCcw,
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { TrendingVideoSkeleton } from "./TrendingVideoSkeleton";
import { fetchTrendingReels } from "@/Redux/Slices/propertiesSlice";
import VideoModal from "./VideoModel";
import { CardReveal, SectionReveal } from "@/components/ui/HomeReveal";

function VideoCard({ video, onPlay }) {
  const authorInitial = video.author ? video.author.trim().charAt(0).toUpperCase() : "V";
  const propertyTypeLabel = video.propertyType
    ? video.propertyType.charAt(0).toUpperCase() + video.propertyType.slice(1)
    : "Reel";

  return (
    <div
      onClick={() => onPlay(video)}
      className="group relative flex flex-col aspect-[9/15] sm:aspect-[9/16] rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-900 hover:border-slate-400 hover:shadow-xl hover:shadow-slate-900/10 transition-all duration-300 cursor-pointer select-none"
    >
      {/* Background Poster Image */}
      <Image
        src={video.image || "/placeholder.svg"}
        alt={video.title || "Trending video"}
        fill
        unoptimized
        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 16vw"
        className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
      />

      {/* Gradient Scrims for Readability and Contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90 pointer-events-none" />

      {/* Top Badges Row */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 gap-1">
        {/* Dynamic Yield / Promotion Badge or Views Pill */}
        {video.badge ? (
          <div className="bg-gradient-to-r from-[#1E293B] to-[#0F172A] text-white text-[8px] sm:text-[9px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 shadow-xs uppercase tracking-wider">
            <Sparkles className="w-2.5 h-2.5 fill-white text-white" />
            <span>{video.badge}</span>
          </div>
        ) : (
          <div className="bg-black/60 backdrop-blur-md text-white text-[9px] sm:text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/15 shadow-2xs">
            <Eye className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
            <span>{video.views || "1K Views"}</span>
          </div>
        )}

        {/* Property Type Badge */}
        <span className="bg-[#1E293B] text-white text-[8px] sm:text-[9px] font-semibold px-1.5 py-0.5 rounded-full shadow-2xs uppercase tracking-wider shrink-0">
          {propertyTypeLabel}
        </span>
      </div>

      {/* Center Play Icon with Glassmorphism Effect */}
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/25 backdrop-blur-md border border-white/50 flex items-center justify-center text-white shadow-lg group-hover:scale-115 group-hover:bg-[#1E293B] group-hover:border-[#1E293B] transition-all duration-300">
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white text-white translate-x-0.5" />
        </div>
      </div>

      {/* Bottom Video & Creator Details */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex flex-col gap-1">
        <h3 className="text-white font-semibold text-[11px] sm:text-xs md:text-sm line-clamp-2 leading-tight drop-shadow-sm group-hover:text-slate-200 transition-colors">
          {video.title}
        </h3>

        <div className="flex items-center gap-1.5 pt-0.5">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-tr from-[#1E293B] to-[#475569] text-white flex items-center justify-center text-[8px] sm:text-[9px] font-semibold border border-white/40 shadow-xs shrink-0">
            {authorInitial}
          </div>
          <span className="text-[10px] sm:text-[11px] text-white/90 font-medium truncate drop-shadow-xs">
            {video.author}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function TrendingVideos() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { reelsvideo, reelloading, reelerror } = useSelector(
    (state) => state.properties
  );
  const wishlistIds = useSelector((state) => state.wishlist?.ids || []);

  const [activeVideo, setActiveVideo] = useState(null);

  // Airbnb & Booking.com style personalization: gently prioritize user's saved wishlist stays
  const personalizedReels = useMemo(() => {
    if (!reelsvideo || !Array.isArray(reelsvideo)) return [];
    if (!wishlistIds || wishlistIds.length === 0) return reelsvideo;

    const wishlistSet = new Set(
      wishlistIds.map((item) => String(item?.propertyId || item).toLowerCase())
    );

    return [...reelsvideo].sort((a, b) => {
      const aWish = wishlistSet.has(String(a.id || a._id).toLowerCase());
      const bWish = wishlistSet.has(String(b.id || b._id).toLowerCase());
      if (aWish && !bWish) return -1;
      if (!aWish && bWish) return 1;
      return (b.effectiveScore || 0) - (a.effectiveScore || 0);
    });
  }, [reelsvideo, wishlistIds]);

  useEffect(() => {
    dispatch(fetchTrendingReels());
  }, [dispatch]);

  return (
    <section className="w-full py-4 sm:py-6 md:py-8 bg-white">
      <SectionReveal className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Airbnb-style Section Header: Left Title + Right View Shorts CTA */}
        <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
          <h2 className="text-[17px] sm:text-xl md:text-[22px] font-semibold text-neutral-900 tracking-tight leading-snug">
            Trending Videos &amp; Shorts
          </h2>

          <button
            type="button"
            onClick={() => router.push("/shorts")}
            aria-label="View shorts"
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200/80 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-900 shrink-0 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group"
          >
            <Play className="w-3.5 h-3.5 fill-slate-900 text-slate-900" />
            <span>View Shorts</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-700 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Loading Skeleton (Horizontal Carousel Layout for both Mobile and Desktop) */}
        {reelloading && (
          <div className="flex gap-2.5 sm:gap-3.5 overflow-hidden w-full py-2">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="basis-[42%] sm:basis-[28%] md:basis-[22%] lg:basis-[18%] xl:basis-[15.5%] shrink-0"
              >
                <TrendingVideoSkeleton />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {reelerror && (
          <div className="py-10 text-center">
            <p className="text-sm text-neutral-500">
              Unable to load trending videos right now.
            </p>
            <button
              type="button"
              onClick={() => dispatch(fetchTrendingReels())}
              className="mt-3 inline-flex items-center gap-1 text-xs text-[#1E293B] font-semibold hover:underline"
            >
              <RefreshCcw className="w-3 h-3" /> Retry
            </button>
          </div>
        )}

        {/* Trending Videos Carousel */}
        {!reelloading && personalizedReels && personalizedReels.length > 0 && (
          <div className="relative py-1">
            <Carousel
              opts={{
                align: "start",
                dragFree: true,
              }}
              className="w-full"
            >
              <CarouselContent className="-ml-2.5 sm:-ml-3.5">
                {personalizedReels.map((video, idx) => (
                  <CarouselItem
                    key={video.id || video._id || video.videoUrl}
                    className="pl-2.5 sm:pl-3.5 basis-[42%] sm:basis-[28%] md:basis-[22%] lg:basis-[18%] xl:basis-[15.5%]"
                  >
                    <CardReveal index={idx}>
                      <VideoCard video={video} onPlay={(v) => setActiveVideo(v)} />
                    </CardReveal>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="hidden sm:flex -left-4 sm:-left-5 bg-white border border-neutral-200 text-neutral-700 hover:text-black shadow-md hover:scale-105" />
              <CarouselNext className="hidden sm:flex -right-4 sm:-right-5 bg-white border border-neutral-200 text-neutral-700 hover:text-black shadow-md hover:scale-105" />
            </Carousel>
          </div>
        )}
      </SectionReveal>

      {/* Controlled Video Player Modal */}
      {activeVideo && (
        <VideoModal
          isOpen={!!activeVideo}
          onClose={() => setActiveVideo(null)}
          videoUrl={activeVideo.videoUrl}
          thumbnailSrc={activeVideo.image}
          title={activeVideo.title}
          author={activeVideo.author}
        />
      )}
    </section>
  );
}
