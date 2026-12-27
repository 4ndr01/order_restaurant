"use client";

import { useState } from "react";
import { api } from "@/lib/client";

type PreviewRow = {
  line: number;
  category: string;
  name: string;
  description: string;
  price: number | null;
  allergenLabels: string[];
  errors: string[];
  categoryStatus: "existing" | "new" | "invalid";
};

type Preview = {
  ok: boolean;
  fatal: string | null;
  rows: PreviewRow[];
  summary: { total: number; ready: number; errors: number; newCategories: string[] };
  createdItems?: number;
  createdCategories?: number;
};

export default function MenuImport({ onImported }: { onImported: () => Promise<void> }) {
  const [csv, setCsv] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  async function loadPreview(text: string) {
    setPending(true);
    setError(null);
    setSaved(null);
    try {
      const result = await api<Preview>("/api/admin/menu/import", {
        method: "POST",
        body: JSON.stringify({ csv: text, commit: false }),
      });
      setPreview(result);
    } catch (cause) {
      setPreview(null);
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="import-menu" className="mt-7 scroll-mt-32 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Importer un fichier CSV</h2>
          <p className="mt-1 text-sm text-muted">
            Import classique (tableur uniquement, pas de PDF ou photo) : catégorie, nom, description, prix, allergènes. Les plats sont ajoutés,
            la carte actuelle n&apos;est pas remplacée. Les allergènes se séparent par des
            points-virgules (gluten;lait) ou par leur nom français.
          </p>
        </div>
        <a
          href="/api/admin/menu/import"
          download="modele-menu.csv"
          className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-brand-soft px-4 text-sm font-semibold text-brand"
        >
          Télécharger le modèle
        </a>
      </div>

      <label className="mt-4 flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-line/70 px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
        {fileName ? fileName : "Choisir un fichier CSV"}
        <input
          type="file"
          accept=".csv,text/csv,text/plain"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setFileName(file.name);
            const reader = new FileReader();
            reader.onload = () => {
              const text = typeof reader.result === "string" ? reader.result : "";
              setCsv(text);
              void loadPreview(text);
            };
            reader.readAsText(file);
          }}
        />
      </label>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand">{saved}</p>}

      {preview && preview.rows.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-muted">
            {preview.summary.ready} plat{preview.summary.ready > 1 ? "s" : ""} prêt
            {preview.summary.ready > 1 ? "s" : ""}
            {preview.summary.errors > 0
              ? ` · ${preview.summary.errors} ligne${preview.summary.errors > 1 ? "s" : ""} à corriger`
              : ""}
            {preview.summary.newCategories.length > 0
              ? ` · nouvelles catégories : ${preview.summary.newCategories.join(", ")}`
              : ""}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-2 py-2 font-semibold">Ligne</th>
                  <th className="px-2 py-2 font-semibold">Catégorie</th>
                  <th className="px-2 py-2 font-semibold">Plat</th>
                  <th className="px-2 py-2 font-semibold">Prix</th>
                  <th className="px-2 py-2 font-semibold">Allergènes</th>
                  <th className="px-2 py-2 font-semibold">Contrôle</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.line} className="border-t border-line/60 align-top">
                    <td className="px-2 py-2 text-muted">{row.line}</td>
                    <td className="px-2 py-2">
                      {row.category || "—"}
                      {row.categoryStatus === "new" && (
                        <span className="mt-1 block text-xs text-brand">nouvelle</span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      <span className="font-medium">{row.name || "—"}</span>
                      {row.description && <span className="mt-0.5 block text-muted">{row.description}</span>}
                    </td>
                    <td className="px-2 py-2">{row.price === null ? "—" : `${row.price.toFixed(2)} €`}</td>
                    <td className="px-2 py-2 text-muted">
                      {row.allergenLabels.length > 0 ? row.allergenLabels.join(", ") : "—"}
                    </td>
                    <td className="px-2 py-2">
                      {row.errors.length === 0 ? (
                        <span className="text-brand">Valide</span>
                      ) : (
                        <span className="text-red-700">{row.errors.join(" ")}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            disabled={!preview.ok || !csv || pending}
            onClick={() => {
              if (!csv) return;
              setPending(true);
              setError(null);
              void api<Preview>("/api/admin/menu/import", {
                method: "POST",
                body: JSON.stringify({ csv, commit: true }),
              })
                .then(async (result) => {
                  setPreview(null);
                  setCsv(null);
                  setFileName(null);
                  const categories =
                    result.createdCategories && result.createdCategories > 0
                      ? `, ${result.createdCategories} catégorie${result.createdCategories > 1 ? "s" : ""}`
                      : "";
                  setSaved(
                    `${result.createdItems ?? preview.summary.ready} plat${(result.createdItems ?? 0) > 1 ? "s" : ""} ajouté${(result.createdItems ?? 0) > 1 ? "s" : ""}${categories}.`,
                  );
                  await onImported();
                })
                .catch((cause: Error) => setError(cause.message))
                .finally(() => setPending(false));
            }}
            className="card-float-sm mt-4 min-h-12 rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong disabled:opacity-50"
          >
            {pending ? "Vérification…" : "Enregistrer l'import"}
          </button>
        </div>
      )}
    </section>
  );
}
