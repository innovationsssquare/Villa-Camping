

import { calculateStayGst } from "./gstUtils.js";

// lib/bookingUtils.js (or wherever it lives)
export const calculateBookingPrice = (pricePerNight, nights, appliedCoupon, options = {}) => {
  const basePrice = Number(pricePerNight || 0) * Number(nights || 0);

  let discountAmount = 0;

  if (appliedCoupon) {
    // 1. Use server-provided discountAmount if available (preferred)
    if (typeof appliedCoupon.discountAmount === "number" && appliedCoupon.discountAmount > 0) {
      discountAmount = appliedCoupon.discountAmount;
    } else {
      // 2. Fallback: compute from flexible discountType and discountValue fields
      const discountType = (
        appliedCoupon.discountType ||
        appliedCoupon.type ||
        (appliedCoupon.discount && appliedCoupon.discount.type) ||
        "percentage"
      ).toLowerCase();

      const discountValue = Number(
        appliedCoupon.discountValue ??
        appliedCoupon.discountAmount ??
        (typeof appliedCoupon.discount === "number" ? appliedCoupon.discount : appliedCoupon.discount?.amount) ??
        appliedCoupon.amount ??
        0
      );

      const maxDiscount = Number(
        appliedCoupon.maxDiscount ??
        appliedCoupon.maxDiscountAmount ??
        Infinity
      );

      if (discountType === "fixed") {
        discountAmount = Math.min(discountValue, maxDiscount, basePrice);
      } else {
        // assume percentage
        discountAmount = (basePrice * discountValue) / 100;
        if (!Number.isFinite(discountAmount)) discountAmount = 0;
        discountAmount = Math.min(discountAmount, maxDiscount, basePrice);
      }
    }
  }

  // Round discount to 2 decimals to avoid weird floats
  discountAmount = Math.round(discountAmount * 100) / 100;

  // Notification No. 15/2025-CT (Rate) GST slab rates (5% <= ₹7,500, 18% > ₹7,500 per unit per night)
  const effectiveNights = Math.max(1, Number(options.nights ?? nights) || 1);
  const effectiveQty = Math.max(1, Number(options.quantity ?? 1) || 1);
  const { taxRate, taxAmount, totalAmount: finalTotal } = calculateStayGst({
    baseAmount: basePrice,
    discountAmount,
    extraCharges: Number(options.extraCharges) || 0,
    mealExtraCharge: options.mealExtraCharge ?? null,
    eventExtraCharge: Number(options.eventExtraCharge) || 0,
    mealBillingMode: options.mealBillingMode || "bundled",
    isSpecifiedPremises: Boolean(options.isSpecifiedPremises),
    nights: effectiveNights,
    quantity: effectiveQty,
  });

  return {
    basePrice,
    discountAmount,
    taxRate,
    taxAmount,
    finalTotal,
  };
};

function normalizePropertyTypeKey(value) {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return "";
  if (v === "villas" || v === "villa") return "villa";
  if (v === "cottages" || v === "cottage") return "cottage";
  if (v === "hotels" || v === "hotel") return "hotel";
  if (v === "campings" || v === "camping") return "camping";
  return v;
}

/**
 * Compares coupon `propertyTypes` (string or array, singular or plural) against booking `propertyType`.
 */
export function doesCouponMatchPropertyType(couponPropertyTypes, bookingPropertyType) {
  if (!couponPropertyTypes || !bookingPropertyType) return true;
  const bookingKey = normalizePropertyTypeKey(bookingPropertyType);
  if (!bookingKey) return true;

  const list = Array.isArray(couponPropertyTypes)
    ? couponPropertyTypes
    : [couponPropertyTypes];
  if (list.length === 0) return true;

  return list.some((entry) => {
    const key = normalizePropertyTypeKey(entry);
    return key === "all" || key === bookingKey;
  });
}

/**
 * Evaluates a category/villa availability check response and fails closed on errors or `available: false`.
 */
export function getAvailabilityBlockReason(
  avail,
  fallbackMessage = "Selected dates are unavailable for booking."
) {
  if (!avail || typeof avail === "string") {
    return typeof avail === "string" && avail.trim() ? avail : fallbackMessage;
  }
  if (
    avail.available === false ||
    avail.isAvailable === false ||
    avail.success === false
  ) {
    return avail.message || fallbackMessage;
  }
  return null;
}
