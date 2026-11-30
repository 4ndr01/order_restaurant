import { ALLERGENS, normalizeAllergens, type Allergen } from "./allergens";

/**
 * Import CSV de la carte : catégorie, nom, description, prix, allergènes.
 * Le fichier est relu ici avant tout enregistrement. Rien n'est écrit.
 */

export const MENU_IMPORT_MAX_ROWS = 300;
export const MENU_IMPORT_MAX_CHARS = 200_000;

const NAME_MAX = 80;
const DESCRIPTION_MAX = 200;
const CATEGORY_MAX = 40;
const PRICE_MAX = 10_000;

export const MENU_CSV_TEMPLATE =
  "\uFEFFcategorie,nom,description,prix,allergenes\n" +
  'Entrées,Soupe à l\'oignon,Bouillon gratiné,8.50,"gluten;lait"\n' +
  "Plats,Steak frites,Pièce de bœuf et frites,18,\n" +
  'Desserts,Tarte au citron,"Citron, meringue",7.00,oeufs;lait\n';

type Column = "category" | "name" | "description" | "price" | "allergens";

const HEADER_ALIASES: Record<string, Column> = {
  categorie: "category",
  category: "category",
  nom: "name",
  name: "name",
  description: "description",
  prix: "price",
  price: "price",
  allergenes: "allergens",
  allergens: "allergens",
  allergen: "allergens",
};

export type MenuCsvRow = {
  line: number;
  category: string;
  name: string;
  description: string;
  price: number | null;
  allergens: Allergen[];
  errors: string[];
};

export type MenuCsvParse = { fatal: string | null; rows: MenuCsvRow[] };

export function foldText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const ALLERGEN_BY_LABEL = new Map<string, Allergen>();
for (const allergen of ALLERGENS) {
  ALLERGEN_BY_LABEL.set(foldText(allergen.code), allergen.code);
  ALLERGEN_BY_LABEL.set(foldText(allergen.label), allergen.code);
  ALLERGEN_BY_LABEL.set(foldText(allergen.en), allergen.code);
  ALLERGEN_BY_LABEL.set(foldText(allergen.es), allergen.code);
  ALLERGEN_BY_LABEL.set(foldText(allergen.de), allergen.code);
}
for (const [label, code] of [
  ["cereals containing gluten", "gluten"],
  ["gluten", "gluten"],
  ["crustaceans", "crustaces"],
  ["shellfish", "crustaces"],
  ["tree nuts", "fruits_a_coque"],
  ["nuts", "fruits_a_coque"],
  ["noix", "fruits_a_coque"],
  ["soybeans", "soja"],
  ["soy", "soja"],
  ["sulphites", "sulfites"],
  ["sulfites", "sulfites"],
  ["sulphur dioxide and sulphites", "sulfites"],
  ["sesame seeds", "sesame"],
  ["mollusks", "mollusques"],
  ["peanut", "arachides"],
  ["peanuts", "arachides"],
  ["egg", "oeufs"],
  ["eggs", "oeufs"],
  ["fish", "poissons"],
  ["milk", "lait"],
  ["celery", "celeri"],
  ["mustard", "moutarde"],
  ["lupins", "lupin"],
] as const) {
  ALLERGEN_BY_LABEL.set(foldText(label), code);
}

type RawRow = { line: number; cells: string[] };

function parseTable(text: string, delimiter: string): RawRow[] {
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: RawRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let cellLine = 1;

  function pushCell() {
    cells.push(cell);
    cell = "";
  }

  function pushRow() {
    pushCell();
    if (cells.some((value) => value.trim() !== "")) {
      rows.push({ line: cellLine, cells });
    }
    cells = [];
    cellLine = line + 1;
  }

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        if (char === "\n") line += 1;
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      pushCell();
    } else if (char === "\n") {
      pushRow();
      line += 1;
    } else {
      cell += char;
    }
  }
  if (cell.length > 0 || cells.length > 0) {
    pushRow();
  }
  return rows;
}

function detectDelimiter(text: string): string {
  const first = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).find((line) => line.trim() !== "") ?? "";
  const commas = (first.match(/,/g) ?? []).length;
  const semis = (first.match(/;/g) ?? []).length;
  return semis > commas ? ";" : ",";
}

function headerIndex(cells: string[]): Map<Column, number> | null {
  const index = new Map<Column, number>();
  for (let position = 0; position < cells.length; position += 1) {
    const column = HEADER_ALIASES[foldText(cells[position] ?? "")];
    if (column && !index.has(column)) index.set(column, position);
  }
  if (!index.has("category") || !index.has("name") || !index.has("price")) return null;
  return index;
}

function cellAt(cells: string[], index: Map<Column, number>, column: Column): string {
  const position = index.get(column);
  return position === undefined ? "" : (cells[position] ?? "").trim();
}

function parsePrice(raw: string): number | null {
  const cleaned = raw.replace(/\s/g, "").replace("€", "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const price = Number(cleaned);
  if (!Number.isFinite(price) || price < 0 || price > PRICE_MAX) return null;
  return Math.round(price * 100) / 100;
}

function parseAllergens(raw: string): { allergens: Allergen[]; errors: string[] } {
  if (!raw.trim()) return { allergens: [], errors: [] };
  const tokens = raw.split(/[;|,/]/).map((token) => token.trim()).filter(Boolean);
  const errors: string[] = [];
  const known: string[] = [];
  for (const token of tokens) {
    const code = ALLERGEN_BY_LABEL.get(foldText(token));
    if (!code) {
      errors.push(`Allergène inconnu : ${token}.`);
    } else {
      known.push(code);
    }
  }
  return { allergens: normalizeAllergens(known), errors };
}

export function parseMenuCsv(text: string): MenuCsvParse {
  if (text.length > MENU_IMPORT_MAX_CHARS) {
    return { fatal: "Le fichier est trop volumineux.", rows: [] };
  }
  const table = parseTable(text, detectDelimiter(text));
  if (table.length === 0) {
    return { fatal: "Le fichier est vide.", rows: [] };
  }
  const header = headerIndex(table[0].cells);
  if (!header) {
    return {
      fatal: "En-têtes attendus : categorie, nom, description, prix, allergenes.",
      rows: [],
    };
  }
  const data = table.slice(1);
  if (data.length === 0) {
    return { fatal: "Le fichier ne contient aucun plat.", rows: [] };
  }
  if (data.length > MENU_IMPORT_MAX_ROWS) {
    return { fatal: `Trop de plats : ${MENU_IMPORT_MAX_ROWS} au maximum.`, rows: [] };
  }

  const rows = data.map((raw) => {
    const errors: string[] = [];
    const category = cellAt(raw.cells, header, "category");
    const name = cellAt(raw.cells, header, "name");
    const description = cellAt(raw.cells, header, "description");
    const priceRaw = cellAt(raw.cells, header, "price");
    const allergenRaw = cellAt(raw.cells, header, "allergens");

    if (!category) errors.push("La catégorie est obligatoire.");
    else if (category.length > CATEGORY_MAX) errors.push(`La catégorie dépasse ${CATEGORY_MAX} caractères.`);
    if (!name) errors.push("Le nom est obligatoire.");
    else if (name.length > NAME_MAX) errors.push(`Le nom dépasse ${NAME_MAX} caractères.`);
    if (description.length > DESCRIPTION_MAX) {
      errors.push(`La description dépasse ${DESCRIPTION_MAX} caractères.`);
    }
    const price = priceRaw ? parsePrice(priceRaw) : null;
    if (!priceRaw) errors.push("Le prix est obligatoire.");
    else if (price === null) errors.push("Prix invalide.");

    const allergens = parseAllergens(allergenRaw);
    errors.push(...allergens.errors);

    return {
      line: raw.line,
      category,
      name,
      description,
      price,
      allergens: allergens.allergens,
      errors,
    };
  });

  return { fatal: null, rows };
}

export function menuCsvReady(rows: readonly MenuCsvRow[]): boolean {
  return rows.length > 0 && rows.every((row) => row.errors.length === 0 && row.price !== null);
}
