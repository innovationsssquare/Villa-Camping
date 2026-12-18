import PropertyDetails from "@/components/Propertyviewcomponents/property-details";
import Villascreen from "@/components/Propertyviewcomponents/Villascreen";
import Villaview from "@/components/Villascreen/Villaview";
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
    `/Villa/get/villa/${id}`,
    [`/villa/get/villa/${id}`]
  );

  if (confirmedNotFound) {
    return buildPropertyRouteMetadata({
      property,
      id,
      routePrefix: "view-Villa",
      categoryLabel: "Villa",
      fallbackDescription:
        "Book verified private pool villas and holiday homes in Lonavala on ThevillaCamp.",
    });
  }

  return buildPropertyRouteMetadata({
    property:
      property || { _id: id, name: `Villa ${id}`, isapproved: "approved", isLive: true },
    id,
    routePrefix: "view-Villa",
    categoryLabel: "Villa",
    fallbackDescription:
      "Book verified private pool villas and holiday homes in Lonavala on ThevillaCamp.",
  });
}

export default async function Home({ params }) {
  const { id } = await params;
  const { property: villa, confirmedNotFound } = await fetchServerPropertyDetail(
    `/Villa/get/villa/${id}`,
    [`/villa/get/villa/${id}`]
  );

  // Only return 404 when confirmed missing, deleted, unapproved, or inactive
  if (confirmedNotFound) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      {/* Structured data for SEO */}
      {villa && <JsonLd villa={villa} category="Villa" />}
      {villa && <TrackPropertyVisit property={villa} category="Villa" />}
      <Villaview initialVilla={villa} />
      <PropertyDetails initialVilla={villa} />
      {villa && <PropertySeoSummary property={villa} categoryLabel="Villa" />}
    </div>
  );
}
