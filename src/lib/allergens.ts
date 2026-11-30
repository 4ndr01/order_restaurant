import type { MenuLocale } from "./menu-locale";

/**
 * Les 14 allergènes à déclaration obligatoire (règlement européen INCO
 * n° 1169/2011, annexe II). Le restaurant coche ceux que contient chaque plat ;
 * le client les voit avant de commander, dans la langue de la carte.
 * `label` reste le libellé français, celui de l'administration.
 */
export const ALLERGENS = [
  { code: "gluten", label: "Gluten", en: "Gluten", es: "Gluten", de: "Gluten" },
  { code: "crustaces", label: "Crustacés", en: "Crustaceans", es: "Crustáceos", de: "Krebstiere" },
  { code: "oeufs", label: "Œufs", en: "Eggs", es: "Huevos", de: "Eier" },
  { code: "poissons", label: "Poissons", en: "Fish", es: "Pescado", de: "Fisch" },
  { code: "arachides", label: "Arachides", en: "Peanuts", es: "Cacahuetes", de: "Erdnüsse" },
  { code: "soja", label: "Soja", en: "Soy", es: "Soja", de: "Soja" },
  { code: "lait", label: "Lait", en: "Milk", es: "Leche", de: "Milch" },
  {
    code: "fruits_a_coque",
    label: "Fruits à coque",
    en: "Nuts",
    es: "Frutos de cáscara",
    de: "Schalenfrüchte",
  },
  { code: "celeri", label: "Céleri", en: "Celery", es: "Apio", de: "Sellerie" },
  { code: "moutarde", label: "Moutarde", en: "Mustard", es: "Mostaza", de: "Senf" },
  { code: "sesame", label: "Sésame", en: "Sesame", es: "Sésamo", de: "Sesam" },
  { code: "sulfites", label: "Sulfites", en: "Sulphites", es: "Sulfitos", de: "Sulfite" },
  { code: "lupin", label: "Lupin", en: "Lupin", es: "Altramuces", de: "Lupinen" },
  { code: "mollusques", label: "Mollusques", en: "Molluscs", es: "Moluscos", de: "Weichtiere" },
] as const;

export type Allergen = (typeof ALLERGENS)[number]["code"];

function labelFor(allergen: (typeof ALLERGENS)[number], locale: MenuLocale): string {
  if (locale === "en") return allergen.en;
  if (locale === "es") return allergen.es;
  if (locale === "de") return allergen.de;
  return allergen.label;
}

const LABELS = new Map<string, (typeof ALLERGENS)[number]>(
  ALLERGENS.map((allergen) => [allergen.code, allergen]),
);

/** Garde uniquement les codes connus, sans doublon, dans l'ordre officiel. */
export function normalizeAllergens(value: unknown): Allergen[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const wanted = new Set(value.filter((code): code is string => typeof code === "string"));
  return ALLERGENS.filter((allergen) => wanted.has(allergen.code)).map((allergen) => allergen.code);
}

export function allergenLabels(codes: readonly string[], locale: MenuLocale = "fr"): string[] {
  return codes
    .map((code) => LABELS.get(code))
    .filter((allergen): allergen is (typeof ALLERGENS)[number] => Boolean(allergen))
    .map((allergen) => labelFor(allergen, locale));
}
