/**
 * Informations légales de l'éditeur, centralisées pour les pages légales.
 *
 * Le site et l'email de contact sont les seules données connues. Les champs
 * d'identité restent des chaînes vides tant que la société n'est pas
 * immatriculée : ne pas y inventer de raison sociale, de forme, de capital,
 * de SIRET, de RCS, de numéro de TVA, d'adresse, de directeur de la
 * publication ni de téléphone, et jamais d'adresse personnelle.
 *
 * Pour compléter plus tard, remplacer la chaîne vide par la valeur réelle.
 * Une valeur non vide qui ne commence pas par « [ » s'affiche. Une valeur
 * vide reste cachée, et les pages indiquent que l'éditeur est en cours
 * d'immatriculation.
 */
export const LEGAL = {
  website: "https://wegood.kim",
  contactEmail: "contact@wegood.kim",
  /** Raison sociale. */
  companyName: "",
  /** Forme juridique, par exemple SAS ou SARL. */
  legalForm: "",
  /** Capital social. */
  capital: "",
  /** Adresse du siège social. Jamais une adresse personnelle. */
  address: "",
  /** SIRET et ville du RCS. */
  registration: "",
  /** Numéro de TVA intracommunautaire. */
  vatNumber: "",
  /** Directeur de la publication. */
  publicationDirector: "",
  /** Téléphone de l'éditeur. */
  phone: "",
  lastUpdated: "3 décembre 2026",
};

/** Phrase affichée tant que la raison sociale n'est pas renseignée. */
export const PUBLISHER_PENDING =
  "Éditeur : en cours d'immatriculation. Les mentions légales seront complétées dès l'immatriculation de la société.";

export const HOST = {
  name: "Render Services, Inc.",
  address: "525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis",
  website: "https://render.com",
  /** Région où l'application tourne. L'adresse ci-dessus est celle de la société. */
  region: "Francfort, Allemagne (Union européenne)",
};

export const DATABASE = {
  name: "Neon",
  region: "eu-central-1, Francfort (Union européenne)",
};

/** Vrai tant que la valeur est vide ou encore entre crochets. */
export function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith("[");
}

/** Valeur affichable, ou null si elle reste à compléter. */
export function knownLegal(value: string): string | null {
  const trimmed = value.trim();
  return isPlaceholder(trimmed) ? null : trimmed;
}
