/**
 * Indian GST Accommodation Slab Helper (Notification No. 15/2025-CT (Rate), eff. 22 Sep 2025; SAC 996311)
 * Matches backend Services/taxCalculationService.js:
 * - Actual transaction value <= ₹7,500 / unit / night -> 5% (2.5% CGST + 2.5% SGST, No ITC)
 * - Actual transaction value >  ₹7,500 / unit / night -> 18% (9% CGST + 9% SGST, With ITC)
 * (Historical <= ₹1,000/night 0% exemption was withdrawn; only two slabs apply.)
 */
const toPaise = (n) => {
  const num = Number(n);
  if (!Number.isFinite(num) || num === 0) return 0;
  return Math.round(num * 100 + Math.sign(num) * 1e-9);
};
const fromPaise = (p) => Math.round(Number(p) || 0) / 100;
const round2 = (n) => fromPaise(toPaise(n));

function allocatePaise(totalPaise, weights = []) {
  const n = weights.length;
  if (n === 0) return [];
  const safeTotal = Math.max(0, Math.round(Number(totalPaise) || 0));
  if (safeTotal === 0) return new Array(n).fill(0);
  const sumW = weights.reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
  const exact = weights.map((w) =>
    sumW > 0 ? (Math.max(0, Number(w) || 0) / sumW) * safeTotal : safeTotal / n
  );
  const floors = exact.map((x) => Math.floor(x));
  const rem = safeTotal - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, idx) => ({ idx, frac: x - floors[idx] }))
    .sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : a.idx - b.idx));
  for (let k = 0; k < rem; k++) {
    floors[order[k % n].idx] += 1;
  }
  return floors;
}

const IST_TZ = "Asia/Kolkata";
const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const istWeekdayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: IST_TZ,
  weekday: "short",
});

function computeRangeNightlyRatesIST(checkInISO, checkOutISO, pricing = {}, holidayDates = null, includeHolidays = false) {
  if (!checkInISO || !checkOutISO) return [];
  const startKey = istDateFormatter.format(new Date(checkInISO));
  const endKey = istDateFormatter.format(new Date(checkOutISO));
  if (!startKey || !endKey || startKey >= endKey) return [];
  const cursor = new Date(`${startKey}T12:00:00+05:30`);
  const endDate = new Date(`${endKey}T12:00:00+05:30`);
  if (Number.isNaN(cursor.getTime()) || Number.isNaN(endDate.getTime())) return [];
  const holidays =
    holidayDates instanceof Set ? holidayDates : new Set(Array.isArray(holidayDates) ? holidayDates : []);
  const wPrice = Number(pricing.weekdayPrice) || 0;
  const wePrice = pricing.weekendPrice !== undefined && pricing.weekendPrice !== null && Number(pricing.weekendPrice) > 0
    ? Number(pricing.weekendPrice)
    : wPrice;
  const hPrice = Number(pricing.holidayPrice) || 0;

  const rates = [];
  let guard = 0;
  while (cursor < endDate && guard < 366) {
    const key = istDateFormatter.format(cursor);
    const dayName = istWeekdayFormatter.format(cursor);
    const isWeekend = dayName === "Sun" || dayName === "Sat";
    if (includeHolidays && holidays.has(key) && hPrice > 0) {
      rates.push(round2(hPrice));
    } else if (isWeekend) {
      rates.push(round2(wePrice));
    } else {
      rates.push(round2(wPrice));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }
  return rates;
}

function computeRangeTotalIST(checkInISO, checkOutISO, pricing = {}, holidayDates = null, includeHolidays = false) {
  return round2(computeRangeNightlyRatesIST(checkInISO, checkOutISO, pricing, holidayDates, includeHolidays).reduce((a, b) => a + b, 0));
}

function findMatchingDayUnit(dayUnits, key, u, unitTypeKey) {
  if (!Array.isArray(dayUnits) || dayUnits.length === 0) return null;
  const candidates = [key, u?.typeName, u?.roomType, u?.cottageType, u?.tentType, u?.name]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
    .map((v) => String(v).trim().toLowerCase());
  return (
    dayUnits.find((d) => {
      if (!d) return false;
      const dVal = unitTypeKey
        ? d[unitTypeKey]
        : d.roomType ?? d.cottageType ?? d.tentType ?? d.typeName ?? d.name;
      return dVal && candidates.includes(String(dVal).trim().toLowerCase());
    }) || null
  );
}

export function buildSelectedStayItems(unitMap, nights = 1, expectedBase = null, options = null) {
  if (!unitMap || typeof unitMap !== "object") return null;
  const safeNights = Math.max(1, Number(nights) || 1);
  const opts = options && typeof options === "object" ? options : {};
  const hasDateRange = Boolean(opts.checkInISO && opts.checkOutISO);
  const entries = Object.entries(unitMap)
    .filter(([, u]) => u && Number(u.quantity) > 0)
    .map(([key, u]) => {
      const qty = Math.max(1, Number(u.quantity) || 1);
      const explicitTotal = Number(u.totalPrice);
      let totalPrice = 0;
      let nightlyRates = Array.isArray(u.nightlyRates) && u.nightlyRates.length > 0 ? u.nightlyRates : null;

      if (Number.isFinite(explicitTotal) && explicitTotal > 0) {
        totalPrice = explicitTotal;
      } else {
        const dayUnit = findMatchingDayUnit(opts.dayUnits, key, u, opts.unitTypeKey);
        const unitPricing = u.unit?.pricing || u.pricing || null;
        const wPrice = Number(
          dayUnit?.price?.weekday ??
            u.weekdayPrice ??
            unitPricing?.weekdayPrice ??
            u.unit?.weekdayPrice ??
            u.pricePerNight ??
            u.price ??
            u.unit?.price ??
            0
        );
        const wePrice = Number(
          dayUnit?.price?.weekend ??
            u.weekendPrice ??
            unitPricing?.weekendPrice ??
            u.unit?.weekendPrice ??
            (wPrice > 0 ? wPrice : 0)
        );
        const hPrice = Number(
          dayUnit?.price?.holiday ??
            u.holidayPrice ??
            unitPricing?.holidayPrice ??
            u.unit?.holidayPrice ??
            0
        );
        if (hasDateRange && (wPrice > 0 || wePrice > 0 || hPrice > 0)) {
          nightlyRates = computeRangeNightlyRatesIST(
            opts.checkInISO,
            opts.checkOutISO,
            { weekdayPrice: wPrice, weekendPrice: wePrice, holidayPrice: hPrice },
            opts.holidayDates || null,
            opts.includeHolidays !== false
          );
          totalPrice = round2(nightlyRates.reduce((a, b) => a + b, 0)) * qty;
        } else {
          totalPrice = Math.max(0, wPrice * qty * safeNights);
        }
      }
      return { quantity: qty, totalPrice: round2(totalPrice), ...(nightlyRates ? { nightlyRates } : {}) };
    })
    .filter((x) => x.totalPrice > 0);
  if (entries.length === 0) return null;
  if (expectedBase !== null && expectedBase !== undefined) {
    const sumPaise = entries.reduce((s, x) => s + toPaise(x.totalPrice), 0);
    // Allow up to ₹1 rounding drift caused by Math.round(total) in calculateHotelTotal/Cottage/Tent helpers
    if (Math.abs(sumPaise - toPaise(expectedBase)) > 100) return null;
  }
  return entries;
}

export function getAccommodationGstRate(pricePerUnitPerNight) {
  const val = Math.max(0, Number(pricePerUnitPerNight) || 0);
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
  items = null,
  discountAmount = 0,
  extraCharges = 0,
  mealExtraCharge = null,
  eventExtraCharge = 0,
  mealBillingMode = "bundled",
  isSpecifiedPremises = false,
  mealGstRate = null,
  eventGstRate = 18,
  mealIsCompositeAccommodationCharge = null,
  eventIsCompositeAccommodationCharge = false,
  isCompositeAccommodationCharge = false,
  nights = 1,
  quantity = 1,
} = {}) {
  const safeNights = Math.max(1, Number(nights) || 1);
  const safeQty = Math.max(1, Number(quantity) || 1);
  const lineItems =
    Array.isArray(items) && items.length > 0
      ? items.map((it) => ({
          quantity: Math.max(1, Number(it?.quantity) || 1),
          totalPrice: Math.max(0, toPaise(it?.totalPrice)),
          nightlyRates: Array.isArray(it?.nightlyRates) && it.nightlyRates.length > 0 ? it.nightlyRates : null,
        }))
      : [{ quantity: safeQty, totalPrice: Math.max(0, toPaise(baseAmount)), nightlyRates: null }];

  const subtotalPaise = lineItems.reduce((s, it) => s + it.totalPrice, 0);
  const mealPaise =
    mealExtraCharge !== null && mealExtraCharge !== undefined
      ? Math.max(0, toPaise(mealExtraCharge))
      : Math.max(0, toPaise(extraCharges));
  const eventPaise = Math.max(0, toPaise(eventExtraCharge));
  const ancillaryPaise = mealPaise + eventPaise;
  const safeDiscountPaise = Math.min(Math.max(0, toPaise(discountAmount)), subtotalPaise + ancillaryPaise);

  const roomDiscountPaise = Math.min(safeDiscountPaise, subtotalPaise);
  const remainingDiscountPaise = Math.max(0, safeDiscountPaise - roomDiscountPaise);
  const mealShareDisc =
    ancillaryPaise > 0 ? Math.round((mealPaise / ancillaryPaise) * remainingDiscountPaise) : 0;
  const netMealPaise = Math.max(0, mealPaise - mealShareDisc);
  const netEventPaise = Math.max(0, eventPaise - (remainingDiscountPaise - mealShareDisc));

  const treatMealsBundled =
    mealIsCompositeAccommodationCharge !== null && mealIsCompositeAccommodationCharge !== undefined
      ? Boolean(mealIsCompositeAccommodationCharge)
      : mealBillingMode === "bundled";
  const treatEventsBundled = Boolean(
    eventIsCompositeAccommodationCharge === true || isCompositeAccommodationCharge === true
  );
  const bundledAncillaryPaise =
    (treatMealsBundled ? netMealPaise : 0) + (treatEventsBundled ? netEventPaise : 0);

  const lineWeights = lineItems.map((it) => it.totalPrice);
  const unitNightWeights = lineItems.map((it) => it.quantity * safeNights);
  const totalUnitNights = Math.max(1, unitNightWeights.reduce((a, b) => a + b, 0));
  const roomDiscShares = roomDiscountPaise > 0 ? allocatePaise(roomDiscountPaise, lineWeights) : new Array(lineItems.length).fill(0);
  const bundledShares = bundledAncillaryPaise > 0 ? allocatePaise(bundledAncillaryPaise, unitNightWeights) : new Array(lineItems.length).fill(0);

  let compositeAccommPaise = 0;
  let roomTaxPaise = 0;
  let singleLineSlabRate = 5;

  lineItems.forEach((it, idx) => {
    const qty = it.quantity;
    const unitNights = unitNightWeights[idx];
    const lineCompositePaise = Math.max(0, it.totalPrice - roomDiscShares[idx]) + bundledShares[idx];
    const rawNightly = it.nightlyRates ? it.nightlyRates.map((r) => Math.max(0, toPaise(r)) * qty) : null;
    const nightlySumPaise = rawNightly ? rawNightly.reduce((a, b) => a + b, 0) : 0;

    if (rawNightly && rawNightly.length > 1 && nightlySumPaise > 0 && Math.abs(nightlySumPaise - it.totalPrice) <= 100) {
      const nCount = rawNightly.length;
      const nDisc = roomDiscShares[idx] > 0 ? allocatePaise(roomDiscShares[idx], rawNightly) : new Array(nCount).fill(0);
      const nBund = bundledShares[idx] > 0 ? allocatePaise(bundledShares[idx], new Array(nCount).fill(qty)) : new Array(nCount).fill(0);
      const slabsHit = new Set();
      rawNightly.forEach((np, nIdx) => {
        const comp = Math.max(0, np - nDisc[nIdx]) + nBund[nIdx];
        const slab = comp > 750000 * qty ? 18 : 5;
        slabsHit.add(slab);
        singleLineSlabRate = slab;
        compositeAccommPaise += comp;
        roomTaxPaise += Math.round((comp * slab) / 100);
      });
      if (slabsHit.size > 1) singleLineSlabRate = -1;
      return;
    }

    // Exact integer cross-multiplication prevents rounding ₹22,500.01/3 down to ₹7,500 (5%)
    const lineSlabRate = lineCompositePaise > 750000 * unitNights ? 18 : 5;
    singleLineSlabRate = lineSlabRate;
    compositeAccommPaise += lineCompositePaise;
    roomTaxPaise += Math.round((lineCompositePaise * lineSlabRate) / 100);
  });

  let extraTaxPaise = 0;
  let extraTaxablePaise = 0;
  if (!treatMealsBundled && netMealPaise > 0) {
    const mealRate =
      mealGstRate !== null && mealGstRate !== undefined && mealGstRate !== "" && Number.isFinite(Number(mealGstRate))
        ? Math.max(0, Number(mealGstRate))
        : isSpecifiedPremises
        ? 18
        : 5;
    extraTaxablePaise += netMealPaise;
    extraTaxPaise += Math.round((netMealPaise * mealRate) / 100);
  }
  if (!treatEventsBundled && netEventPaise > 0) {
    const evRate =
      eventGstRate !== null && eventGstRate !== undefined && eventGstRate !== "" && Number.isFinite(Number(eventGstRate))
        ? Math.max(0, Number(eventGstRate))
        : 18;
    extraTaxablePaise += netEventPaise;
    extraTaxPaise += Math.round((netEventPaise * evRate) / 100);
  }

  const taxablePaise = compositeAccommPaise + extraTaxablePaise;
  const taxPaise = roomTaxPaise + extraTaxPaise;
  const effectiveTaxRate =
    lineItems.length === 1 && extraTaxablePaise === 0 && singleLineSlabRate > 0
      ? singleLineSlabRate
      : taxablePaise > 0
      ? round2((taxPaise / taxablePaise) * 100)
      : 5;

  return {
    unitNightRate: fromPaise(Math.round(compositeAccommPaise / totalUnitNights)),
    taxRate: effectiveTaxRate,
    taxableAmount: fromPaise(taxablePaise),
    taxAmount: fromPaise(taxPaise),
    totalAmount: fromPaise(taxablePaise + taxPaise),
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
    if ([5, 12, 18].includes(inferred)) return inferred;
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
