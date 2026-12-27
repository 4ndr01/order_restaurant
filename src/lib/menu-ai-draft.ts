import { type Allergen } from "./allergens";
import { parseMenuCsv } from "./menu-import";

export const MENU_AI_MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MENU_AI_MAX_PAGES = 5;
export const MENU_AI_MAX_ITEMS = 160;

export type ExtractedMenuItem = {
  category: string;
  name: string;
  description: string;
  price: string;
  allergenEvidence: string;
  note: string;
};

export type MenuAiDraftItem = ExtractedMenuItem & {
  id: number;
  included: boolean;
  allergens: Allergen[];
};

/** Une valeur absente reste à compléter, jamais un prix à zéro par défaut. */
function textField(value: unknown): string {
  if (value === null) return "";
  if (typeof value !== "string") throw new Error("Champ d'extraction invalide.");
  if (value.length > 1000) throw new Error("Champ d'extraction trop long.");
  return value.trim();
}

/** Validation runtime indépendante du modèle : aucun code ou HTML interprété. */
export function parseMenuAnnotation(annotation: unknown): ExtractedMenuItem[] {
  if (typeof annotation !== "string" || annotation.length > 250_000) throw new Error("Annotation absente ou trop volumineuse.");
  const parsed = JSON.parse(annotation) as unknown;
  if (!parsed || typeof parsed !== "object" || !('items' in parsed) || !Array.isArray(parsed.items)) {
    throw new Error("Format d'extraction invalide.");
  }
  if (parsed.items.length === 0) throw new Error("Aucun plat détecté. Essayez un document plus lisible.");
  if (parsed.items.length > MENU_AI_MAX_ITEMS) throw new Error("Trop de plats détectés. Scindez la carte en plusieurs documents.");
  return parsed.items.map((row: unknown) => {
    if (!row || typeof row !== "object") throw new Error("Ligne d'extraction invalide.");
    const item = row as Record<string, unknown>;
    return {
      category: textField(item.category), name: textField(item.name),
      description: textField(item.description), price: textField(item.price),
      allergenEvidence: textField(item.allergen_evidence), note: textField(item.note),
    };
  });
}

export function toMenuAiDraft(items: readonly ExtractedMenuItem[]): MenuAiDraftItem[] {
  return items.map((item, index) => ({ ...item, id: index + 1, included: true, allergens: [] }));
}

function csvValue(value: string): string {
  return `"${value.replace(/\r?\n|\r/g, " ").replace(/"/g, '""')}"`;
}

/** Réutilise les validations CSV existantes. L'import exclut les lignes décochées. */
export function reviewedMenuCsv(draft: readonly MenuAiDraftItem[]): { csv: string; selected: MenuAiDraftItem[]; errors: Record<number, string[]>; fatal: string | null } {
  const selected = draft.filter((item) => item.included);
  const csv = "categorie;nom;description;prix;allergenes\n" + selected.map((item) =>
    [item.category, item.name, item.description, item.price, item.allergens.join(";")].map(csvValue).join(";"),
  ).join("\n") + "\n";
  const parsed = parseMenuCsv(csv);
  const errors: Record<number, string[]> = {};
  for (const [index, item] of selected.entries()) {
    const rowErrors = [...(parsed.rows[index]?.errors ?? [])];
    if (rowErrors.length) errors[item.id] = rowErrors;
  }
  return { csv, selected, errors, fatal: parsed.fatal };
}

/** Une seule confirmation explicite, liée au brouillon prévisualisé et inchangé. */
export function canCommitMenuAi(review: ReturnType<typeof reviewedMenuCsv>, validatedCsv: string | null, confirmed: boolean): boolean {
  return confirmed && validatedCsv !== null && review.csv === validatedCsv
    && review.selected.length > 0 && !review.fatal && Object.keys(review.errors).length === 0;
}
