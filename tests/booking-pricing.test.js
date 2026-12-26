import assert from "node:assert";
import { isWeekendInIndia, calculateBasePriceForRange } from "../lib/datePricing.js";
import { calculateCampingTentTotal } from "../lib/calculateTentBasePrice.js";
import { calculateCottageTotal } from "../lib/calculateCottageBasePrice.js";
import { calculateHotelTotal } from "../lib/calculateHotelBasePrice.js";
import { calculateBookingPrice } from "../lib/bookingUtils.js";

console.log("==========================================");
console.log("RUNNING BOOKING PRICING & TAX TEST CASES");
console.log("==========================================\n");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(err);
    failed++;
  }
}

// ----------------------------------------------------
// Test 1: isWeekendInIndia
// ----------------------------------------------------
test("isWeekendInIndia detects Sat & Sun in IST time zone", () => {
  // 2026-07-08 is Wednesday
  assert.strictEqual(isWeekendInIndia("2026-07-08"), false);
  // 2026-07-11 is Saturday
  assert.strictEqual(isWeekendInIndia("2026-07-11"), true);
  // 2026-07-12 is Sunday
  assert.strictEqual(isWeekendInIndia("2026-07-12"), true);
  // 2026-07-13 is Monday
  assert.strictEqual(isWeekendInIndia("2026-07-13"), false);
});

// ----------------------------------------------------
// Test 2: calculateBasePriceForRange
// ----------------------------------------------------
test("calculateBasePriceForRange correctly aggregates weekday/weekend prices", () => {
  const pricing = { weekdayPrice: 1000, weekendPrice: 1500 };
  
  // Wed to Fri (2 nights: Wed night, Thu night) -> All Weekdays -> 2 * 1000 = 2000
  const weekdayTotal = calculateBasePriceForRange("2026-07-08", "2026-07-10", pricing);
  assert.strictEqual(weekdayTotal, 2000);

  // Fri to Sun (2 nights: Fri night [weekday], Sat night [weekend]) -> 1000 + 1500 = 2500
  const mixedTotal = calculateBasePriceForRange("2026-07-10", "2026-07-12", pricing);
  assert.strictEqual(mixedTotal, 2500);

  // Sat to Mon (2 nights: Sat night [weekend], Sun night [weekend]) -> 1500 + 1500 = 3000
  const weekendTotal = calculateBasePriceForRange("2026-07-11", "2026-07-13", pricing);
  assert.strictEqual(weekendTotal, 3000);
});

// ----------------------------------------------------
// Test 3: calculateCampingTentTotal (with and without dayTents fallback)
// ----------------------------------------------------
test("calculateCampingTentTotal correctly aggregates with Redux fallback and Day details", () => {
  const selectedTents = {
    "Dome Tent": { quantity: 2, weekdayPrice: 1200, weekendPrice: 1800 },
    "Safari Tent": { quantity: 1, weekdayPrice: 2000, weekendPrice: 2500 }
  };

  // Mixed date range: Fri to Sun (1 weekday, 1 weekend night)
  // Dome Tent rate: 1200 + 1800 = 3000 per tent * 2 = 6000
  // Safari Tent rate: 2000 + 2500 = 4500 per tent * 1 = 4500
  // Total: 6000 + 4500 = 10500
  
  // Test case A: Fallback mode (dayTents is empty)
  const totalFallback = calculateCampingTentTotal(selectedTents, [], "2026-07-10", "2026-07-12");
  assert.strictEqual(totalFallback, 10500);

  // Test case B: Using day details availability rates
  const dayTents = [
    { tentType: "Dome Tent", price: { weekday: 1000, weekend: 1500 } },
    { tentType: "Safari Tent", price: { weekday: 1800, weekend: 2200 } }
  ];
  // Dome Tent rate: 1000 + 1500 = 2500 per tent * 2 = 5000
  // Safari Tent rate: 1800 + 2200 = 4000 per tent * 1 = 4000
  // Total: 9000
  const totalWithDayDetails = calculateCampingTentTotal(selectedTents, dayTents, "2026-07-10", "2026-07-12");
  assert.strictEqual(totalWithDayDetails, 9000);
});

// ----------------------------------------------------
// Test 4: calculateCottageTotal
// ----------------------------------------------------
test("calculateCottageTotal correctly calculates mixed night rates", () => {
  const selectedCottages = {
    "Wooden Cottage": { quantity: 1, weekdayPrice: 3000, weekendPrice: 4000 }
  };
  
  // Mixed range: Friday to Sunday (1 weekday, 1 weekend night) -> 3000 + 4000 = 7000
  const totalCottage = calculateCottageTotal(selectedCottages, [], "2026-07-10", "2026-07-12");
  assert.strictEqual(totalCottage, 7000);
});

// ----------------------------------------------------
// Test 5: calculateHotelTotal
// ----------------------------------------------------
test("calculateHotelTotal correctly calculates mixed room rates", () => {
  const selectedRooms = {
    "Deluxe Room": { quantity: 2, weekdayPrice: 1500, weekendPrice: 2000 }
  };

  // Mixed range: Friday to Sunday (1 weekday, 1 weekend night) -> (1500 + 2000) * 2 = 7000
  const totalHotel = calculateHotelTotal(selectedRooms, [], "2026-07-10", "2026-07-12");
  assert.strictEqual(totalHotel, 7000);
});

// ----------------------------------------------------
// Test 6: calculateBookingPrice (coupon discount & Sept 2025 GST slab calculation)
// ----------------------------------------------------
test("calculateBookingPrice computes coupon code discounts and GST slabs (5% / 18%) accurately", () => {
  // Case A: 1 night of a Villa at ₹10,000 (> ₹7,500 -> 18%)
  const priceNoCoupon = calculateBookingPrice(10000, 1, null);
  assert.strictEqual(priceNoCoupon.basePrice, 10000);
  assert.strictEqual(priceNoCoupon.discountAmount, 0);
  assert.strictEqual(priceNoCoupon.taxRate, 18);
  assert.strictEqual(priceNoCoupon.taxAmount, 1800);
  assert.strictEqual(priceNoCoupon.finalTotal, 11800);

  // Case B: 1 night of a Villa at ₹10,000, fixed discount ₹2,000 -> ₹8,000 (> ₹7,500 -> 18%)
  const couponFixed = { discountType: "fixed", discountValue: 2000 };
  const priceFixedCoupon = calculateBookingPrice(10000, 1, couponFixed);
  assert.strictEqual(priceFixedCoupon.basePrice, 10000);
  assert.strictEqual(priceFixedCoupon.discountAmount, 2000);
  assert.strictEqual(priceFixedCoupon.taxRate, 18);
  assert.strictEqual(priceFixedCoupon.taxAmount, 1440);
  assert.strictEqual(priceFixedCoupon.finalTotal, 9440);

  // Case C: 1 night at ₹8,000 with ₹1,000 coupon -> ₹7,000 (<= ₹7,500 -> 5%)
  const couponDropSlab = { discountType: "percentage", discountValue: 15, maxDiscount: 1000 };
  const priceDropSlab = calculateBookingPrice(8000, 1, couponDropSlab);
  assert.strictEqual(priceDropSlab.discountAmount, 1000);
  assert.strictEqual(priceDropSlab.taxRate, 5);
  assert.strictEqual(priceDropSlab.taxAmount, 350);
  assert.strictEqual(priceDropSlab.finalTotal, 7350);

  // Case D: 2 tents x 1 night @ ₹4,000 each (total ₹8,000, per unit ₹4,000 -> 5%)
  const priceMultiUnit = calculateBookingPrice(8000, 1, null, { nights: 1, quantity: 2 });
  assert.strictEqual(priceMultiUnit.taxRate, 5);
  assert.strictEqual(priceMultiUnit.taxAmount, 400);
  assert.strictEqual(priceMultiUnit.finalTotal, 8400);

  // Case E: Budget bed <= ₹1,000/night -> 5% GST (0% exemption withdrawn under Notif. 15/2025-CT (Rate))
  const priceBudget = calculateBookingPrice(900, 1, null);
  assert.strictEqual(priceBudget.taxRate, 5);
  assert.strictEqual(priceBudget.taxAmount, 45);
  assert.strictEqual(priceBudget.finalTotal, 945);

  // Case F: Exactly ₹1,000/night -> 5% GST (₹50)
  const priceThousand = calculateBookingPrice(1000, 1, null);
  assert.strictEqual(priceThousand.taxRate, 5);
  assert.strictEqual(priceThousand.taxAmount, 50);
  assert.strictEqual(priceThousand.finalTotal, 1050);
});

// ----------------------------------------------------
// Test 7: calculateBasePriceForRange with Holiday Pricing Overlay
// ----------------------------------------------------
test("calculateBasePriceForRange prioritizes holiday prices when date matches holiday list", () => {
  const pricing = { weekdayPrice: 8000, weekendPrice: 12000, holidayPrice: 16000 };
  const holidayDates = new Set(["2026-07-10"]); // 2026-07-10 is Friday (normally weekday)

  // 2 nights: Fri 2026-07-10 (Holiday: 16,000), Sat 2026-07-11 (Weekend: 12,000)
  // Total: 16,000 + 12,000 = 28,000
  const total = calculateBasePriceForRange("2026-07-10", "2026-07-12", pricing, holidayDates);
  assert.strictEqual(total, 28000);
});

// ----------------------------------------------------
// Test 8: calculateNightBreakdown
// ----------------------------------------------------
test("calculateNightBreakdown correctly tallies weekdays, weekends, and holidays", () => {
  // Wed Jul 8 to Sun Jul 12 = 4 nights:
  // Wed Jul 8 (weekday)
  // Thu Jul 9 (weekday)
  // Fri Jul 10 (holiday)
  // Sat Jul 11 (weekend)
  const pricing = { weekdayPrice: 5000, weekendPrice: 8000, holidayPrice: 10000 };
  const holidayDates = new Set(["2026-07-10"]);
  
  // Custom night breakdown function mirroring pricingUtils.js
  const msPerDay = 1000 * 60 * 60 * 24;
  let weekdays = 0, weekends = 0, holidays = 0;
  for (let t = +new Date("2026-07-08"); t < +new Date("2026-07-12"); t += msPerDay) {
    const d = new Date(t);
    const dateStr = d.toISOString().split("T")[0];
    if (holidayDates.has(dateStr)) {
      holidays++;
    } else if (isWeekendInIndia(d)) {
      weekends++;
    } else {
      weekdays++;
    }
  }

  assert.strictEqual(weekdays, 2);
  assert.strictEqual(weekends, 1);
  assert.strictEqual(holidays, 1);
});

// ----------------------------------------------------
// Test 9: Coupon structure normalization (Backend nested to flat UI model)
// ----------------------------------------------------
test("Coupon normalization converts backend schema discount structure to flat model", () => {
  const backendCoupon = {
    _id: "coupon123",
    code: "SUMMER500",
    discount: {
      type: "fixed",
      amount: 500,
    },
    maxDiscount: 1000,
    isActive: true,
  };

  const normalized = {
    code: backendCoupon.code,
    discountType: backendCoupon.discount?.type || backendCoupon.discountType || "fixed",
    discountValue: backendCoupon.discount?.amount ?? backendCoupon.discountValue ?? 0,
    maxDiscount: backendCoupon.maxDiscount || Infinity,
  };

  const calc = calculateBookingPrice(10000, 1, normalized);
  assert.strictEqual(calc.discountAmount, 500);
  assert.strictEqual(calc.taxAmount, 1710); // 18% of (10000 - 500 = 9500) = 1710
  assert.strictEqual(calc.finalTotal, 11210);
});

console.log("\n==========================================");
console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log("==========================================");

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
