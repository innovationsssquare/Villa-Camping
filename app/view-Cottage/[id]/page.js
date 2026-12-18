import Cottageview from "@/components/Cottagescreen/Cottageview";
import CottageDetails from "@/components/Propertyviewcomponents/cottage-details";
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
    `/Cottage/get/cottage/${id}`,
    [`/cottage/get/cottage/${id}`]
  );

  if (confirmedNotFound) {
    return buildPropertyRouteMetadata({
      property,
      id,
      routePrefix: "view-Cottage",
      categoryLabel: "Cottage",
      fallbackDescription:
        "Book cozy cottages, chalets, and farm stays in Lonavala and Pawna Lake on ThevillaCamp.",
      includeLanguages: true,
    });
  }

  return buildPropertyRouteMetadata({
    property:
      property || { _id: id, name: `Cottage ${id}`, isapproved: "approved", isLive: true },
    id,
    routePrefix: "view-Cottage",
    categoryLabel: "Cottage",
    fallbackDescription:
      "Book cozy cottages, chalets, and farm stays in Lonavala and Pawna Lake on ThevillaCamp.",
    includeLanguages: true,
  });
}

export default async function Home({ params }) {
  const { id } = await params;
  const { property: cottage, confirmedNotFound } = await fetchServerPropertyDetail(
    `/Cottage/get/cottage/${id}`,
    [`/cottage/get/cottage/${id}`]
  );

  // Only return 404 when confirmed missing, deleted, unapproved, or inactive
  if (confirmedNotFound) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      {cottage && <JsonLd villa={cottage} category="Cottage" />}
      {cottage && <TrackPropertyVisit property={cottage} category="Cottage" />}
      <Cottageview initialCottage={cottage} />
      <CottageDetails initialCottage={cottage} />
      {cottage && <PropertySeoSummary property={cottage} categoryLabel="Cottage" />}
    </div>
  );
}
