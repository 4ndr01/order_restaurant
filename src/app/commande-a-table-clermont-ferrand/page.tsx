import type { Metadata } from "next";
import CityLanding from "@/components/CityLanding";
import { cityBySlug } from "@/lib/cities";
import { publicPageMetadata } from "@/lib/seo";

const city = cityBySlug("clermont-ferrand");

export const metadata: Metadata = publicPageMetadata({
  title: city.metaTitle,
  description: city.description,
  path: city.href,
});

export default function Page() {
  return <CityLanding city={city} />;
}
