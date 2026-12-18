import CampingDetails from "@/components/Propertyviewcomponents/camping-details";
import Tentview from "@/components/Tentscreen/Tentview";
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
    `/Camping/get/camping/${id}`,
    [`/camping/get/camping/${id}`]
  );

  if (confirmedNotFound) {
    return buildPropertyRouteMetadata({
      property,
      id,
      routePrefix: "view-Camping",
      categoryLabel: "Camping",
      fallbackDescription:
        "Book Pawna Lake camping and waterfront glamping tents with live BBQ & bonfire on ThevillaCamp.",
      includeLanguages: true,
    });
  }

  return buildPropertyRouteMetadata({
    property:
      property || { _id: id, name: `Camping ${id}`, isapproved: "approved", isLive: true },
    id,
    routePrefix: "view-Camping",
    categoryLabel: "Camping",
    fallbackDescription:
      "Book Pawna Lake camping and waterfront glamping tents with live BBQ & bonfire on ThevillaCamp.",
    includeLanguages: true,
  });
}

export default async function Home({ params }) {
  const { id } = await params;
  const { property: camping, confirmedNotFound } = await fetchServerPropertyDetail(
    `/Camping/get/camping/${id}`,
    [`/camping/get/camping/${id}`]
  );

  // Only return 404 when confirmed missing, deleted, unapproved, or inactive
  if (confirmedNotFound) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      {camping && <JsonLd villa={camping} category="Camping" />}
      {camping && <TrackPropertyVisit property={camping} category="Camping" />}
      <Tentview initialCamping={camping} />
      <CampingDetails initialCamping={camping} />
      {camping && <PropertySeoSummary property={camping} categoryLabel="Camping" />}
    </div>
  );
}
