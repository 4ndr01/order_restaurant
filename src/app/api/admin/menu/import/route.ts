import { allergenLabels } from "@/lib/allergens";
import { requireSession } from "@/lib/auth";
import {
  MENU_CSV_TEMPLATE,
  MENU_IMPORT_MAX_CHARS,
  foldText,
  menuCsvReady,
  parseMenuCsv,
  type MenuCsvRow,
} from "@/lib/menu-import";
import { importMenuRows, listCategories } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  return new Response(MENU_CSV_TEMPLATE, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="modele-menu.csv"',
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) {
    return Response.json({ error: "Le fichier est vide." }, { status: 400 });
  }
  if (csv.length > MENU_IMPORT_MAX_CHARS) {
    return Response.json({ error: "Le fichier est trop volumineux." }, { status: 400 });
  }

  const parsed = parseMenuCsv(csv);
  const categories = await listCategories(auth.session.restaurantId);
  const known = new Set(categories.map((category) => foldText(category.name)));
  const announced = new Set<string>();
  const rows = parsed.rows.map((row) => {
    const categoryError = row.errors.some((error) => error.startsWith("La catégorie"));
    let categoryStatus: "existing" | "new" | "invalid" = "invalid";
    if (row.category && !categoryError) {
      const key = foldText(row.category);
      if (known.has(key)) {
        categoryStatus = "existing";
      } else {
        categoryStatus = "new";
        announced.add(row.category.trim());
      }
    }
    return {
      line: row.line,
      category: row.category,
      name: row.name,
      description: row.description,
      price: row.price,
      allergens: row.allergens,
      allergenLabels: allergenLabels(row.allergens),
      errors: row.errors,
      categoryStatus,
    };
  });
  const preview = {
    fatal: parsed.fatal,
    ok: parsed.fatal === null && menuCsvReady(parsed.rows),
    rows,
    summary: {
      total: rows.length,
      ready: rows.filter((row) => row.errors.length === 0).length,
      errors: rows.filter((row) => row.errors.length > 0).length,
      newCategories: [...announced],
    },
  };

  if (parsed.fatal) {
    return Response.json({ error: parsed.fatal, ...preview }, { status: 400 });
  }
  if (body?.commit !== true) {
    return Response.json(preview);
  }
  if (!preview.ok) {
    return Response.json(
      { error: "Corrigez les lignes en erreur avant d'enregistrer.", ...preview },
      { status: 400 },
    );
  }

  const ready = parsed.rows.filter((row): row is MenuCsvRow & { price: number } => row.price !== null);
  const created = await importMenuRows(auth.session.restaurantId, ready);
  return Response.json({ ...preview, ...created }, { status: 201 });
}
