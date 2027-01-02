// Shared property & unit type definitions for Villa-web.
// Values mirror villa-backend schemas and Owner-app/Propertyowner/constants/unitTypes.js.

export const VILLA_BHK_OPTIONS = Array.from({ length: 12 }, (_, idx) => {
  const n = idx + 1;
  return { label: `${n} BHK`, value: `${n}BHK` };
});

export const POOL_FILTER_OPTIONS = [
  { label: "All", value: "all" },
  { label: "With Pool", value: "with-pool" },
  { label: "Without Pool", value: "without-pool" },
];

export const VILLA_POOL_TYPE_OPTIONS = [
  { label: "Private Pool", value: "private" },
  { label: "Shared Pool", value: "shared" },
  { label: "Infinity Pool", value: "infinity" },
  { label: "Heated Pool", value: "heated" },
];

export const TENT_TYPE_OPTIONS = [
  { label: "Single Tent", value: "Single" },
  { label: "Couple Tent", value: "Couple" },
  { label: "Family Tent", value: "Family" },
  { label: "Group Tent", value: "Group Tent" },
  { label: "Triangle Tent", value: "Triangle Tent" },
  { label: "Dome Tent", value: "Dome Tent" },
  { label: "Geo Dome Tent", value: "Geo Dome Tent" },
  { label: "Bell Tent", value: "Bell Tent" },
  { label: "A-Frame Tent", value: "A-Frame Tent" },
  { label: "Safari Tent", value: "Safari Tent" },
  { label: "Swiss Tent", value: "Swiss Tent" },
  { label: "Deluxe Tent", value: "Deluxe" },
  { label: "Luxury Tent", value: "Luxury Tent" },
  { label: "AC Glamping Tent", value: "AC Glamping Tent" },
  { label: "Stargazing Bubble Tent", value: "Stargazing Bubble Tent" },
  { label: "Machan / Treehouse Tent", value: "Treehouse Tent" },
  { label: "Lakeside Tent", value: "Lakeside Tent" },
];

export const COTTAGE_TYPE_OPTIONS = [
  { label: "Single Cottage", value: "Single" },
  { label: "Couple Cottage", value: "Couple" },
  { label: "Family Cottage", value: "Family" },
  { label: "Standard Cottage", value: "Standard" },
  { label: "Premium Single", value: "Premium Single" },
  { label: "Deluxe Cottage", value: "Deluxe" },
  { label: "Super Deluxe Cottage", value: "Super Deluxe Cottage" },
  { label: "Luxury Cottage", value: "Luxury Cottage" },
  { label: "Wooden Cottage", value: "Wooden Cottage" },
  { label: "A-Frame Cottage", value: "A-Frame Cottage" },
  { label: "Stone Cottage", value: "Stone Cottage" },
  { label: "Bamboo Cottage", value: "Bamboo Cottage" },
  { label: "Mud Cottage", value: "Mud Cottage" },
  { label: "Glass Cottage", value: "Glass Cottage" },
  { label: "Treehouse Cottage", value: "Treehouse Cottage" },
  { label: "Farm Cottage", value: "Farm Cottage" },
  { label: "Garden Cottage", value: "Garden Cottage" },
  { label: "Poolside Cottage", value: "Poolside Cottage" },
  { label: "Private Pool Cottage", value: "Private Pool Cottage" },
  { label: "Lakeview Cottage", value: "Lakeview Cottage" },
  { label: "Mountain View Cottage", value: "Mountain View Cottage" },
  { label: "Duplex Cottage", value: "Duplex Cottage" },
  { label: "Honeymoon Cottage", value: "Honeymoon Cottage" },
];

export const ROOM_TYPE_OPTIONS = [
  { label: "Standard Room", value: "Standard Room" },
  { label: "Deluxe Room", value: "Deluxe Room" },
  { label: "Super Deluxe Room", value: "Super Deluxe Room" },
  { label: "Premium Room", value: "Premium Room" },
  { label: "Executive Room", value: "Executive Room" },
  { label: "Luxury Room", value: "Luxury Room" },
  { label: "Single Room", value: "Single Room" },
  { label: "Twin Room", value: "Twin Room" },
  { label: "Double Room", value: "Double Room" },
  { label: "Triple Room", value: "Triple Room" },
  { label: "Family Room", value: "Family Room" },
  { label: "Connecting Room", value: "Connecting Room" },
  { label: "Dormitory / Bunk Room", value: "Dormitory / Bunk Room" },
  { label: "Studio Room", value: "Studio Room" },
  { label: "Junior Suite", value: "Junior Suite" },
  { label: "Suite", value: "Suite" },
  { label: "Executive Suite", value: "Executive Suite" },
  { label: "Family Suite", value: "Family Suite" },
  { label: "Honeymoon Suite", value: "Honeymoon Suite" },
  { label: "Presidential Suite", value: "Presidential Suite" },
  { label: "Garden View Room", value: "Garden View Room" },
  { label: "Mountain View Room", value: "Mountain View Room" },
  { label: "Lake View Room", value: "Lake View Room" },
  { label: "Pool View Room", value: "Pool View Room" },
  { label: "Private Pool Suite", value: "Private Pool Suite" },
  { label: "Jacuzzi Suite", value: "Jacuzzi Suite" },
];

export const PROPERTY_TYPES_BY_SLUG = {
  villa: VILLA_BHK_OPTIONS,
  camping: TENT_TYPE_OPTIONS,
  cottage: COTTAGE_TYPE_OPTIONS,
  hotel: ROOM_TYPE_OPTIONS,
};

export const SUBTYPE_HEADINGS = {
  villa: "Villa Size (BHK)",
  camping: "Tent Type",
  cottage: "Cottage Type",
  hotel: "Room Type",
};

const SUFFIX_BY_CATEGORY = {
  camping: /\s+tent$/i,
  cottage: /\s+cottage$/i,
  hotel: /\s+room$/i,
};

export function normalizeUnitToken(value, categorySlug = "") {
  const norm = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (!norm) return "";

  const cat = String(categorySlug || "").trim().toLowerCase();
  if (cat === "villa" || /^\d+\s*bhk$/.test(norm)) {
    return norm.replace(/\s+/g, "");
  }

  const suffixRegex = SUFFIX_BY_CATEGORY[cat];
  if (suffixRegex) {
    return norm.replace(suffixRegex, "").trim();
  }
  return norm.replace(/\s+(?:tent|cottage|room)$/i, "").trim();
}

export function matchesUnitSubtype(property, wantedValue, categorySlug = "") {
  const propCat = String(
    categorySlug || property?.type || property?.category || ""
  )
    .trim()
    .toLowerCase();
  const wanted = normalizeUnitToken(wantedValue, propCat);
  if (!wanted) return true;

  const candidates = [];
  if (property?.bhkType) candidates.push(property.bhkType);
  if (property?.subtype) candidates.push(property.subtype);
  if (Array.isArray(property?.unitTypes)) {
    candidates.push(...property.unitTypes);
  }
  if (Array.isArray(property?.tents)) {
    property.tents.forEach((t) => t?.tentType && candidates.push(t.tentType));
  }
  if (Array.isArray(property?.units)) {
    property.units.forEach((u) => u?.cottageType && candidates.push(u.cottageType));
  }
  if (Array.isArray(property?.rooms)) {
    property.rooms.forEach((r) => r?.roomType && candidates.push(r.roomType));
  }

  return candidates.some(
    (token) => normalizeUnitToken(token, propCat) === wanted
  );
}

const VALID_POOL_TYPES = new Set(["private", "shared", "infinity", "heated"]);
const POOL_AMENITY_RX =
  /swimming\s*pool|private\s*pool|infinity\s*pool|heated\s*pool|shared\s*pool|\bpool\b/i;

export function matchesPoolFilter(property, poolFilter = "all", poolType = null) {
  const mode = String(poolFilter || "all").trim().toLowerCase();
  const wantedPoolType = String(poolType || "").trim().toLowerCase();
  const needsPoolType = VALID_POOL_TYPES.has(wantedPoolType);

  if (mode === "all" && !needsPoolType) return true;

  const explicitHasPool =
    typeof property?.hasPool === "boolean" ? property.hasPool : null;
  const docPoolType = String(property?.poolType || "")
    .trim()
    .toLowerCase();
  const amenitiesText = [
    ...(Array.isArray(property?.topamenities) ? property.topamenities : []),
    ...(Array.isArray(property?.amenities) ? property.amenities : []),
  ]
    .map((a) => (typeof a === "string" ? a : a?.name || ""))
    .join(" | ")
    .toLowerCase();

  const hasPoolAmenity = POOL_AMENITY_RX.test(amenitiesText);
  const effectiveHasPool =
    explicitHasPool === true ||
    VALID_POOL_TYPES.has(docPoolType) ||
    (explicitHasPool === null && hasPoolAmenity);

  if (mode === "without-pool" || mode === "false") {
    return !effectiveHasPool;
  }

  if (mode === "with-pool" || mode === "true" || needsPoolType) {
    if (!effectiveHasPool) return false;
    if (!needsPoolType) return true;
    if (VALID_POOL_TYPES.has(docPoolType)) {
      return docPoolType === wantedPoolType;
    }
    if (explicitHasPool === null) {
      return amenitiesText.includes(`${wantedPoolType} pool`);
    }
    return false;
  }

  return true;
}
