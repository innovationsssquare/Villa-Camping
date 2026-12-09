import { useState, useEffect } from "react";
import moment from "moment-timezone";
import { BaseUrl } from "@/lib/API/Baseurl";
import {
  isWeekendInIndia,
  formatDateKey,
  calculateBasePriceForRange,
  calculateNightBreakdown,
} from "./datePricing";

export {
  isWeekendInIndia,
  formatDateKey,
  calculateBasePriceForRange,
  calculateNightBreakdown,
};

// In-memory cache for holiday dates per year
const holidayCache = new Map();

function getCurrentISTYear() {
  return moment.tz("Asia/Kolkata").year();
}

/**
 * Fetch Indian holiday dates for a given year (defaults to current IST year)
 * Returns a Set of "YYYY-MM-DD" strings
 */
export async function fetchHolidayDates(year = getCurrentISTYear()) {
  if (holidayCache.has(year)) {
    return holidayCache.get(year);
  }

  try {
    const res = await fetch(`${BaseUrl}/User/holidays/long-weekends?year=${year}`);
    const json = await res.json();
    if (json.success && json.data?.holidayDates) {
      const set = new Set(json.data.holidayDates);
      holidayCache.set(year, set);
      return set;
    }
  } catch (err) {
    console.warn("[pricingUtils] Could not fetch Indian holidays:", err);
  }

  const emptySet = new Set();
  holidayCache.set(year, emptySet);
  return emptySet;
}

/**
 * React hook to access Indian holiday dates for current/target year
 */
export function useHolidayDates(year = getCurrentISTYear()) {
  const [holidayDates, setHolidayDates] = useState(() => holidayCache.get(year) || new Set());

  useEffect(() => {
    let isMounted = true;
    fetchHolidayDates(year).then((dates) => {
      if (isMounted) setHolidayDates(dates);
    });
    return () => {
      isMounted = false;
    };
  }, [year]);

  return holidayDates;
}

