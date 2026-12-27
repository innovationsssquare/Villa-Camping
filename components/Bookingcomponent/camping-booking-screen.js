"use client";

import { calculateStayGst, getSelectedUnitCount, buildSelectedStayItems, formatGstLabel } from "@/lib/gstUtils";

import { useEffect, useState } from "react";
import {
  FaArrowLeft,
  FaPhone,
  FaBell,
  FaUser,
  FaStar,
  FaCalendarAlt,
  FaUsers,
  FaBed,
  FaShieldAlt,
  FaPercent,
  FaInfoCircle,
  FaTimes,
  FaTicketAlt,
  FaArrowRight,
  FaGift,
  FaUtensils,
  FaFire,
  FaCoffee,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import CouponsDrawer from "@/components/Propertyviewcomponents/coupons-drawer";
import BookingDetailsDrawer from "@/components/Bookingcomponent/booking-details-drawer";
import PropertyEventSection from "@/components/Bookingcomponent/PropertyEventSection";
import EventDetailsModal from "@/components/Bookingcomponent/EventDetailsModal";
import { useDispatch, useSelector } from "react-redux";
import moment from "moment-timezone";
import { fetchproperty } from "@/Redux/Slices/propertiesSlice";
import Image from "next/image";
import {
  setAppliedCoupon,
  removeCoupon,
  setSpecialRequests,
  setAcceptedTerms,
} from "@/Redux/Slices/bookingSlice";
import confetti from "canvas-confetti";
import { RAZORPAY_LOGO_URL } from "@/lib/socialLinks";
import {
  calculateBasePriceForRange,
  useHolidayDates,
} from "@/lib/pricingUtils";
import { calculateCampingTentTotal } from "@/lib/calculateTentBasePrice";
import {
  calculateBookingPrice,
  doesCouponMatchPropertyType,
  getAvailabilityBlockReason,
} from "@/lib/bookingUtils";
import { Createbooking, Verifybooking } from "@/lib/API/Booking/Booking";
import { Getcampingavability } from "@/lib/API/category/Camping/Camping";
import { getBaseUrl } from "@/lib/API/Baseurl";
import { getCustomerAuthHeaders } from "@/lib/auth";
import { useToast } from "@/components/ui/toast-provider";
import Successmodal from "./Successmodal";
import VillaCampLoader from "../Loadercomponents/VillaCampLoader";
import Overlay from "./Overlay";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";
import { useRouter } from "next/navigation";
import { getDeviceId } from "@/lib/deviceId";

export default function CampingBookingPreviewScreen({ isOpen, onClose }) {
  const {
    checkin,
    checkout,
    selectedGuest,
    propertyId,
    categoryId,
    ownerId,
    propertyType,
    customerDetails,
    specialRequests,
    acceptedTerms,
    selectedTents: reduxSelectedTents = {},
  } = useSelector((state) => state.booking);
  const { property, loading, error } = useSelector((state) => state.properties);
  const dayTents = useSelector((state) => state.camping?.dayDetails?.tents || []);
  const holidayDates = useHolidayDates();
  const dispatch = useDispatch();
  const [openmodel, setopenmodal] = useState(false);
  const [open, setOpen] = useState(false);
  const [opensucessmodal, setOpensuccesmodal] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState(null);
  const [createdBookingData, setCreatedBookingData] = useState(null);
  const [loadingg, setloading] = useState(false);

  // Property Events state
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [eventAttendees, setEventAttendees] = useState(1);
  const [inspectingEvent, setInspectingEvent] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);

  const [currentStep, setCurrentStep] = useState("overview");
  const [isCouponsDrawerOpen, setIsCouponsDrawerOpen] = useState(false);
  const [isBookingDetailsOpen, setIsBookingDetailsOpen] = useState(false);
  const appliedCoupon = useSelector((state) => state.booking.appliedCoupon);
  const { addToast } = useToast();
  const router = useRouter();

  const checkInDate = checkin ? new Date(checkin) : new Date();
  const checkOutDate = checkout
    ? new Date(checkout)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  const msPerDay = 1000 * 60 * 60 * 24;
  const nights = Math.max(
    1,
    Math.round((+checkOutDate - +checkInDate) / msPerDay)
  );
  const guestCounts = {
    adults: Number(selectedGuest?.adults ?? 2),
    // booking slice uses `childrenn` key; map it here safely
    children: Number(selectedGuest?.childrenn ?? 0),
    infants: Number(selectedGuest?.infants ?? 0),
  };

  const totalGuests =
    guestCounts.adults + guestCounts.children + guestCounts.infants;

  useEffect(() => {
    if (categoryId && propertyId) {
      dispatch(fetchproperty({ categoryId, propertyId }));
    }
  }, [dispatch, categoryId, propertyId]);

  useEffect(() => {
    if (!categoryId && !propertyId) {
      setopenmodal(true);
    }
  }, [categoryId, propertyId]);

  useEffect(() => {
    if (!appliedCoupon) return;
    if (!appliedCoupon._id && !appliedCoupon.couponId && !appliedCoupon.id) {
      dispatch(removeCoupon());
      return;
    }
    if (propertyId) {
      if (appliedCoupon.property && appliedCoupon.property.toString() !== propertyId.toString()) {
        dispatch(removeCoupon());
        return;
      }
      if (!doesCouponMatchPropertyType(appliedCoupon.propertyTypes, propertyType || "Camping")) {
        dispatch(removeCoupon());
        return;
      }
    }
    getDeviceId().then((did) => {
      if (did && Array.isArray(appliedCoupon.devicesUsed) && appliedCoupon.devicesUsed.includes(did)) {
        dispatch(removeCoupon());
      }
    });
  }, [appliedCoupon, propertyId, propertyType, dispatch]);

  const getCustomerId = () => {
    try {
      if (typeof window === "undefined") return null;
      // adjust key if you use a different key
      const id =
        localStorage.getItem("thevilla_user_id") ||
        localStorage.getItem("customer_id") ||
        null;
      return id;
    } catch {
      return null;
    }
  };

  const hasSelectedTents = Object.values(reduxSelectedTents || {}).some(
    (t) => Number(t?.quantity || 0) > 0
  );
  const baseAmountForStay = hasSelectedTents
    ? calculateCampingTentTotal(
        reduxSelectedTents,
        dayTents,
        checkInDate?.toISOString(),
        checkOutDate?.toISOString(),
        holidayDates
      )
    : calculateBasePriceForRange(
        checkInDate?.toISOString(),
        checkOutDate?.toISOString(),
        property?.pricing ?? {},
        holidayDates
      );

  // Pass the precomputed basePrice into calculateBookingPrice (keeps your existing function)
  const { basePrice, discountAmount } = calculateBookingPrice(
    baseAmountForStay,
    1,
    appliedCoupon
  );

  useEffect(() => {
    if (totalGuests > 0) {
      setEventAttendees(totalGuests);
    }
  }, [totalGuests]);

  const activeEvents = (property?.events || []).filter(
    (e) => e.isActive !== false && (!e.endDate || new Date(e.endDate) >= new Date())
  );
  const selectedEvent = activeEvents.find((e) => e._id === selectedEventId) || null;
  const eventExtraCharge =
    selectedEvent && !selectedEvent.isIncludedInStay
      ? (Number(selectedEvent.pricePerPerson) || 0) * (Number(eventAttendees) || 1)
      : 0;
  const selectedTentQty = getSelectedUnitCount(reduxSelectedTents) || 1;
  const selectedStayItems = buildSelectedStayItems(reduxSelectedTents, nights || 1, basePrice || 0, {
    dayUnits: dayTents,
    unitTypeKey: "tentType",
    checkInISO: checkInDate?.toISOString(),
    checkOutISO: checkOutDate?.toISOString(),
    holidayDates,
    includeHolidays: true,
  });
  const {
    taxRate: dynamicTaxRate,
    taxableAmount,
    taxAmount: dynamicTaxAmount,
    totalAmount: finalPayableTotal,
  } = calculateStayGst({
    baseAmount: basePrice || 0,
    items: selectedStayItems,
    discountAmount: discountAmount || 0,
    mealExtraCharge: 0,
    eventExtraCharge,
    mealBillingMode: property?.mealBillingMode || "bundled",
    isSpecifiedPremises: Boolean(property?.isSpecifiedPremises),
    mealGstRate: property?.mealGstRate ?? null,
    eventGstRate: property?.eventGstRate ?? 18,
    mealIsCompositeAccommodationCharge: property?.mealIsCompositeAccommodationCharge ?? null,
    eventIsCompositeAccommodationCharge: Boolean(property?.eventIsCompositeAccommodationCharge),
    isCompositeAccommodationCharge: Boolean(property?.isCompositeAccommodationCharge),
    nights: nights || 1,
    quantity: selectedTentQty,
  });

  function formatRupee(amount) {
    if (amount == null || Number.isNaN(Number(amount))) return "₹0";
    // no decimal places - change maximumFractionDigits if needed
    const formatted = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(Number(amount));
    return `₹${formatted}`;
  }

  const handleNext = () => {
    if (currentStep === "overview") {
      setCurrentStep("policy");
    } else if (currentStep === "policy") {
      setCurrentStep("price");
    }
  };

  const handleBack = () => {
    if (currentStep === "policy") {
      setCurrentStep("overview");
    } else if (currentStep === "price") {
      setCurrentStep("policy");
    } else if (currentStep === "overview") {
      router.back();
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  const handleApplyCoupon = (coupon) => {
    dispatch(setAppliedCoupon(coupon));
    setIsCouponsDrawerOpen(false);
    confetti({ particleCount: 100, spread: 70, origin: { y: 1.2 } });
  };

  const handleRemoveCouponClick = () => {
    dispatch(removeCoupon());
  };

  const handleContinue = () => {
    if (!acceptedTerms) {
      addToast({
        title: "Terms & Conditions Required",
        description: "Please check the box below to accept the Terms & Conditions and Cancellation Policy.",
        variant: "destructive",
        duration: 3500,
      });
      const el = document.getElementById("terms-container-camping");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-[#1E293B]", "ring-offset-2");
        setTimeout(() => el.classList.remove("ring-2", "ring-[#1E293B]", "ring-offset-2"), 2500);
      }
      return;
    }
    setIsBookingDetailsOpen(true);
  };

  const handleProceedToPayment = async () => {
    setIsBookingDetailsOpen(false);
    setloading(true);

    if (!acceptedTerms) {
      addToast({
        title: "Terms & Conditions Required",
        description: "Please accept the terms and conditions to proceed with your booking.",
        variant: "destructive",
        duration: 2500,
      });
      setloading(false);
      return;
    }

    if (!finalPayableTotal || finalPayableTotal <= 0) {
      addToast({
        title: "Total Amount is required",
        description: "Please check the amount before proceeding.",
        variant: "destructive",
        duration: 1500,
      });
      setloading(false);
      return;
    }

    const normalizedType = String(propertyType || "camping").toLowerCase();
    let items = [];

    if (normalizedType === "villa") {
      items = [
        {
          unitType: "VillaUnit",
          unitId: propertyId,
          unitName: property?.name,
          quantity: 1,
          pricePerNight: Math.round(basePrice / nights),
          nights: nights,
          totalPrice: basePrice,
        },
      ];
    } else {
      items = Object.entries(reduxSelectedTents || {})
        .map(([tentType, t]) => {
          const qty = Number(t?.quantity || 0);
          if (qty <= 0) return null;
          const matchedTent = dayTents.find((dt) => dt.tentType === tentType);
          const wPrice = Number(matchedTent?.price?.weekday ?? t?.weekdayPrice ?? 0);
          const wePrice = Number(
            matchedTent?.price?.weekend ??
              matchedTent?.price?.weekday ??
              t?.weekendPrice ??
              wPrice
          );
          const tentTotal =
            qty *
            calculateBasePriceForRange(
              checkin,
              checkout,
              { weekdayPrice: wPrice, weekendPrice: wePrice },
              holidayDates
            );
          return {
            unitType: "Tent",
            unitId: t?.unitId || matchedTent?._id || t?._id,
            typeName: tentType,
            quantity: qty,
            pricePerNight: wPrice,
            totalPrice: tentTotal,
          };
        })
        .filter(Boolean);
    }

    const customerId =
      getCustomerId() ||
      customerDetails?.id ||
      customerDetails?.customerId ||
      customerDetails?._id ||
      null;

    // get device id
    let deviceId = null;
    try {
      deviceId = await getDeviceId();
    } catch (err) {
      console.warn("Unable to get device id", err);
      deviceId = null;
    }

    // coupon info
    const couponCode = appliedCoupon?.code || "";
    const couponId =
      appliedCoupon?.couponId ||
      appliedCoupon?._id ||
      appliedCoupon?.couponId ||
      appliedCoupon?.id ||
      null;

    const bookingData = {
      propertyType: normalizedType === "villa" ? "Villa" : "Camping",
      propertyId,
      ownerId,
      customerId: customerId,
      customerDetails: customerDetails,
      checkIn: checkInDate?.toISOString(),
      checkOut: checkOutDate?.toISOString(),
      guests: {
        adults: guestCounts.adults,
        children: guestCounts.children,
        infants: guestCounts.infants,
      },
      items,
      paymentAmount: Number(finalPayableTotal || 0),
      couponCode: couponCode,
      paymentType: "full",
      partialPercentage: 30,
      taxRate: dynamicTaxRate,
      deviceId,
      couponId,
      hasEvent: !!selectedEvent,
      eventDetails: selectedEvent
        ? {
            eventId: selectedEvent._id,
            eventTitle: selectedEvent.title,
            eventType: selectedEvent.eventType,
            eventDate: selectedEvent.startDate,
            attendees: eventAttendees,
            pricePerPerson: Number(selectedEvent.pricePerPerson) || 0,
            totalExtraCharge: eventExtraCharge,
          }
        : null,
      hasMealPackage: false,
      mealDetails: property?.meals
        ? {
            packageName: "Campfire Dining Experience (Included)",
            includedMeals: [
              property?.meals?.eveningSnacks ? "Evening Snacks" : null,
              property?.meals?.bbq?.available ? "Live BBQ" : null,
              property?.meals?.dinner ? "Dinner Buffet" : null,
              property?.meals?.nextDayBreakfast ? "Breakfast" : null,
            ].filter(Boolean),
            isIncludedInStay: true,
          }
        : null,
    };
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!checkInDate || !checkOutDate) {
      addToast({
        title: "Dates Required",
        description: "Please select your stay check-in and check-out dates.",
        variant: "destructive",
        duration: 2500,
      });
      setloading(false);
      return;
    }

    if (new Date(checkInDate).setHours(0, 0, 0, 0) < today.getTime()) {
      addToast({
        title: "Invalid Check-in Date",
        description: "Check-in date cannot be in the past. Please choose upcoming dates.",
        variant: "destructive",
        duration: 2500,
      });
      setloading(false);
      return;
    }

    if (new Date(checkOutDate).setHours(0, 0, 0, 0) <= new Date(checkInDate).setHours(0, 0, 0, 0)) {
      addToast({
        title: "Invalid Dates",
        description: "Check-out date must be at least one day after check-in date.",
        variant: "destructive",
        duration: 2500,
      });
      setloading(false);
      return;
    }

    // Availability re-check before booking (fails closed)
    try {
      const requestedTents = Object.entries(reduxSelectedTents || {})
        .filter(([, t]) => Number(t?.quantity || 0) > 0)
        .map(([type, t]) => ({
          tentType: type,
          quantity: t.quantity,
        }));
      const avail = await Getcampingavability({
        propertyId,
        checkIn: checkin,
        checkOut: checkout,
        tents: requestedTents,
      });
      const blockReason = getAvailabilityBlockReason(
        avail,
        "Selected tents are no longer available for these dates."
      );
      if (blockReason) {
        addToast({
          title: "Tents Unavailable",
          description: blockReason,
          variant: "destructive",
          duration: 2500,
        });
        setloading(false);
        return;
      }
    } catch {
      addToast({
        title: "Availability Check Failed",
        description: "Could not verify tent availability. Please try again.",
        variant: "destructive",
        duration: 2500,
      });
      setloading(false);
      return;
    }

    setIsBookingDetailsOpen(false);
    try {
      const response = await Createbooking(bookingData);
      setOpen(!open);
      if (response?.success === true) {
        const Bookingid = response?.data?.booking._id;
        const orderData = response.data.order;
        setCreatedBookingId(Bookingid);
        setCreatedBookingData(response?.data?.booking);
        var razorpayOptions = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          amount: orderData?.amount,
          currency: "INR",
          name: "THE VILLA CAMP",
          description: `Booking for  THE VILLA CAMP`,
          // notes: {
          //   paymentOption: selectedOption,
          //   // amountSummary: `${selectedOption === "advance" ? `Advance: ₹${paymentAmount}` : `Full Payment: ₹${paymentAmount}`}`,
          // },
          image: RAZORPAY_LOGO_URL,
          order_id: orderData?.id,
          handler: async function (response) {
            try {
              const verifyResponse = await Verifybooking({
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
                bookingId: Bookingid,
              });
              if (verifyResponse?.success) {
                setloading(false);
                setOpensuccesmodal(true);
                router.push(`/booking/success?bookingId=${Bookingid}`);
              } else {
                addToast({
                  title: "Payment Failed",
                  description: "Verification failed.",
                  variant: "destructive",
                  duration: 1000,
                });

                setloading(false);
                // router.refresh("/checkout");
              }
            } catch (error) {
              console.error("Verification Error:", error);
              addToast({
                title: "Payment Verification Failed",
                description:
                  "There was an issue verifying your payment. Please try again.",
                variant: "destructive",
                duration: 1000,
              });
              setloading(false);
            }
          },
          prefill: {
            name: `${customerDetails.firstName || ""} ${customerDetails.lastName || ""}`.trim(),
            email: customerDetails.email,
            contact: customerDetails.mobile,
          },
          theme: {
            color: "black",
          },
          modal: {
            ondismiss: function () {
              addToast({
                title: "Reservation Saved in My Bookings",
                description: "Your booking is held for 20 minutes. You can complete payment anytime from My Bookings or via the payment link sent to your WhatsApp.",
                variant: "warning",
                duration: 5000,
              });
              setloading(false);
              if (Bookingid) {
                fetch(`${getBaseUrl()}/Booking/abandoned/${Bookingid}`, {
                  method: "POST",
                  headers: getCustomerAuthHeaders(),
                }).catch((err) => console.warn("Abandoned alert trigger error:", err));
              }
            },
          },
        };

        if (typeof window === "undefined" || !window.Razorpay) {
          addToast({
            title: "Payment Gateway Loading",
            description: "Razorpay checkout is not ready yet. Your hold is saved in My Bookings.",
            variant: "destructive",
            duration: 3000,
          });
          setloading(false);
          return;
        }

        const razorpay = new window.Razorpay(razorpayOptions);
        razorpay.on("payment.failed", (resp) => {
          addToast({
            title: "Payment Failed",
            description:
              resp?.error?.description || "Your payment did not go through. Please retry.",
            variant: "destructive",
            duration: 3500,
          });
          setloading(false);
        });
        razorpay.open();
      } else {
        addToast({
          title: "Booking Failed",
          description: response?.message || "An error occurred.",
          variant: "destructive",
          duration: 1000,
        });
        setloading(false);
      }
    } catch (error) {
      console.error("Booking Error:", error);
      addToast({
        title: "Error",
        description: "Failed to create booking. Please try again.",
        variant: "destructive",
        duration: 1000,
      });
      setloading(false);
    }
  };

  if (opensucessmodal) {
    return (
      <Successmodal
        bookingId={createdBookingId}
        bookingData={createdBookingData}
        property={property}
        pricingDetails={{
          totalAmount: finalPayableTotal,
          subtotal: basePrice,
          taxAmount: dynamicTaxAmount,
          discountAmount,
        }}
        customerDetails={customerDetails}
        checkInDate={checkInDate}
        checkOutDate={checkOutDate}
        totalDays={nights}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex md:hidden justify-center items-center h-screen bg-white">
        <VillaCampLoader size={96} />
      </div>
    );
  }

  const getStepNumber = () => {
    switch (currentStep) {
      case "overview":
        return 1;
      case "policy":
        return 2;
      case "price":
        return 3;
      default:
        return 1;
    }
  };

  const renderOverview = () => (
    <div className="space-y-3">
      {/* Property Card */}
      <div className="border-gray-200 rounded-lg border bg-white p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-slate-900 mb-1">
              {property?.name}
            </h2>
            <p className="text-gray-600 mb-2 text-xs">
              {" "}
              {property?.address?.city}, {property?.address?.area}
            </p>
            <div className="flex items-center gap-2">
              <FaStar className="text-amber-500 w-4 h-4" />
              <span className="font-medium text-slate-900">5</span>
              <span className="text-xs text-gray-600">Guest Favourite!</span>
            </div>
          </div>
          <div className="relative">
            <Image
              src={property?.images?.[0]}
              alt={property?.name}
              height={80}
              width={120}
              className="w-[120px] h-[80px] rounded-lg object-cover"
            />
          </div>
        </div>
      </div>

      {/* Trip Details */}
      <div className="border-gray-200 rounded-lg border  p-4">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Trip Details</h3>
          <span className="bg-slate-100 text-[#1E293B] border border-slate-300 font-medium px-2 py-1 rounded text-xs">
            For {nights} {nights === 1 ? "night" : "nights"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6 w-full">
          <div>
            <p className="text-gray-600 text-sm mb-1">Check-In</p>
            <div className="flex items-start gap-2">
              <FaCalendarAlt className="text-slate-900 w-4 h-4 mt-2" />
              <div>
                <p className="font-medium text-slate-900">
                  {formatDate(checkInDate)}
                </p>
                <p className="text-xs text-gray-500">(From 02:00 PM)</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-gray-600 text-sm mb-1">Check-Out</p>
            <div className="flex items-start gap-2">
              <FaCalendarAlt className="text-slate-900 w-4 h-4 mt-2" />
              <div>
                <p className="font-medium text-slate-900">
                  {formatDate(checkOutDate)}
                </p>
                <p className="text-xs text-gray-500">(Until 11:00 AM)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-gray-600 text-sm mb-1">Guests</p>
            <div className="flex items-center gap-2">
              <FaUsers className="text-slate-900 w-4 h-4" />
              <div>
                <p className="font-medium text-slate-900">{totalGuests} Guests</p>
                <p className="text-xs text-gray-500">
                  ({selectedGuest?.adults} Adults )
                </p>
              </div>
            </div>
          </div>
          {/* <div>
            <p className="text-gray-600 text-sm mb-1">No. of Rooms</p>
            <div className="flex items-center gap-2">
              <FaBed className="text-slate-900 w-4 h-4" />
              <p className="font-medium text-slate-900">1 Room</p>
            </div>
          </div> */}
        </div>
      </div>

      {/* Campfire Dining Experience (Included with Stay) */}
      {property?.meals && (
        <div className="border border-gray-200 rounded-lg p-4 bg-white mt-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                <FaUtensils className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Campfire Dining Experience
                </h3>
                <p className="text-xs text-gray-500">
                  Local campsite dining included with stay
                </p>
              </div>
            </div>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold px-2 py-0.5 rounded-full">
              Included Free
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {property.meals.eveningSnacks && (
              <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                <span className="text-[10px] font-semibold text-gray-400 block uppercase">Evening Snacks</span>
                <span className="text-gray-800 font-medium">{property.meals.eveningSnacks}</span>
              </div>
            )}
            {property.meals.bbq?.available && (
              <div className="p-2 rounded-lg bg-slate-50/70 border border-slate-200">
                <span className="text-[10px] font-semibold text-[#1E293B] block uppercase flex items-center gap-1">
                  <FaFire className="w-2.5 h-2.5 text-[#1E293B]" /> Live BBQ
                </span>
                <span className="text-gray-800 font-medium">
                  {[property.meals.bbq.veg, property.meals.bbq.nonVeg].filter(Boolean).join(" & ") || "Veg & Non-Veg"}
                </span>
              </div>
            )}
            {property.meals.dinner && (
              <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                <span className="text-[10px] font-semibold text-gray-400 block uppercase">Dinner Buffet</span>
                <span className="text-gray-800 font-medium">
                  {[property.meals.dinner.veg, property.meals.dinner.nonVeg].filter(Boolean).join(" & ") || "Unlimited Dinner"}
                </span>
              </div>
            )}
            {property.meals.nextDayBreakfast && (
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-semibold text-[#1E293B] block uppercase flex items-center gap-1">
                  <FaCoffee className="w-2.5 h-2.5 text-[#1E293B]" /> Breakfast
                </span>
                <span className="text-gray-800 font-medium">{property.meals.nextDayBreakfast}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Special Events & Experiences */}
      {activeEvents.length > 0 && (
        <div className="mt-4">
          <PropertyEventSection
            events={activeEvents}
            selectedEventId={selectedEventId}
            onToggleSelect={(id) =>
              setSelectedEventId((prev) => (prev === id ? null : id))
            }
            onOpenDetails={(ev) => {
              setInspectingEvent(ev);
              setShowEventModal(true);
            }}
            attendees={eventAttendees}
            setAttendees={setEventAttendees}
            maxGuests={totalGuests}
            formatRupee={formatRupee}
          />
        </div>
      )}
    </div>
  );

  const renderPriceDetails = () => (
    <div className="space-y-6">
      {/* Price Details Card */}
      <div className="border-gray-200 rounded-lg border bg-white p-4">
        <h3 className="text-md font-semibold text-slate-900 mb-4">Price details</h3>

        {/* Zero Convenience Fee */}
        <div className="bg-[#FFFFFF4D] border border-gray-200 rounded-lg p-2 mb-4 flex items-center justify-between">
          <p className="text-slate-900 text-xs">
            You pay zero convenience fees on your booking!
          </p>
          <div className="bg-slate-100 rounded-full p-1">
            <FaInfoCircle className="w-3 h-3 text-[#1E293B]" />
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="space-y-3 mb-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-slate-900">Rental Charges</span>
              <FaInfoCircle className="w-4 h-4 text-gray-400" />
            </div>
            <span className="font-medium text-slate-900">
              {formatRupee(basePrice)}
            </span>
          </div>

          {appliedCoupon && (
            <div className="flex justify-between items-center">
              <span className="text-green-600 text-xs">
                Discount ({appliedCoupon.code})
              </span>
              <span className="text-green-600 text-xs">
                - ₹{discountAmount.toLocaleString()} Discount applied!
              </span>
            </div>
          )}

          {selectedEvent && (
            <div className="flex justify-between items-center text-xs text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-200">
              <span className="font-semibold flex items-center gap-1">
                {selectedEvent.title} ({eventAttendees} {eventAttendees === 1 ? "guest" : "guests"})
              </span>
              <span className="font-semibold">
                {selectedEvent.isIncludedInStay || selectedEvent.pricePerPerson === 0
                  ? "Free"
                  : `+ ${formatRupee(eventExtraCharge)}`}
              </span>
            </div>
          )}

          {property?.meals && (
            <div className="flex justify-between items-center text-xs text-emerald-700 bg-emerald-50/70 p-2 rounded-lg border border-emerald-200">
              <span className="font-semibold flex items-center gap-1">
                <FaUtensils className="w-3 h-3 text-emerald-600" />
                Campfire Dining (Snacks, BBQ, Dinner, Breakfast)
              </span>
              <span className="font-semibold">Included</span>
            </div>
          )}

          <div className="flex justify-between items-center">
            <div>
              <span className="text-slate-900">{formatGstLabel(dynamicTaxRate, "Taxes & fees")}</span>
              <span className="text-xs text-gray-500 ml-1">
                (Inclusive of applicable taxes)
              </span>
            </div>
            <span className="font-medium text-slate-900">{formatRupee(dynamicTaxAmount)}</span>
          </div>
        </div>

        {appliedCoupon && (
          <div className="bg-[#FFFFFF4D] border-gray-200 p-2 border rounded-lg  w-full  mb-4 flex items-center justify-between">
            <div className="flex items-center  gap-3">
              <div className="bg-green-500 rounded-full p-2">
                <FaPercent className="w-3 h-3 text-white" />
              </div>
              <div>
                <p className="font-medium text-sm text-slate-900">
                  {appliedCoupon.code}
                </p>
                <p className="text-xs text-green-600">
                  Congrats you applied the offer
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="text-red-500 hover:text-red-600 hover:bg-red-50"
              onClick={handleRemoveCouponClick}
            >
              Remove
            </Button>
          </div>
        )}

        <button
          onClick={() => setIsCouponsDrawerOpen(true)}
          className="flex items-center gap-2 mb-4 text-blue-500 hover:text-blue-600 transition-colors"
        >
          <FaTicketAlt className="w-4 h-4" />
          <span className="text-sm">View coupons and offers</span>
          <FaArrowRight className="w-3 h-3" />
        </button>

        <hr className="my-4" />

        <div className="flex justify-between items-center">
          <span className="text-md font-semibold text-slate-900">
            Total Payable
          </span>
          <span className="text-md font-semibold text-slate-900">
            {formatRupee(finalPayableTotal)}
          </span>
        </div>
      </div>
    </div>
  );

  const renderCancellationPolicy = () => (
    <div className="space-y-3">
      {/* Cancellation Policy Card */}
      <div className="border-gray-200 rounded-lg border bg-white p-3">
        <h3 className="text-md font-semibold text-slate-900 mb-4">
          Booking & Cancellation policy
        </h3>

        {/* No Refund */}
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-slate-100 rounded-full p-2">
            <FaTimes className="w-4 h-4 text-[#1E293B]" />
          </div>
          <div>
            <p className="font-medium text-slate-900">No Refund</p>
            <p className="text-sm text-gray-600">On your selected dates</p>
          </div>
        </div>

        {/* Policy Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-4 w-full">
          <Button
            variant="secondary"
            className="bg-slate-100 text-xs text-[#1E293B] hover:bg-slate-100"
          >
            Refund Policy
          </Button>
          <Button
            variant="secondary"
            className="bg-slate-100 text-xs text-[#1E293B] hover:bg-slate-100"
          >
            Home Rules and Policy
          </Button>
        </div>

        {/* Check-in/out Times */}
        <div className="mb-4">
          <p className="text-gray-700 mb-2 text-sm">
            <span className="font-medium">Check-in time: 2:00 PM</span>,{" "}
            <span className="font-medium">Check-out time: 11:00 AM</span>
          </p>
          <div className="flex items-start gap-2">
            <FaInfoCircle className="w-6 h-6 text-slate-900 mt-0.5" />
            <p className="text-xs text-gray-600">
              Early check-in and late check-out is subject to availability (at
              an additional fee)
            </p>
          </div>
        </div>

        {/* Terms Acceptance */}
        <div
          id="terms-container-camping"
          className={`p-3.5 rounded-2xl border transition-all duration-300 flex items-start gap-3 mb-4 ${
            acceptedTerms
              ? "bg-emerald-50/50 border-emerald-300 text-neutral-900"
              : "bg-slate-50/60 border-slate-300 text-neutral-900 shadow-xs"
          }`}
        >
          <Checkbox
            id="terms-camping-cb"
            checked={acceptedTerms}
            onCheckedChange={(checked) => dispatch(setAcceptedTerms(Boolean(checked)))}
            className="mt-0.5 h-5 w-5 rounded-md border-neutral-400 data-[state=checked]:bg-[#1E293B] data-[state=checked]:border-[#1E293B]"
          />
          <label htmlFor="terms-camping-cb" className="text-xs text-neutral-700 leading-relaxed cursor-pointer select-none flex-1">
            <span>I have read and accepted the </span>
            <a href="/terms-of-service" target="_blank" className="font-semibold text-[#1E293B] underline">
              Terms & Conditions
            </a>
            <span>, </span>
            <a href="/cancellation-policy" target="_blank" className="font-semibold text-[#1E293B] underline">
              Cancellation Policy
            </a>
            <span> and House Rules.</span>
          </label>
        </div>
      </div>

      {/* Special Requests */}
      <div className="border-gray-200 rounded-lg border bg-white p-4">
        <div className="flex items-center gap-2 mb-3">
          <FaGift className="w-5 h-5 text-[#1E293B]" />
          <h3 className="text-md font-semibold text-slate-900">
            Any special requests?
          </h3>
        </div>

        <Textarea
          placeholder="(Birthday, Anniversary, Family getaway etc.)"
          value={specialRequests}
          onChange={(e) => dispatch(setSpecialRequests(e.target.value))}
          className="mb-3 min-h-[120px] resize-none bg-[#FFFFFF4D] border-gray-200 border"
        />

        <p className="text-xs text-gray-600">
          {`Share your special requests with us and we'll do our best to
          accommodate them!`}
        </p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-[#FFFFFF4D] backdrop-blur-2xl z-50 overflow-hidden md:hidden block">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="border-b border-gray-200 px-2 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                className="p-2 border-gray-200 bg-white border"
              >
                <FaArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-md font-semibold text-slate-900">
                  Booking overview
                </h1>
                <p className="text-xs text-gray-500">
                  Step {getStepNumber()} of 3
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-2 py-4">
          {currentStep === "overview" && renderOverview()}
          {currentStep === "price" && renderPriceDetails()}
          {currentStep === "policy" && renderCancellationPolicy()}
        </div>

        {/* Footer */}
        <div className="bg-[#FFFFFF4D] backdrop-blur-2xl ">
          {/* Security Badge */}
          <div className="bg-slate-100 text-[#1E293B] px-2 py-2 flex items-center justify-center gap-2 ">
            <FaShieldAlt className="w-4 h-4" />
            <span className="text-sm font-medium">100% Secure payment</span>
            {/* <span className="text-sm">Trusted by 5Lakh+ guests</span> */}
          </div>

          <div className="px-4 py-4 flex items-center justify-between">
            {currentStep === "price" ? (
              <>
                <div>
                  <p className="text-xl font-semibold text-slate-900">{formatRupee(finalTotal)}</p>
                  <p className="text-sm text-gray-600">
                    ( For {nights} nights, {totalGuests} guests )
                  </p>
                </div>
                <Button
                  onClick={handleContinue}
                  disabled={loadingg}
                  className="bg-[#1E293B] hover:bg-[#0F172A] text-white px-8 py-3 rounded-full font-semibold text-sm shadow-md cursor-pointer"
                >
                  Continue
                </Button>
              </>
            ) : (
              <>
                <div>
                  <p className="text-xl font-semibold text-slate-900">{formatRupee(finalPayableTotal)}</p>
                  <p className="text-sm text-gray-600">
                    ( For {nights} nights, {totalGuests} guests )
                  </p>
                </div>
                <Button
                  onClick={handleNext}
                  disabled={loadingg}
                  className="bg-[#1E293B] hover:bg-[#0F172A] text-white px-8 py-3 rounded-full font-semibold text-sm shadow-md cursor-pointer"
                >
                  Next
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <Overlay isLoading={loadingg} />

      <Modal
        hideCloseButton={true}
        isDismissable={false}
        isKeyboardDismissDisabled={true}
        isOpen={openmodel}
        onOpenChange={() => setopenmodal(!openmodel)}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1 text-center">
            Dates not selected
          </ModalHeader>
          <ModalBody>
            <p className="text-xs ">
              Please select check in and check out before proceeding
            </p>
          </ModalBody>
          <ModalFooter className="flex justify-center items-center">
            <Button
              onClick={() => router.back()}
              className="px-8 py-0.5 rounded-sm w-48  border-none hover:bg-slate-800 bg-slate-900 text-white  transition duration-200 text-sm "
            >
              Back
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <CouponsDrawer
        isOpen={isCouponsDrawerOpen}
        onClose={() => setIsCouponsDrawerOpen(false)}
        onApplyCoupon={handleApplyCoupon}
        appliedCoupon={appliedCoupon}
      />

      <BookingDetailsDrawer
        isOpen={isBookingDetailsOpen}
        onClose={() => setIsBookingDetailsOpen(false)}
        onPayNow={handleProceedToPayment}
      />

      {/* Event Details Modal */}
      <EventDetailsModal
        isOpen={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          setInspectingEvent(null);
        }}
        event={inspectingEvent}
        isSelected={selectedEventId === inspectingEvent?._id}
        onToggleSelect={(id) =>
          setSelectedEventId((prev) => (prev === id ? null : id))
        }
        attendees={eventAttendees}
        setAttendees={setEventAttendees}
        maxGuests={totalGuests}
        formatRupee={formatRupee}
      />
    </div>
  );
}
