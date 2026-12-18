import Viewhotel from "@/components/Hotelscreen/Viewhotel";
import HotelDetails from "@/components/Propertyviewcomponents/hotel-details";
import JsonLd from "@/components/Propertyviewcomponents/JsonLd";
import PropertySeoSummary from "@/components/Propertyviewcomponents/PropertySeoSummary";
import TrackPropertyVisit from "@/components/Propertyviewcomponents/TrackPropertyVisit";
import { fetchServerPropertyDetail } from "@/lib/serverPropertyFetch";
import { buildPropertyRouteMetadata } from "@/lib/lonavalaSeo";
import { notFound } from "next/navigation";

// Incremental Static Regeneration: revalidate background cache once every 60 seconds
export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const { property, confirmedNotFound } = await fetchServerPropertyDetail(
    `/Hotel/get/hotel/${id}`,
    [`/hotel/get/hotel/${id}`]
  );

  if (confirmedNotFound) {
    return buildPropertyRouteMetadata({
      property,
      id,
      routePrefix: "view-Hotel",
      categoryLabel: "Hotel",
      fallbackDescription:
        "Book boutique hotels, suites, and pool resorts in Lonavala and Khandala on ThevillaCamp.",
      includeLanguages: true,
    });
  }

  return buildPropertyRouteMetadata({
    property:
      property || { _id: id, name: `Hotel ${id}`, isapproved: "approved", isLive: true },
    id,
    routePrefix: "view-Hotel",
    categoryLabel: "Hotel",
    fallbackDescription:
      "Book boutique hotels, suites, and pool resorts in Lonavala and Khandala on ThevillaCamp.",
    includeLanguages: true,
  });
}

export default async function Home({ params }) {
  const { id } = await params;
  const { property: hotel, confirmedNotFound } = await fetchServerPropertyDetail(
    `/Hotel/get/hotel/${id}`,
    [`/hotel/get/hotel/${id}`]
  );

  // Only return 404 when confirmed missing, deleted, unapproved, or inactive
  if (confirmedNotFound) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      {hotel && <JsonLd villa={hotel} category="Hotel" />}
      {hotel && <TrackPropertyVisit property={hotel} category="Hotel" />}
      <Viewhotel initialHotel={hotel} />
      <HotelDetails initialHotel={hotel} />
      {hotel && <PropertySeoSummary property={hotel} categoryLabel="Hotel" />}
    </div>
  );
}
