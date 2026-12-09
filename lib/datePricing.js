import moment from "moment-timezone";

const IST_TZ = "Asia/Kolkata";

export function isWeekendInIndia(date = new Date()) {
  const m = moment.tz(date, IST_TZ);
  if (!m.isValid()) return false;
  const day = m.day();
  return day === 0 || day === 6;
}

export function formatDateKey(date = new Date()) {
  const m = moment.tz(date, IST_TZ);
  if (!m.isValid()) return "";
  return m.format("YYYY-MM-DD");
}

function iterateStayNightsIST(checkInISO, checkOutISO) {
  if (!checkInISO || !checkOutISO) return [];
  const checkIn = moment.tz(checkInISO, IST_TZ).startOf("day");
  const checkOut = moment.tz(checkOutISO, IST_TZ).startOf("day");
  if (!checkIn.isValid() || !checkOut.isValid() || !checkIn.isBefore(checkOut)) {
    return [];
  }

  const nights = [];
  const cursor = checkIn.clone();
  while (cursor.isBefore(checkOut)) {
    nights.push(cursor.clone());
    cursor.add(1, "day");
  }
  return nights;
}

/**
 * Calculate base price across a date range using weekday/weekend/holiday rates in IST (Asia/Kolkata).
 * pricing: { weekdayPrice, weekendPrice, holidayPrice }
 * holidayDates: Set of "YYYY-MM-DD" or Array
 */
export function calculateBasePriceForRange(
  checkInISO,
  checkOutISO,
  pricing = {},
  holidayDates = new Set()
) {
  const nights = iterateStayNightsIST(checkInISO, checkOutISO);
  if (nights.length === 0) return 0;

  let base = 0;
  const holidaysSet =
    holidayDates instanceof Set ? holidayDates : new Set(holidayDates || []);

  for (const nightMoment of nights) {
    const dateStr = nightMoment.format("YYYY-MM-DD");
    const isHoliday = holidaysSet.has(dateStr);
    const day = nightMoment.day();
    const isWeekend = day === 0 || day === 6;

    let nightRate;
    if (isHoliday && pricing.holidayPrice && Number(pricing.holidayPrice) > 0) {
      nightRate = Number(pricing.holidayPrice);
    } else if (isWeekend) {
      nightRate = Number(pricing.weekendPrice ?? pricing.weekdayPrice ?? 0);
    } else {
      nightRate = Number(pricing.weekdayPrice ?? 0);
    }

    base += nightRate;
  }

  return Math.round(base * 100) / 100;
}

/**
 * Detailed breakdown of weekdays, weekends, and holidays for a given stay in IST (Asia/Kolkata).
 */
export function calculateNightBreakdown(
  checkInISO,
  checkOutISO,
  pricing = {},
  holidayDates = new Set()
) {
  const weekdayRate = Number(pricing.weekdayPrice || 0);
  const weekendRate = Number(pricing.weekendPrice ?? pricing.weekdayPrice ?? 0);
  const holidayRate = Number(
    pricing.holidayPrice && Number(pricing.holidayPrice) > 0
      ? pricing.holidayPrice
      : 0
  );

  const nights = iterateStayNightsIST(checkInISO, checkOutISO);
  if (nights.length === 0) {
    return {
      weekdays: 0,
      weekends: 0,
      holidays: 0,
      totalNights: 0,
      weekdayRate,
      weekendRate,
      holidayRate,
      weekdayTotal: 0,
      weekendTotal: 0,
      holidayTotal: 0,
      baseTotal: 0,
    };
  }

  const holidaysSet =
    holidayDates instanceof Set ? holidayDates : new Set(holidayDates || []);

  let weekdays = 0;
  let weekends = 0;
  let holidays = 0;

  for (const nightMoment of nights) {
    const dateStr = nightMoment.format("YYYY-MM-DD");
    const isHoliday = holidaysSet.has(dateStr) && holidayRate > 0;
    const day = nightMoment.day();
    const isWeekend = day === 0 || day === 6;

    if (isHoliday) {
      holidays++;
    } else if (isWeekend) {
      weekends++;
    } else {
      weekdays++;
    }
  }

  const weekdayTotal = weekdays * weekdayRate;
  const weekendTotal = weekends * weekendRate;
  const holidayTotal = holidays * (holidayRate > 0 ? holidayRate : weekdayRate);
  const baseTotal = weekdayTotal + weekendTotal + holidayTotal;
  const totalNights = weekdays + weekends + holidays;

  return {
    weekdays,
    weekends,
    holidays,
    totalNights,
    weekdayRate,
    weekendRate,
    holidayRate,
    weekdayTotal,
    weekendTotal,
    holidayTotal,
    baseTotal: Math.round(baseTotal * 100) / 100,
  };
}
