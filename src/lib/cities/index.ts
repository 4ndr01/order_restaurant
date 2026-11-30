import { EST_NORD } from "./est-nord";
import { METROPOLES } from "./metropoles";
import { OUEST_CENTRE } from "./ouest-centre";
import { SUD_EST } from "./sud-est";
import { SUD_OUEST } from "./sud-ouest";
import type { CityLandingData } from "./types";

export type { CityLandingData, CityLink, CitySection } from "./types";

/** Villes ajoutées au-delà de l'Ouest déjà en ligne. Nantes et Rennes existent à part. */
export const CITY_LANDINGS: readonly CityLandingData[] = [
  ...METROPOLES,
  ...EST_NORD,
  ...OUEST_CENTRE,
  ...SUD_OUEST,
  ...SUD_EST,
];

const BY_SLUG = new Map(CITY_LANDINGS.map((city) => [city.slug, city]));

export function cityBySlug(slug: string): CityLandingData {
  const city = BY_SLUG.get(slug);
  if (!city) {
    throw new Error(`Ville inconnue : ${slug}`);
  }
  return city;
}
