/**
 * Indian GST 2.0 Accommodation Slab Helper (Notification No. 15/2025-CT (Rate), eff. 22 Sep 2025)
 * Matches backend Services/taxCalculationService.js:
 * - Actual transaction value <= ₹1,000 / unit / night -> 0% (Exempt)
 * - Actual transaction value ₹1,001 - ₹7,500 / unit / night -> 5% (Mandatory, No ITC)
 * - Actual transaction value > ₹7,500 / unit / night -> 18% (With ITC)
 */
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export function getAccommodationGstRate(pricePerUnitPerNight) {
  const val = Math.max(0, Number(pricePerUnitPerNight) || 0);
  if (val <= 1000) return 0;
  if (val <= 7500) return 5;
  return 18;
}

export function getSelectedUnitCount(unitMap) {
  if (!unitMap || typeof unitMap !== "object") return 0;
  return Object.values(unitMap).reduce(
    (sum, item) => sum + Math.max(0, Number(item?.quantity) || 0),
    0
  );
}

export function calculateStayGst({
  baseAmount = 0,
  discountAmount = 0,
  extraCharges = 0,
  nights = 1,
  quantity = 1,
} = {}) {
  const safeNights = Math.max(1, Number(nights) || 1);
  const safeQty = Math.max(1, Number(quantity) || 1);
  const safeBase = Math.max(0, Number(baseAmount) || 0);
  const safeExtra = Math.max(0, Number(extraCharges) || 0);
  const safeDiscount = Math.min(Math.max(0, Number(discountAmount) || 0), safeBase + safeExtra);

  const roomDiscount = Math.min(safeDiscount, safeBase);
  const netRoomBase = Math.max(0, safeBase - roomDiscount);
  const remainingDiscount = Math.max(0, safeDiscount - roomDiscount);
  const netAncillary = Math.max(0, safeExtra - remainingDiscount);

  const unitNightRate = netRoomBase > 0 ? netRoomBase / (safeQty * safeNights) : 0;
  const taxRate = netRoomBase > 0 ? getAccommodationGstRate(unitNightRate) : 5;
  const taxableAmount = round2(netRoomBase + netAncillary);
  const taxAmount = Math.round((taxableAmount * taxRate) / 100);
  const totalAmount = round2(taxableAmount + taxAmount);

  return {
    unitNightRate: round2(unitNightRate),
    taxRate,
    taxableAmount,
    taxAmount,
    totalAmount,
  };
}

export function resolveDisplayGstRate(pricing) {
  if (!pricing || typeof pricing !== "object") return null;
  if (typeof pricing.taxRate === "number" && Number.isFinite(pricing.taxRate) && pricing.taxRate >= 0) {
    return pricing.taxRate;
  }
  const tax = Number(pricing.taxAmount ?? pricing.taxes ?? 0);
  const taxable =
    Number(pricing.taxableAmount) > 0
      ? Number(pricing.taxableAmount)
      : Math.max(
          0,
          Number(pricing.subtotal ?? 0) +
            Number(pricing.eventExtraCharge ?? 0) +
            Number(pricing.mealExtraCharge ?? 0) -
            Number(pricing.discountAmount ?? pricing.discount ?? 0)
        );
  if (tax <= 0 && taxable > 0) return 0;
  if (tax > 0 && taxable > 0) {
    const inferred = Math.round((tax / taxable) * 100);
    if ([0, 5, 12, 18].includes(inferred)) return inferred;
    return Math.round((tax / taxable) * 1000) / 10;
  }
  return null;
}

export function formatGstLabel(taxRateOrPricing, prefix = "GST") {
  const rate =
    typeof taxRateOrPricing === "number" && Number.isFinite(taxRateOrPricing)
      ? taxRateOrPricing
      : resolveDisplayGstRate(taxRateOrPricing);
  if (rate === null || rate === undefined) return prefix;
  return `${prefix} (${rate}%)`;
}
