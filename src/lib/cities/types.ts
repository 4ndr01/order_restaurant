import { BRAND_NAME } from "@/lib/brand";
import { ANNOUNCED_PLAN, TRIAL_PERIOD_DAYS, formatPublicPrice } from "@/lib/plans";

export const PRICE = formatPublicPrice(ANNOUNCED_PLAN.priceCents);
export const TRIAL_DAYS = TRIAL_PERIOD_DAYS;
export { BRAND_NAME };

export type CityLink = { href: string; label: string };

export type CitySection = {
  id: string;
  title: string;
  paragraphs: readonly string[];
  links?: readonly CityLink[];
};

export type CityLandingData = {
  slug: string;
  name: string;
  region: string;
  metaTitle: string;
  description: string;
  h1: string;
  intro: string;
  blurb: string;
  sections: readonly CitySection[];
  faq: readonly { q: string; a: string }[];
  href: string;
};

export function defineCity(data: Omit<CityLandingData, "href">): CityLandingData {
  return { ...data, href: `/commande-a-table-${data.slug}` };
}
