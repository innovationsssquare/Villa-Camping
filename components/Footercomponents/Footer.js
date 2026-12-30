"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  setselectedLocationId,
  fetchdestination,
} from "@/Redux/Slices/propertiesSlice";
import {
  MapPin,
  Phone,
  Mail,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  ShieldCheck,
  CreditCard,
  HeartHandshake,
  CheckCircle2,
  Smartphone,
  Star,
  Zap,
  Tag,
  MessageCircle,
  Globe,
  Compass,
} from "lucide-react";
import Footerlogo from "@/public/Productasset/Logoicon.png";
import HeaderLogo from "@/public/Productasset/mainlogo_clean.png";
import {
  GUEST_APP_PLAY_STORE_URL,
  HOST_APP_PLAY_STORE_URL,
} from "@/lib/socialLinks";

export default function Footer() {
  const dispatch = useDispatch();
  const router = useRouter();

  const { destinationData, destinationLoading, destinationFetched } = useSelector(
    (state) => state.properties
  );

  useEffect(() => {
    if (!destinationFetched && !destinationLoading) {
      dispatch(fetchdestination());
    }
  }, [dispatch, destinationFetched, destinationLoading]);

  const handleDestinationClick = (namePrefix) => {
    const matched = destinationData?.find((dest) =>
      dest.name?.toLowerCase().includes(namePrefix.toLowerCase())
    );
    if (matched) {
      dispatch(setselectedLocationId(matched._id));
    }
    router.push("/search-your-gateway");
  };

  const socialChannels = [
    {
      id: "instagram",
      name: "Instagram",
      url: "https://www.instagram.com/thevillacamp/",
      icon: Instagram,
      color: "#E1306C",
      bgColor: "#FFF1F2",
      borderColor: "#FCE7F3",
    },
    {
      id: "youtube",
      name: "YouTube",
      url: "https://www.youtube.com/@Thevillacamp",
      icon: Youtube,
      color: "#FF0000",
      bgColor: "#FEF2F2",
      borderColor: "#FEE2E2",
    },
    {
      id: "facebook",
      name: "Facebook",
      url: "https://www.facebook.com/profile.php?id=61594403481188",
      icon: Facebook,
      color: "#1877F2",
      bgColor: "#EFF6FF",
      borderColor: "#DBEAFE",
    },
    {
      id: "x",
      name: "X",
      url: "https://x.com/Thevillacamp",
      icon: Twitter,
      color: "#0F172A",
      bgColor: "#F8FAFC",
      borderColor: "#E2E8F0",
    },
  ];

  return (
    <footer className="w-full">
      {/* =========================================================================
          MOBILE VIEW (< md): Light Clean Editorial Footer
         ========================================================================= */}
      <div className="block md:hidden w-full bg-[#F8FAFC] border-t border-slate-200 pt-8 pb-28 text-slate-700 transition-colors">
        <div className="max-w-4xl mx-auto px-4 flex flex-col items-center justify-center text-center">
          {/* Header Logo */}
          <Link
            href="/"
            className="inline-flex items-center justify-center mb-4 transition-transform hover:scale-105 active:scale-95"
          >
            <Image
              src={HeaderLogo}
              alt="The Villa Camp"
              width={145}
              height={36}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>

          {/* Connect With Us */}
          <div className="flex flex-col items-center justify-center my-2">
            <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-[0.6px] mb-3">
              Connect With Us
            </span>

            <div className="flex items-center justify-center gap-3.5">
              {socialChannels.map((item) => {
                const IconComponent = item.icon;
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.name}`}
                    className="w-[42px] h-[42px] rounded-full bg-white border border-slate-200 flex items-center justify-center transition-all duration-200 hover:scale-110 hover:border-slate-300 active:scale-95 shadow-xs cursor-pointer"
                  >
                    <IconComponent
                      className="w-5 h-5 transition-transform duration-200"
                      style={{ color: item.color }}
                    />
                  </a>
                );
              })}
            </div>
          </div>

          {/* One-Line Short Description with Government of India MSME / UDYAM & GSTIN */}
          <div className="my-3 px-3 space-y-1">
            <p className="text-[11px] text-slate-600 font-medium leading-relaxed max-w-2xl flex items-center justify-center flex-wrap gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 inline" />
              <span>
                Govt. of India MSME (UDYAM) Registered Enterprise • Verified Luxury Stays & Certified Caretakers across Maharashtra.
              </span>
            </p>
            <p className="text-[10px] text-slate-500 font-medium tracking-[0.2px]">
              THEVILLACAMP • GSTIN: 27DHWPA0576F1Z5 • UDYAM-MH-26-0980458
            </p>
          </div>

          {/* Minimal Quick Navigation & Legal Links */}
          <div className="flex items-center justify-center flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-slate-600 my-2">
            <Link
              href="/villas-in-lonavala"
              className="text-slate-800 hover:text-[#1E293B] font-medium transition-colors"
            >
              Villas in Lonavala
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/villas-in-lonavala/under-5k"
              className="hover:text-slate-900 transition-colors"
            >
              Under ₹5K
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/villas-in-lonavala/under-10k"
              className="hover:text-slate-900 transition-colors"
            >
              Under ₹10K
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/villas-in-lonavala/under-15k"
              className="hover:text-slate-900 transition-colors"
            >
              Under ₹15K
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/experiences"
              className="hover:text-slate-900 transition-colors"
            >
              Experiences
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/services"
              className="hover:text-slate-900 transition-colors"
            >
              Services
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/become-host"
              className="text-slate-800 hover:text-[#1E293B] font-medium transition-colors"
            >
              Become a Host
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <a
              href={GUEST_APP_PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-800 hover:text-[#1E293B] font-medium transition-colors"
            >
              Guest App
            </a>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <a
              href={HOST_APP_PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-800 hover:text-[#1E293B] font-medium transition-colors"
            >
              Host App
            </a>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <a
              href="tel:+918669186483"
              className="hover:text-slate-900 transition-colors"
            >
              +91 86691 86483
            </a>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <a
              href="tel:+917588166017"
              className="hover:text-slate-900 transition-colors"
            >
              +91 75881 66017
            </a>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <a
              href="https://wa.me/917588166017?text=Hi%20The%20Villa%20Camp%2C%20I%20have%20an%20inquiry"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 transition-colors"
            >
              WhatsApp
            </a>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/privacy-policy"
              className="hover:text-slate-900 transition-colors"
            >
              Privacy
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/terms-of-service"
              className="hover:text-slate-900 transition-colors"
            >
              Terms
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/cancellation-policy"
              className="hover:text-slate-900 transition-colors"
            >
              Cancellations
            </Link>
            <span className="text-slate-300" aria-hidden="true">•</span>
            <Link
              href="/delete-account"
              className="hover:text-slate-900 transition-colors"
            >
              Delete Account
            </Link>
          </div>

          {/* Domain Button & Copyright */}
          <div className="mt-3 pt-3 border-t border-slate-200 w-full flex flex-col items-center justify-center gap-1.5">
            <a
              href="https://thevillacamp.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1 px-2 rounded-lg text-slate-900 hover:text-[#1E293B] transition-colors active:scale-95"
            >
              <Globe className="w-3.5 h-3.5 text-[#1E293B]" />
              <span className="text-[13px] font-semibold tracking-[0.3px]">
                thevillacamp.in
              </span>
            </a>

            <p className="text-[11px] text-slate-600 font-normal">
              © {new Date().getFullYear()} The Villa Camp. All rights reserved.
            </p>
          </div>
        </div>
      </div>

      {/* =========================================================================
          DESKTOP VIEW (>= md): Dark Grey Slate Editorial Layout
         ========================================================================= */}
      <div className="hidden md:block relative w-full bg-[#1E293B] text-slate-100 overflow-hidden pt-12 md:pt-16 pb-16 md:pb-8 border-t border-slate-700/80">
        {/* Background Ambient Radial Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[350px] bg-gradient-to-b from-slate-700/25 via-slate-800/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* =========================================================================
            Top Mobile App Promotion Banner
           ========================================================================= */}
        <div className="relative rounded-3xl bg-[#0F172A]/85 border border-slate-700/80 p-5 sm:p-7 md:p-9 mb-10 sm:mb-14 shadow-lg overflow-hidden">
          {/* Subtle Slate Glow inside banner */}
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-slate-700/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -top-10 w-48 h-48 bg-slate-700/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            {/* Left Column: Heading, Perks & Value Props */}
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-white text-[11px] sm:text-xs font-semibold mb-3 shadow-2xs">
                <Smartphone className="w-3.5 h-3.5 text-white" />
                <span>The Villa Camp Mobile App</span>
                <span className="w-1 h-1 rounded-full bg-slate-400 mx-0.5" />
                <span className="text-slate-300 font-normal">iOS & Android</span>
              </div>

              <h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-white tracking-tight leading-snug">
                Experience Luxury Getaways at Your Fingertips
              </h3>

              <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                Book private pool villas faster, unlock exclusive mobile-only deals, receive instant WhatsApp gate passes, and chat 24/7 directly with estate caretakers.
              </p>

              {/* App Perks Badges */}
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] sm:text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 font-medium">
                  <Tag className="w-3.5 h-3.5 text-white" />
                  <span>Up to 15% In-App Member Rates</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 font-medium">
                  <Zap className="w-3.5 h-3.5 text-white" />
                  <span>Instant Digital Check-In</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 font-medium">
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                  <span>Direct Caretaker Chat</span>
                </span>
              </div>
            </div>

            {/* Right Column: Clean White Surface Download Buttons & Rating */}
            <div className="flex flex-col gap-2.5 w-full sm:w-auto min-w-[205px] lg:shrink-0">
              {/* Apple App Store */}
              <a
                href="https://apps.apple.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-white transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <svg className="w-6 h-6 fill-[#0F172A] shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.65 1.35-.58.66-1.09 1.73-.95 2.75 1 .08 2.06-.5 2.68-1.25z"/>
                </svg>
                <div className="text-left">
                  <span className="block text-[9px] text-slate-600 uppercase tracking-wider leading-none">Download on the</span>
                  <span className="block text-xs sm:text-sm font-semibold text-[#0F172A] tracking-tight mt-0.5">
                    App Store
                  </span>
                </div>
              </a>

              {/* The Villa Camp Guest App - Google Play Store */}
              <a
                href={GUEST_APP_PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get The Villa Camp App on Google Play"
                className="group flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-white transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <svg className="w-5 h-5 fill-[#0F172A] shrink-0 ml-0.5" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.793 12 3.61 22.186a2.38 2.38 0 0 1-.61-.958V2.772c.162-.358.376-.684.61-.958zm11.242 11.244l2.508-2.508L4.85 3.398l9.999 9.66zm0 1.884L4.85 24.602l12.509-7.152-2.508-2.508zm1.53-1.53l3.522 2.013c1.07.612 1.07 1.609 0 2.221l-3.522 2.013 2.13-2.13-2.13-2.117z"/>
                </svg>
                <div className="text-left ml-0.5">
                  <span className="block text-[9px] text-slate-600 uppercase tracking-wider leading-none">The Villa Camp • Play Store</span>
                  <span className="block text-xs sm:text-sm font-semibold text-[#0F172A] tracking-tight mt-0.5">
                    Google Play
                  </span>
                </div>
              </a>

              {/* Villacamp Host App - Google Play Store */}
              <a
                href={HOST_APP_PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get Villacamp Host App on Google Play"
                className="group flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-white transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <svg className="w-5 h-5 fill-[#0F172A] shrink-0 ml-0.5" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.793 12 3.61 22.186a2.38 2.38 0 0 1-.61-.958V2.772c.162-.358.376-.684.61-.958zm11.242 11.244l2.508-2.508L4.85 3.398l9.999 9.66zm0 1.884L4.85 24.602l12.509-7.152-2.508-2.508zm1.53-1.53l3.522 2.013c1.07.612 1.07 1.609 0 2.221l-3.522 2.013 2.13-2.13-2.13-2.117z"/>
                </svg>
                <div className="text-left ml-0.5">
                  <span className="block text-[9px] text-slate-600 uppercase tracking-wider leading-none">Villacamp Host • Play Store</span>
                  <span className="block text-xs sm:text-sm font-semibold text-[#0F172A] tracking-tight mt-0.5">
                    Google Play
                  </span>
                </div>
              </a>

              {/* Social Proof Subtext */}
              <div className="flex items-center justify-between px-1 text-[10px] text-slate-300">
                <div className="flex items-center gap-1 text-white font-semibold">
                  <Star className="w-3 h-3 fill-white text-white" />
                  <span>4.9 Rating</span>
                </div>
                <span className="text-slate-500" aria-hidden="true">•</span>
                <span className="text-slate-300">50K+ Installs</span>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            Main Footer Navigation Grid
           ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 lg:gap-10 pb-10 sm:pb-12 border-b border-slate-700/80">
          {/* Column 1 & 2: Brand Identity & Contact */}
          <div className="sm:col-span-2 lg:col-span-2 flex flex-col justify-between">
            <div>
              {/* Brand Header */}
              <Link href="/" className="inline-flex items-center gap-2.5 mb-3 group">
                <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white border border-slate-200 p-1.5 flex items-center justify-center group-hover:border-white transition-colors shadow-xs">
                  <Image
                    src={Footerlogo}
                    alt="The Villa Camp Logo"
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
                <div>
                  <span className="text-base sm:text-lg font-semibold text-white tracking-tight">
                    The Villa <span className="text-slate-300">Camp</span>
                  </span>
                  <span className="block text-[10px] text-slate-400 font-medium -mt-1 tracking-wider uppercase">
                    Luxury Stays & Getaways
                  </span>
                </div>
              </Link>

              {/* Brand Summary */}
              <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed mb-4 max-w-sm">
                Lonavala’s premier luxury staycation platform. Discover handpicked private pool villas, lakeside glamping tents, and secluded mountain chalets across Lonavala, Pawna Lake, and Khandala.
              </p>

              {/* Contact Information */}
              <div className="space-y-2.5 mb-5 text-[11px] sm:text-xs text-slate-300">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-white shrink-0 mt-0.5" />
                  <span>Apti, Pavananagar, Mawal, Lonavala, Maharashtra 410401</span>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Phone className="w-4 h-4 text-white shrink-0" />
                  <a
                    href="tel:+918669186483"
                    className="text-white hover:text-slate-300 transition-colors font-medium"
                  >
                    +91 86691 86483
                  </a>
                  <span className="text-slate-500" aria-hidden="true">•</span>
                  <a
                    href="tel:+917588166017"
                    className="text-white hover:text-slate-300 transition-colors font-medium"
                  >
                    +91 75881 66017
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <a
                    href="https://wa.me/917588166017?text=Hi%20The%20Villa%20Camp%2C%20I%20have%20an%20inquiry"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-emerald-300 transition-colors font-medium"
                  >
                    WhatsApp Inquiry: +91 75881 66017
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-white shrink-0" />
                  <a
                    href="mailto:info@thevillacamp.com"
                    className="text-white hover:text-slate-300 transition-colors font-medium"
                  >
                    info@thevillacamp.com
                  </a>
                </div>
              </div>
            </div>

            {/* Social Media Links */}
            <div className="pt-2">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                Connect With Us
              </span>
              <div className="flex items-center gap-2">
                <a
                  href="https://www.instagram.com/thevillacamp/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:text-[#0F172A] hover:bg-white hover:border-white transition-all hover:scale-105"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61594403481188"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:text-[#0F172A] hover:bg-white hover:border-white transition-all hover:scale-105"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href="https://x.com/Thevillacamp"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (formerly Twitter)"
                  className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:text-[#0F172A] hover:bg-white hover:border-white transition-all hover:scale-105"
                >
                  <Twitter className="w-4 h-4" />
                </a>
                <a
                  href="https://www.youtube.com/@Thevillacamp"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center text-slate-200 hover:text-[#0F172A] hover:bg-white hover:border-white transition-all hover:scale-105"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 3: Top Destinations (Dynamic with Redux Handler) */}
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-white uppercase tracking-wider mb-3.5 sm:mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Top Getaways
            </h4>
            <ul className="space-y-2 text-[11px] sm:text-xs">
              <li>
                <Link
                  href="/villas-in-lonavala"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Villas in Lonavala</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/under-5k"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Villas Under ₹5K</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/under-10k"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Villas Under ₹10K</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/under-15k"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Villas Under ₹15K</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/private-pool"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Private Pool Villas</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/pet-friendly"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Pet-Friendly Villas</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/villas-in-lonavala/near-pawna-lake"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Villas Near Pawna Lake</span>
                </Link>
              </li>
              <li>
                <button
                  onClick={() => handleDestinationClick("Pawna")}
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all text-left bg-transparent border-none p-0 cursor-pointer flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Pawna Lake Camps</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleDestinationClick("Kamshet")}
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all text-left bg-transparent border-none p-0 cursor-pointer flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Kamshet Cottages</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleDestinationClick("Malavli")}
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all text-left bg-transparent border-none p-0 cursor-pointer flex items-center gap-1.5 group"
                >
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">›</span>
                  <span>Malavli Retreats</span>
                </button>
              </li>
              <li>
                <Link
                  href="/search-your-gateway"
                  className="inline-flex items-center gap-1 text-white font-semibold hover:underline pt-1"
                >
                  <Compass className="w-3 h-3" />
                  <span>Search on Map</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Browse Categories */}
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-white uppercase tracking-wider mb-3.5 sm:mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Stay Types
            </h4>
            <ul className="space-y-2 text-[11px] sm:text-xs">
              <li>
                <Link
                  href="/category/Villa"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Private Pool Villas
                </Link>
              </li>
              <li>
                <Link
                  href="/category/Camping"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Lakeside Camping & Tents
                </Link>
              </li>
              <li>
                <Link
                  href="/category/Cottage"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Scenic Wooden Cottages
                </Link>
              </li>
              <li>
                <Link
                  href="/category/Hotel"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Resorts & Boutique Hotels
                </Link>
              </li>
              <li>
                <Link
                  href="/shorts"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-flex items-center gap-1"
                >
                  <span>Trending Video Shorts</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Guest & Company */}
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-white uppercase tracking-wider mb-3.5 sm:mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Company
            </h4>
            <ul className="space-y-2 text-[11px] sm:text-xs">
              <li>
                <Link
                  href="/about"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  About Our Story
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  24/7 Guest Support
                </Link>
              </li>
              <li>
                <Link
                  href="/become-host"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-flex items-center gap-1 font-semibold"
                >
                  <span>List Your Property</span>
                  <span className="text-[9px] bg-white text-[#0F172A] px-1.5 py-0.2 rounded-full font-semibold">Free</span>
                </Link>
              </li>
              <li>
                <a
                  href={GUEST_APP_PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-flex items-center gap-1.5"
                >
                  <span>The Villa Camp App</span>
                  <span className="text-[9px] bg-slate-800 border border-slate-600 text-slate-200 px-1.5 py-0.2 rounded-full font-semibold">Play Store</span>
                </a>
              </li>
              <li>
                <a
                  href={HOST_APP_PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-flex items-center gap-1.5"
                >
                  <span>Villacamp Host App</span>
                  <span className="text-[9px] bg-slate-800 border border-slate-600 text-slate-200 px-1.5 py-0.2 rounded-full font-semibold">Play Store</span>
                </a>
              </li>
              <li>
                <Link
                  href="/experiences"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Curated Experiences
                </Link>
              </li>
              <li>
                <Link
                  href="/category/all"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Special Offers & Deals
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 6: Policies & Trust */}
          <div>
            <h4 className="text-xs sm:text-sm font-semibold text-white uppercase tracking-wider mb-3.5 sm:mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Policies & Safety
            </h4>
            <ul className="space-y-2 text-[11px] sm:text-xs">
              <li>
                <Link
                  href="/cancellation-policy"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Cancellation Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-of-service"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/delete-account"
                  className="text-slate-300 hover:text-white hover:translate-x-1 transition-all inline-block"
                >
                  Delete Account
                </Link>
              </li>
              <li>
                <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-semibold pt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>100% Verified Inspection</span>
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* =========================================================================
            Trust Signals Bar (Pill Badges)
           ========================================================================= */}
        <div className="py-6 border-b border-slate-700/80 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="flex items-center justify-center gap-2 text-slate-200 text-[11px] sm:text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-white shrink-0" />
            <span>100% Verified Stays</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-slate-200 text-[11px] sm:text-xs font-medium">
            <CreditCard className="w-4 h-4 text-white shrink-0" />
            <span>Secure 256-Bit Payments</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-slate-200 text-[11px] sm:text-xs font-medium">
            <HeartHandshake className="w-4 h-4 text-white shrink-0" />
            <span>Best Rate Direct Guarantee</span>
          </div>
          <div className="flex items-center justify-center gap-2 text-slate-200 text-[11px] sm:text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
            <span>24/7 Live On-Ground Care</span>
          </div>
        </div>

        {/* =========================================================================
            Bottom Bar: Copyright & Legal
           ========================================================================= */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-[11px] sm:text-xs text-slate-400">
          <div>
            <p>© {new Date().getFullYear()} The Villa Camp. All rights reserved.</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Handcrafted for unforgettable weekend retreats across Maharashtra.
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              THEVILLACAMP • GSTIN: 27DHWPA0576F1Z5 • UDYAM-MH-26-0980458
            </p>
          </div>

          <div className="flex items-center gap-4 text-[11px] sm:text-xs">
            <Link
              href="/privacy-policy"
              className="text-slate-300 hover:text-white transition-colors"
            >
              Privacy
            </Link>
            <span className="text-slate-500" aria-hidden="true">•</span>
            <Link
              href="/terms-of-service"
              className="text-slate-300 hover:text-white transition-colors"
            >
              Terms
            </Link>
            <span className="text-slate-500" aria-hidden="true">•</span>
            <Link
              href="/cancellation-policy"
              className="text-slate-300 hover:text-white transition-colors"
            >
              Cancellations
            </Link>
            <span className="text-slate-500" aria-hidden="true">•</span>
            <Link
              href="/delete-account"
              className="text-slate-300 hover:text-white transition-colors"
            >
              Delete Account
            </Link>
          </div>
        </div>
        </div>
      </div>
    </footer>
  );
}
