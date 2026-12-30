import TermsOfServicePage from "../terms-of-service/page";
import { getSiteUrl } from "@/lib/lonavalaSeo";

export const metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for booking luxury villas and campsites on ThevillaCamp.",
  alternates: {
    canonical: `${getSiteUrl()}/terms-of-service`,
  },
};

export default function TermsAndConditionsRoute() {
  return <TermsOfServicePage />;
}
