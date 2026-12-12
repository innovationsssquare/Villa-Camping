"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useCallback,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  Heart,
  Share2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  MapPin,
  Star,
  Users,
  Sparkles,
  Check,
  Compass,
  Flame,
} from "lucide-react";
import { toggleWishlist, optimisticToggle } from "@/Redux/Slices/wishlistSlice";
import { useAuthModal } from "@/context/AuthModalContext";
import { getStoredUser } from "@/lib/auth";
import { getCategoryRouteName, getCleanPropertyType } from "@/lib/categoryUtils";

export default function VillaReel({ villas: rawVillas = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();

  // Redux Wishlist integration
  const wishlistIds = useSelector((state) => state.wishlist?.ids || []);

  // Airbnb & Booking.com style personalization: prioritize user's saved stays
  const villas = useMemo(() => {
    if (!rawVillas || !Array.isArray(rawVillas) || rawVillas.length === 0) return [];
    if (!wishlistIds || wishlistIds.length === 0) return rawVillas;

    const wishlistSet = new Set(
      wishlistIds.map((item) => String(item?.propertyId || item).toLowerCase())
    );

    return [...rawVillas].sort((a, b) => {
      const aId = String(a.id || a._id || "").toLowerCase();
      const bId = String(b.id || b._id || "").toLowerCase();
      const aWish = wishlistSet.has(aId);
      const bWish = wishlistSet.has(bId);
      if (aWish && !bWish) return -1;
      if (!aWish && bWish) return 1;
      return (b.effectiveScore || 0) - (a.effectiveScore || 0);
    });
  }, [rawVillas, wishlistIds]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const { openAuthModal } = useAuthModal();

  const containerRef = useRef(null);
  const videoRefs = useRef([]);
  const mountedVideosRef = useRef(new Set());
  const gestureCleanupRef = useRef(null);
  const isTerminatedRef = useRef(false);
  const isMutedRef = useRef(isMuted);
  const isScrolling = useRef(false);
  const lastTapRef = useRef(0);

  isMutedRef.current = isMuted;

  const currentVilla = villas[currentIndex] || null;

  const teardownVideoElement = useCallback((video) => {
    if (!video) return;
    try {
      video.pause();
      video.muted = true;
      video.currentTime = 0;
      video.removeAttribute("src");
      video.load();
    } catch {
      // Ignore media teardown errors
    }
  }, []);

  const clearGestureListeners = useCallback(() => {
    if (gestureCleanupRef.current) {
      try {
        gestureCleanupRef.current();
      } catch {
        // Ignore cleanup errors
      }
      gestureCleanupRef.current = null;
    }
  }, []);

  const pauseAllVideos = useCallback(() => {
    clearGestureListeners();
    mountedVideosRef.current.forEach((video) => {
      if (video) {
        try {
          video.pause();
        } catch {
          // Ignore pause errors
        }
      }
    });
    videoRefs.current.forEach((video) => {
      if (video) {
        try {
          video.pause();
        } catch {
          // Ignore pause errors
        }
      }
    });
  }, [clearGestureListeners]);

  // Hard stop and unload every video element (safe even after React nullifies callback refs on unmount)
  const stopAllVideos = useCallback(() => {
    isTerminatedRef.current = true;
    clearGestureListeners();
    mountedVideosRef.current.forEach((video) => teardownVideoElement(video));
    mountedVideosRef.current.clear();
    videoRefs.current.forEach((video) => teardownVideoElement(video));
    videoRefs.current = [];
  }, [clearGestureListeners, teardownVideoElement]);

  // Back navigation handler
  const handleBack = useCallback(() => {
    stopAllVideos();
    setIsPlaying(false);
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }, [router, stopAllVideos]);

  // Safe category navigation
  const navigateToProperty = useCallback(() => {
    if (!currentVilla) return;
    stopAllVideos();
    setIsPlaying(false);
    const id = currentVilla.id || currentVilla._id;
    const routeType = getCategoryRouteName(currentVilla);
    router.push(`/view-${routeType}/${id}`);
  }, [currentVilla, router, stopAllVideos]);

  const handleViewVilla = navigateToProperty;

  // Check if current villa is liked
  const isCurrentLiked = useMemo(() => {
    if (!currentVilla || !wishlistIds || !Array.isArray(wishlistIds)) return false;
    const propertyId = currentVilla.id || currentVilla._id;
    const propertyType = getCleanPropertyType(currentVilla);
    const key = `${propertyType.toLowerCase()}:${propertyId}`;
    const rawId = String(propertyId);
    return (
      wishlistIds.includes(rawId) ||
      wishlistIds.includes(key) ||
      wishlistIds.some((item) => item?.propertyId === rawId || item?.propertyId === propertyId)
    );
  }, [wishlistIds, currentVilla]);

  // Handle Wishlist Toggle
  const handleToggleWishlist = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!currentVilla) return;

      const currentUser = getStoredUser();
      if (!currentUser?._id || !currentUser?.token) {
        openAuthModal();
        return;
      }

      const propertyId = currentVilla.id || currentVilla._id;
      const propertyType = getCleanPropertyType(currentVilla);

      dispatch(
        optimisticToggle({
          propertyId,
          propertyType,
        })
      );

      dispatch(
        toggleWishlist({
          propertyId,
          propertyType,
          userId: currentUser._id,
        })
      );
    },
    [currentVilla, dispatch, openAuthModal]
  );

  // Format currency
  const formatRupee = (val) => {
    if (val == null) return "₹0";
    const num = typeof val === "object" ? val.weekend || val.weekday || 0 : Number(val);
    return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(num)}`;
  };

  // Slide navigation handlers
  const goToNext = useCallback(() => {
    if (currentIndex < villas.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsPlaying(true);
      setProgress(0);
      setCurrentTime(0);
    }
  }, [currentIndex, villas.length]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setIsPlaying(true);
      setProgress(0);
      setCurrentTime(0);
    }
  }, [currentIndex]);

  // 1. Critical layout + unmount cleanup: stop, mute, remove src and unload all tracked videos
  // before React finishes detaching DOM nodes / setting callback refs to null.
  useLayoutEffect(() => {
    isTerminatedRef.current = false;
    return () => {
      stopAllVideos();
    };
  }, [stopAllVideos]);

  // 2. Route change guard (handles App Router transitions, links, and hidden/cached layouts)
  useEffect(() => {
    if (pathname && !pathname.startsWith("/shorts")) {
      stopAllVideos();
      setIsPlaying(false);
    }
  }, [pathname, stopAllVideos]);

  // 3. Browser tab switch, backgrounding, navigation API, or back/forward popstate cleanup
  useEffect(() => {
    const handlePauseOnly = () => {
      pauseAllVideos();
      setIsPlaying(false);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handlePauseOnly();
      }
    };

    const handleExitStop = () => {
      stopAllVideos();
      setIsPlaying(false);
    };

    const handlePopState = () => {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/shorts")) {
        handleExitStop();
      } else {
        handlePauseOnly();
      }
    };

    const handlePageShow = (event) => {
      if (event.persisted && typeof window !== "undefined") {
        if (window.location.pathname.startsWith("/shorts")) {
          isTerminatedRef.current = false;
        } else {
          handleExitStop();
        }
      }
    };

    const handleNavigate = (event) => {
      try {
        const destUrl = event?.destination?.url;
        if (destUrl && !new URL(destUrl).pathname.startsWith("/shorts")) {
          handleExitStop();
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handleExitStop);
    window.addEventListener("beforeunload", handleExitStop);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("pageshow", handlePageShow);

    const navApi = typeof window !== "undefined" ? window.navigation : null;
    navApi?.addEventListener?.("navigate", handleNavigate);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handleExitStop);
      window.removeEventListener("beforeunload", handleExitStop);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("pageshow", handlePageShow);
      navApi?.removeEventListener?.("navigate", handleNavigate);
    };
  }, [pauseAllVideos, stopAllVideos]);

  // 4. Video playback management across indexes
  useEffect(() => {
    let cancelled = false;

    // Unload any previously rendered videos that left the sliding window
    mountedVideosRef.current.forEach((video) => {
      if (!video.isConnected) {
        teardownVideoElement(video);
        mountedVideosRef.current.delete(video);
      }
    });

    if (isTerminatedRef.current || (pathname && !pathname.startsWith("/shorts"))) {
      pauseAllVideos();
      return () => {
        cancelled = true;
      };
    }

    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (!video.getAttribute("src") && villas[index]?.videoUrl) {
        video.src = villas[index].videoUrl;
      }
      if (index === currentIndex) {
        video.muted = isMuted;
        if (isPlaying) {
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.catch((err) => {
              if (cancelled || isTerminatedRef.current || err?.name === "AbortError") {
                return;
              }

              // If autoplay policy requires a user gesture, mute first then resume
              video.muted = true;
              const mutedPromise = video.play();
              if (mutedPromise !== undefined) {
                mutedPromise.catch(() => {});
              }

              clearGestureListeners();

              const unmuteOnUserGesture = (event) => {
                clearGestureListeners();
                if (
                  cancelled ||
                  isTerminatedRef.current ||
                  !video.isConnected ||
                  (typeof window !== "undefined" && !window.location.pathname.startsWith("/shorts"))
                ) {
                  return;
                }
                const targetEl = event?.target;
                if (targetEl?.closest?.('a[href], [aria-label="Back"], [aria-label="Details"]')) {
                  return;
                }
                if (!isMutedRef.current) {
                  video.muted = false;
                }
              };

              window.addEventListener("pointerdown", unmuteOnUserGesture, { once: true });
              window.addEventListener("touchstart", unmuteOnUserGesture, { once: true });
              window.addEventListener("click", unmuteOnUserGesture, { once: true });
              window.addEventListener("keydown", unmuteOnUserGesture, { once: true });

              gestureCleanupRef.current = () => {
                window.removeEventListener("pointerdown", unmuteOnUserGesture);
                window.removeEventListener("touchstart", unmuteOnUserGesture);
                window.removeEventListener("click", unmuteOnUserGesture);
                window.removeEventListener("keydown", unmuteOnUserGesture);
              };
            });
          }
        } else {
          video.pause();
        }
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });

    return () => {
      cancelled = true;
      clearGestureListeners();
      const activeVideo = videoRefs.current[currentIndex];
      if (activeVideo) {
        try {
          activeVideo.pause();
        } catch {
          // Ignore pause errors
        }
      }
    };
  }, [
    currentIndex,
    isPlaying,
    isMuted,
    pathname,
    villas,
    clearGestureListeners,
    pauseAllVideos,
    teardownVideoElement,
  ]);

  // Time update progress tracker
  const handleTimeUpdate = (e) => {
    const video = e.target;
    if (video && video.duration) {
      setCurrentTime(video.currentTime || 0);
      setDuration(video.duration || 0);
      setProgress(((video.currentTime || 0) / video.duration) * 100);
    }
  };

  // Single Tap: Play / Pause
  const handleVideoClick = () => {
    setIsPlaying((prev) => !prev);
  };

  // Double Tap: Like Burst
  const handleVideoDoubleTap = (e) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      setShowHeartBurst(true);
      if (!isCurrentLiked) {
        handleToggleWishlist(e);
      }
      setTimeout(() => setShowHeartBurst(false), 900);
    }
    lastTapRef.current = now;
  };

  // Seek bar click
  const handleProgressClick = (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = (clickX / rect.width) * 100;
    const currentVideo = videoRefs.current[currentIndex];
    if (currentVideo && currentVideo.duration) {
      currentVideo.currentTime = (newPercent / 100) * currentVideo.duration;
      setProgress(newPercent);
    }
  };

  // Share handler
  const handleShare = async (e) => {
    e.stopPropagation();
    if (!currentVilla) return;

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareData = {
      title: currentVilla.name,
      text: `Check out ${currentVilla.name} in ${currentVilla.location} on TheVillaCamp!`,
      url: shareUrl,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedToast(true);
        setTimeout(() => setCopiedToast(false), 2200);
      } catch {
        // Clipboard error
      }
    }
  };

  // Keyboard Shortcuts (ArrowDown, ArrowUp, Space, M)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      if (e.key === "ArrowDown" || e.key === "j" || e.key === "PageDown") {
        e.preventDefault();
        goToNext();
      } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "PageUp") {
        e.preventDefault();
        goToPrev();
      } else if (e.key === " " || e.key === "k") {
        e.preventDefault();
        handleVideoClick();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        setIsMuted((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNext, goToPrev]);

  // Lock overscroll behavior to prevent native browser pull-to-refresh
  useEffect(() => {
    const origBodyOverscroll = document.body.style.overscrollBehaviorY;
    const origHtmlOverscroll = document.documentElement.style.overscrollBehaviorY;
    document.body.style.overscrollBehaviorY = "none";
    document.documentElement.style.overscrollBehaviorY = "none";

    return () => {
      document.body.style.overscrollBehaviorY = origBodyOverscroll;
      document.documentElement.style.overscrollBehaviorY = origHtmlOverscroll;
    };
  }, []);

  // Desktop Wheel listener with smooth slide throttling
  useEffect(() => {
    const handleWheel = (e) => {
      if (isScrolling.current) return;
      if (Math.abs(e.deltaY) < 30) return;

      isScrolling.current = true;
      if (e.deltaY > 0) {
        goToNext();
      } else {
        goToPrev();
      }
      setTimeout(() => {
        isScrolling.current = false;
      }, 450);
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener("wheel", handleWheel, { passive: true });
      return () => container.removeEventListener("wheel", handleWheel);
    }
  }, [goToNext, goToPrev]);

  // Touch gestures with cancelable check to prevent native pull-to-refresh
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let touchStartY = 0;
    let touchEndY = 0;

    const onTouchStart = (e) => {
      if (e.touches && e.touches[0]) {
        touchStartY = e.touches[0].clientY;
        touchEndY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        touchEndY = e.touches[0].clientY;
      }
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    const onTouchEnd = () => {
      if (isScrolling.current) return;
      const deltaY = touchStartY - touchEndY;
      if (Math.abs(deltaY) > 35) {
        isScrolling.current = true;
        if (deltaY > 0) {
          goToNext();
        } else {
          goToPrev();
        }
        setTimeout(() => {
          isScrolling.current = false;
        }, 450);
      }
    };

    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchmove", onTouchMove, { passive: false });
    container.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
    };
  }, [goToNext, goToPrev]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-[100dvh] bg-black overflow-hidden select-none z-50 flex flex-col justify-center items-center font-sans overscroll-none touch-none"
    >
      {/* 1. Ambient Blurred Backdrop (Desktop Dynamic Lighting) */}
      {currentVilla?.thumbnail ? (
        <div
          className="hidden md:block absolute inset-0 bg-cover bg-center blur-3xl opacity-25 scale-125 transition-all duration-700 pointer-events-none"
          style={{ backgroundImage: `url(${currentVilla.thumbnail})` }}
        />
      ) : (
        <div className="hidden md:block absolute inset-0 bg-gradient-to-b from-neutral-950 via-neutral-900 to-black pointer-events-none" />
      )}
      <div className="hidden md:block absolute inset-0 bg-black/60 pointer-events-none" />

      {/* 2. Top Header Navigation Bar */}
      <header className="absolute top-0 left-0 right-0 z-40 px-4 sm:px-8 py-3.5 flex items-center justify-between pointer-events-auto">
        {/* Left: Back to Previous / Home */}
        <button
          type="button"
          onClick={handleBack}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/15 transition-all cursor-pointer group"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="text-xs font-semibold hidden sm:inline">Back</span>
        </button>

        {/* Center: Live Shorts Badge */}
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-white shadow-xs">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <span className="text-xs font-semibold tracking-wide uppercase">
            Shorts
          </span>
        </div>

        {/* Right: Sound Toggle Button */}
        <button
          type="button"
          onClick={() => setIsMuted((prev) => !prev)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/15 transition-all cursor-pointer"
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <>
              <VolumeX className="w-4 h-4 text-white" />
              <span className="text-[11px] font-semibold hidden sm:inline">Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-white" />
              <span className="text-[11px] font-semibold hidden sm:inline">Sound On</span>
            </>
          )}
        </button>
      </header>

      {/* 3. Central Video Frame & Action Rail Container */}
      <div className="relative w-full h-full md:h-[calc(100vh-60px)] md:max-h-[840px] md:w-auto flex items-center justify-center">
        {/* Main 9:16 Video Player Card */}
        <div className="relative w-full h-full md:w-[410px] lg:w-[430px] md:aspect-[9/16] md:rounded-3xl overflow-hidden bg-neutral-950 shadow-2xl border-0 md:border md:border-white/15">
          {/* Active Reel Videos Stack with Smooth Vertical Slide Up/Down Effect */}
          {villas.map((villa, index) => {
            const offset = index - currentIndex;
            // Mount adjacent items so transitions animate smoothly
            if (Math.abs(offset) > 1) return null;

            const isActive = offset === 0;

            return (
              <div
                key={villa.id || villa._id}
                className={`absolute inset-0 w-full h-full transition-transform duration-500 ease-out will-change-transform ${
                  isActive ? "z-10" : "z-0 pointer-events-none"
                }`}
                style={{
                  transform: `translateY(${offset * 100}%)`,
                }}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[index] = el;
                    if (el) {
                      mountedVideosRef.current.add(el);
                    }
                  }}
                  src={villa.videoUrl}
                  poster={villa.thumbnail}
                  loop
                  playsInline
                  muted={isMuted}
                  preload={isActive ? "auto" : "metadata"}
                  onTimeUpdate={isActive ? handleTimeUpdate : undefined}
                  onClick={handleVideoClick}
                  onTouchStart={handleVideoDoubleTap}
                  className="w-full h-full object-cover cursor-pointer"
                />

                {/* Scrim Gradients for contrast */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40 pointer-events-none" />
              </div>
            );
          })}



          {/* Center Heart Burst Animation on Double Tap */}
          {showHeartBurst && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 animate-in zoom-in-50 fade-in duration-300">
              <div className="w-24 h-24 rounded-full bg-slate-900/90 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-2xl scale-125 animate-bounce">
                <Heart className="w-14 h-14 fill-white text-white drop-shadow-md" />
              </div>
            </div>
          )}

          {/* Paused Controls Overlay: Mute/Unmute Button Directly Above Play/Pause Button */}
          {currentVilla && !isPlaying && (
            <div
              onClick={handleVideoClick}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] transition-all cursor-pointer pointer-events-auto"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col items-center gap-3.5 animate-in zoom-in-95 fade-in duration-200"
              >
                {/* Mute / Unmute Button at the top of pause/play button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMuted((prev) => {
                      const next = !prev;
                      const v = videoRefs.current[currentIndex];
                      if (v) v.muted = next;
                      return next;
                    });
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/80 hover:bg-black text-white border border-white/20 shadow-2xl transition-all active:scale-95 cursor-pointer touch-manipulation"
                  aria-label={isMuted ? "Unmute Sound" : "Mute Sound"}
                >
                  {isMuted ? (
                    <>
                      <VolumeX className="w-4 h-4 text-white" />
                      <span className="text-xs font-semibold tracking-wide">Unmute Sound</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-white" />
                      <span className="text-xs font-semibold tracking-wide">Mute Sound</span>
                    </>
                  )}
                </button>

                {/* Central Play/Resume Button */}
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl transition-transform active:scale-90 cursor-pointer touch-manipulation"
                  aria-label="Play Reel"
                >
                  <Play className="w-8 h-8 fill-white translate-x-0.5 text-white" />
                </button>
              </div>
            </div>
          )}

          {/* Link Copied Notification */}
          {copiedToast && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-black/90 backdrop-blur-md text-white text-xs font-semibold px-4 py-2 rounded-full border border-white/20 shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-3">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Link copied to clipboard!</span>
            </div>
          )}

          {/* 4. Bottom Video Info & Booking CTA */}
          {currentVilla && (
            <div
              className="absolute bottom-0 left-0 right-0 z-20 p-4 sm:p-5 flex flex-col gap-2 pointer-events-none"
              style={{ paddingBottom: "max(3rem, calc(env(safe-area-inset-bottom) + 2.5rem))" }}
            >
              {/* Location Tag, Rating & Yield Promotion Badge */}
              <div className="flex items-center gap-2 flex-wrap">
                {(currentVilla.badge || currentVilla.reelBadge || currentVilla.customBadge) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-xs border border-white/25 uppercase tracking-wider">
                    <Sparkles className="w-3 h-3 fill-white text-white" />
                    <span>{currentVilla.badge || currentVilla.reelBadge || currentVilla.customBadge}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-semibold border border-white/10">
                  <MapPin className="w-3 h-3 text-white" />
                  <span>{currentVilla.location || "Maharashtra"}</span>
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-semibold border border-white/10">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{currentVilla.rating || 4.9}</span>
                  <span className="text-white/60">({currentVilla.reviews || 28})</span>
                </span>
              </div>

              {/* Title & Tagline */}
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-semibold text-white leading-snug drop-shadow-md truncate">
                  {currentVilla.name}
                </h2>
                <p className="text-xs text-white/80 font-medium line-clamp-1">
                  {currentVilla.guests ? `${currentVilla.guests} Guests` : "Private Stay"}
                  {currentVilla.amenities?.length > 0 && ` · ${currentVilla.amenities.slice(0, 3).join(" · ")}`}
                </p>
              </div>

              {/* Price */}
              <div className="flex items-center justify-between gap-3 pt-1 pointer-events-auto">
                <div className="flex flex-col">
                  <span className="text-xs text-white/70 font-medium">Starts from</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl sm:text-2xl font-semibold text-white leading-none">
                      {formatRupee(currentVilla.price)}
                    </span>
                    <span className="text-xs text-white/80 font-normal">/ night</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. Minimal Sleek Scrubber Bar (No Timing or Reel Count Text) */}
          {currentVilla && (
            <div
              className="absolute left-0 right-0 z-30 px-3 sm:px-4 pointer-events-auto"
              style={{ bottom: "max(0.65rem, calc(env(safe-area-inset-bottom) + 0.35rem))" }}
            >
              <div
                onClick={handleProgressClick}
                className="group relative h-1.5 sm:h-1 hover:h-2 w-full bg-white/20 rounded-full cursor-pointer transition-all backdrop-blur-xs flex items-center touch-manipulation"
              >
                <div
                  className="h-full bg-gradient-to-r from-white via-slate-200 to-white rounded-full relative transition-all duration-100"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-md border border-white/80 scale-0 group-hover:scale-100 transition-transform" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 6. Side Action Rail (Desktop & Mobile Unified Strip) */}
        <div
          className="absolute right-3 md:static md:right-auto md:bottom-auto md:ml-4 flex flex-col items-center gap-3 z-30 pointer-events-auto"
          style={{ bottom: "max(8rem, calc(env(safe-area-inset-bottom) + 7.5rem))" }}
        >
          {currentVilla && (
            <>
              {/* Wishlist Heart Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full backdrop-blur-md flex items-center justify-center transition-all duration-200 cursor-pointer shadow-lg active:scale-90 ${
                    isCurrentLiked
                      ? "bg-rose-500 text-white"
                      : "bg-black/60 hover:bg-black/80 text-white border border-white/20 hover:border-white/40"
                  }`}
                  aria-label="Wishlist"
                >
                  <Heart
                    className={`w-5 h-5 transition-transform ${
                      isCurrentLiked ? "fill-white scale-110" : "text-white"
                    }`}
                  />
                </button>
                <span className="text-[10px] sm:text-xs font-semibold text-white drop-shadow-xs">
                  {isCurrentLiked ? "Saved" : "Save"}
                </span>
              </div>

              {/* Share Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={handleShare}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 hover:border-white/40 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-lg active:scale-90"
                  aria-label="Share"
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <span className="text-[10px] sm:text-xs font-semibold text-white drop-shadow-xs">
                  Share
                </span>
              </div>

              {/* Quick Property Route Button */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={navigateToProperty}
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white border border-white/20 hover:border-white/40 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-lg active:scale-90"
                  aria-label="Details"
                >
                  <Compass className="w-5 h-5 text-white" />
                </button>
                <span className="text-[10px] sm:text-xs font-semibold text-white drop-shadow-xs">
                  Stay
                </span>
              </div>
            </>
          )}

          {/* Desktop Only: Previous Reel (↑) */}
          <div className="hidden md:flex flex-col items-center mt-2">
            <button
              type="button"
              onClick={goToPrev}
              disabled={currentIndex === 0}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md text-white border border-white/15 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer shadow-md active:scale-95"
              aria-label="Previous Reel"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop Only: Next Reel (↓) */}
          <div className="hidden md:flex flex-col items-center">
            <button
              type="button"
              onClick={goToNext}
              disabled={currentIndex >= villas.length - 1}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md text-white border border-white/15 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer shadow-md active:scale-95"
              aria-label="Next Reel"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
