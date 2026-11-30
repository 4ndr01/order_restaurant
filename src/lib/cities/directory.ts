import { CITY_LANDINGS } from "./index";

export type CityDirectoryEntry = {
  href: string;
  name: string;
  region: string;
  blurb: string;
};

/**
 * Villes déjà publiées avant l'ouverture au reste de la France.
 * Leur page reste un fichier à part. L'index et le pied de page les reprennent ici.
 */
const EARLIER_CITIES: readonly CityDirectoryEntry[] = [
  {
    href: "/commande-a-table-rennes",
    name: "Rennes",
    region: "Bretagne",
    blurb: "Tables, terrasse, horaires du midi et du soir, pour une salle rennaise.",
  },
  {
    href: "/commande-a-table-saint-malo",
    name: "Saint-Malo",
    region: "Bretagne",
    blurb: "Intra-muros et terrasse : fermer dehors sans retirer les codes.",
  },
  {
    href: "/commande-a-table-saint-brieuc",
    name: "Saint-Brieuc",
    region: "Bretagne",
    blurb: "Brasserie de centre : la terrasse coupée par la pluie, le règlement en salle ou sur le téléphone.",
  },
  {
    href: "/commande-a-table-vannes",
    name: "Vannes",
    region: "Bretagne",
    blurb: "Le déjeuner : une galette, puis un dessert, deux commandes sur la même table.",
  },
  {
    href: "/commande-a-table-laval",
    name: "Laval",
    region: "Pays de la Loire",
    blurb: "Le service du midi avec une petite équipe, et un plat du jour retiré sans réimprimer.",
  },
  {
    href: "/commande-a-table-nantes",
    name: "Nantes",
    region: "Pays de la Loire",
    blurb: "Le soir en ville : un service qui peut passer minuit, des tournées successives.",
  },
];

export const REGION_ORDER = [
  "Île-de-France",
  "Hauts-de-France",
  "Grand Est",
  "Normandie",
  "Bretagne",
  "Pays de la Loire",
  "Centre-Val de Loire",
  "Bourgogne-Franche-Comté",
  "Auvergne-Rhône-Alpes",
  "Nouvelle-Aquitaine",
  "Occitanie",
  "Provence-Alpes-Côte d'Azur",
] as const;

export const CITY_DIRECTORY: readonly CityDirectoryEntry[] = [
  ...EARLIER_CITIES,
  ...CITY_LANDINGS.map((city) => ({
    href: city.href,
    name: city.name,
    region: city.region,
    blurb: city.blurb,
  })),
];

export function citiesByRegion(): { region: string; cities: CityDirectoryEntry[] }[] {
  return REGION_ORDER.map((region) => ({
    region,
    cities: CITY_DIRECTORY.filter((city) => city.region === region).sort((a, b) =>
      a.name.localeCompare(b.name, "fr"),
    ),
  })).filter((group) => group.cities.length > 0);
}
