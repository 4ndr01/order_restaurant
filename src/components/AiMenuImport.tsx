"use client";

import { useEffect, useRef, useState } from "react";
import AllergenPicker from "@/components/AllergenPicker";
import { api } from "@/lib/client";
import {
  MENU_AI_MAX_FILE_BYTES, MENU_AI_MAX_ITEMS, MENU_AI_MAX_PAGES, reviewedMenuCsv, toMenuAiDraft,
  type ExtractedMenuItem, type MenuAiDraftItem,
} from "@/lib/menu-ai-draft";

export type AiImportAvailability = { allowed: boolean; reason?: string };
type CsvPreview = { ok: boolean; summary: { ready: number; errors: number }; createdItems?: number };
const field = "mt-1 block min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand";
const primary = "inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-full bg-brand-soft px-4 py-2 text-sm font-semibold text-brand hover:bg-accent-soft disabled:opacity-50";

export default function AiMenuImport({ availability, onImported }: { availability: AiImportAvailability; onImported: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [original, setOriginal] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [draft, setDraft] = useState<MenuAiDraftItem[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [errors, setErrors] = useState<Record<number, string[]>>({});
  const [validatedCsv, setValidatedCsv] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<"extract" | "validate" | "save" | null>(null);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  function selectFile(next: File | null) {
    if (!next) return;
    if (draft.length && !window.confirm("Choisir un nouveau fichier remplacera le brouillon actuel. Continuer ?")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(next);
    setOriginal(objectUrl.current);
    setFile(next);
    setDraft([]);
    setPageCount(0);
    setConsent(false);
    setErrors({});
    setValidatedCsv(null);
    setConfirmed(false);
    setError(next.size > MENU_AI_MAX_FILE_BYTES ? "Le fichier dépasse 8 Mo." : null);
    setSuccess(null);
  }

  function invalidate() { setErrors({}); setValidatedCsv(null); setConfirmed(false); setError(null); }
  function update(id: number, patch: Partial<MenuAiDraftItem>) {
    invalidate();
    setDraft((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  function addMissingItem() {
    if (draft.length >= MENU_AI_MAX_ITEMS) return;
    invalidate();
    setDraft((current) => [...current, {
      id: Math.max(0, ...current.map((item) => item.id)) + 1,
      category: "", name: "", price: "", description: "", allergenEvidence: "", note: "",
      included: true, allergens: [], allergensReviewed: false,
    }]);
  }

  async function analyze() {
    if (!file || file.size > MENU_AI_MAX_FILE_BYTES || !consent || lock.current || !availability.allowed) return;
    if (draft.length && !window.confirm("Une nouvelle analyse remplace le brouillon actuel. Continuer ?")) return;
    lock.current = true; setBusy("extract"); invalidate(); setSuccess(null);
    try {
      // Corps binaire direct, sans URL publique ni fichier permanent dans l'application.
      const response = await fetch("/api/admin/menu/import/ai", {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream", "X-Menu-Import-Consent": "yes" },
        body: file,
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "L'analyse a échoué.");
      const items = payload.items as ExtractedMenuItem[];
      if (!Array.isArray(items) || items.length === 0) throw new Error("Aucun plat détecté.");
      setDraft(toMenuAiDraft(items));
      setPageCount(Number(payload.pageCount) || 0);
    } catch (cause) { setError((cause as Error).message); }
    finally { lock.current = false; setBusy(null); }
  }

  async function validate() {
    if (lock.current) return;
    const ready = reviewedMenuCsv(draft);
    setErrors(ready.errors); setConfirmed(false); setValidatedCsv(null); setError(null);
    if (ready.fatal || Object.keys(ready.errors).length) {
      setError(ready.fatal ?? "Vérifiez les lignes à corriger, notamment les allergènes de chaque plat sélectionné.");
      return;
    }
    lock.current = true; setBusy("validate");
    try {
      // La prévisualisation serveur ne modifie aucune donnée.
      const preview = await api<CsvPreview>("/api/admin/menu/import", { method: "POST", body: JSON.stringify({ csv: ready.csv, commit: false }) });
      if (!preview.ok || preview.summary.ready !== ready.selected.length) throw new Error("Des lignes sont invalides. Vérifiez le brouillon.");
      setValidatedCsv(ready.csv);
    } catch (cause) { setError((cause as Error).message); }
    finally { lock.current = false; setBusy(null); }
  }

  async function save() {
    const ready = reviewedMenuCsv(draft);
    if (!validatedCsv || ready.csv !== validatedCsv || ready.fatal || Object.keys(ready.errors).length || !confirmed || lock.current) return;
    setBusy("save"); lock.current = true; setError(null); setSuccess(null);
    try {
      const result = await api<CsvPreview>("/api/admin/menu/import", { method: "POST", body: JSON.stringify({ csv: validatedCsv, commit: true }) });
      setDraft([]); setValidatedCsv(null); setConfirmed(false); setFile(null); setConsent(false); setPageCount(0);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null; setOriginal(null);
      setSuccess(`${result.createdItems ?? ready.selected.length} plat(s) ajouté(s) à votre carte.`);
      // Si le rafraîchissement échoue, l'import est néanmoins déjà enregistré.
      await onImported().catch(() => setError("Les plats ont été enregistrés. Rechargez la page pour actualiser la carte."));
    } catch (cause) {
      setValidatedCsv(null); setConfirmed(false);
      setError(`${(cause as Error).message} Vérifiez votre carte avant de réessayer pour éviter les doublons.`);
    } finally { lock.current = false; setBusy(null); }
  }

  const selectedCount = draft.filter((item) => item.included).length;
  return (
    <section id="import-ia" className="card-float mt-8 scroll-mt-32 rounded-3xl border-2 border-brand/30 bg-surface p-5 sm:p-6" aria-labelledby="ai-import-title">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-accent-strong">Nouveau · IA</span>
        <span className="text-xs font-semibold text-muted">Mistral OCR</span>
      </div>
      <h2 id="ai-import-title" className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">Photographiez votre carte, gagnez du temps</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">Une photo ou un PDF devient un brouillon modifiable. Vérifiez les plats, les catégories et les prix, puis renseignez les allergènes à partir de vos recettes. Rien n’est ajouté sans votre confirmation.</p>
      {!availability.allowed ? <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm text-accent-strong">{availability.reason ?? "L'import IA n'est pas disponible pour ce compte."}</p> : (
        <>
          <fieldset disabled={busy !== null} className="mt-5 space-y-3">
            <label className="block rounded-2xl border-2 border-dashed border-line bg-background p-4 text-center text-sm font-semibold text-brand hover:bg-brand-soft">
              <span className="block">{file?.name ?? "Choisir une photo ou un PDF"}</span>
              <span className="mt-1 block text-xs font-normal text-muted">JPG, PNG, WebP ou PDF · {MENU_AI_MAX_PAGES} pages maximum · 8 Mo</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" className="sr-only" onChange={(event) => { selectFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
            </label>
            {original && <a className="inline-flex min-h-10 items-center text-sm font-semibold text-brand underline underline-offset-2" href={original} target="_blank" rel="noopener noreferrer">Ouvrir le fichier original</a>}
            <label className="flex items-start gap-2 text-sm leading-relaxed text-muted">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" />
              <span>J’autorise l’envoi de ce fichier de carte à Mistral AI pour l’analyse. Il ne contient pas de données de clients, de pièces d’identité ni de documents confidentiels.</span>
            </label>
            <button type="button" className={primary} disabled={!file || file.size > MENU_AI_MAX_FILE_BYTES || !consent || busy !== null} onClick={() => void analyze()}>{busy === "extract" ? "Analyse en cours…" : "Analyser ma carte"}</button>
          </fieldset>
          {draft.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="text-lg font-extrabold">Vérifiez votre brouillon</h3>
              <p className="mt-1 text-sm text-muted" aria-live="polite">{draft.length} plat(s) détecté(s) sur {pageCount} page(s) · {selectedCount} à importer. Les plats d’exemple ou les anciens plats ne seront pas supprimés.</p>
              <p className="mt-2 rounded-xl bg-accent-soft p-3 text-sm leading-relaxed text-accent-strong">L’IA peut se tromper ou manquer un plat. Un prix manquant doit être renseigné, et une absence de mention d’allergènes ne signifie pas qu’un plat n’en contient pas.</p>
              <fieldset disabled={busy !== null} className="mt-4 space-y-3">
                {draft.map((item) => (
                  <article key={item.id} className={`rounded-2xl border border-line bg-background p-4 ${item.included ? "" : "opacity-65"}`}>
                    <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-5 shrink-0 accent-brand" checked={item.included} onChange={(event) => update(item.id, { included: event.target.checked })} />Inclure {item.name || `le plat ${item.id}`}</label>
                    {item.included && (
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        <label className="text-sm font-semibold">Catégorie<input className={field} maxLength={40} value={item.category} onChange={(event) => update(item.id, { category: event.target.value })} /></label>
                        <label className="text-sm font-semibold">Nom du plat<input className={field} maxLength={80} value={item.name} onChange={(event) => update(item.id, { name: event.target.value, allergensReviewed: false })} /></label>
                        <label className="text-sm font-semibold sm:col-span-2">Description<textarea className={field} rows={2} maxLength={200} value={item.description} onChange={(event) => update(item.id, { description: event.target.value, allergensReviewed: false })} /></label>
                        <label className="text-sm font-semibold">Prix en euros<input className={field} inputMode="decimal" placeholder="Ex. 12,50" value={item.price} onChange={(event) => update(item.id, { price: event.target.value })} /></label>
                        {item.note && <p className="self-end rounded-xl bg-accent-soft p-2 text-sm text-accent-strong">À vérifier : {item.note}</p>}
                        <div className="sm:col-span-2">
                          {item.allergenEvidence && <p className="mb-2 text-sm text-muted">Mention lue sur la carte (à contrôler) : {item.allergenEvidence}</p>}
                          <details className="rounded-xl bg-surface p-3">
                            <summary className="cursor-pointer text-sm font-bold text-brand">{item.allergensReviewed ? "Allergènes vérifiés" : "Allergènes à vérifier"} ({item.allergens.length} sélectionné(s))</summary>
                            <div className="mt-3"><AllergenPicker value={item.allergens} onChange={(allergens) => update(item.id, { allergens, allergensReviewed: false })} /></div>
                          </details>
                          <label className="mt-3 flex items-start gap-2 text-sm text-muted"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand" checked={item.allergensReviewed} onChange={(event) => update(item.id, { allergensReviewed: event.target.checked })} />J’ai vérifié les allergènes de ce plat à partir de sa recette, y compris si aucun n’est présent.</label>
                        </div>
                        {errors[item.id]?.length > 0 && <ul className="sm:col-span-2 text-sm text-red-700" role="alert">{errors[item.id].map((message) => <li key={message}>{message}</li>)}</ul>}
                      </div>
                    )}
                  </article>
                ))}
                <button type="button" className={secondary} disabled={draft.length >= MENU_AI_MAX_ITEMS} onClick={addMissingItem}>Ajouter un plat manquant</button>
              </fieldset>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className={primary} disabled={busy !== null || selectedCount === 0} onClick={() => void validate()}>{busy === "validate" ? "Vérification…" : "Vérifier le brouillon"}</button>
              </div>
              {validatedCsv && (
                <div className="mt-4 rounded-2xl border border-brand/30 bg-brand-soft p-4">
                  <p className="text-sm font-bold text-brand">{selectedCount} plat(s) prêt(s) à importer.</p>
                  <label className="mt-3 flex items-start gap-2 text-sm leading-relaxed"><input type="checkbox" checked={confirmed} disabled={busy !== null} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" />J’ai relu le document et vérifié les noms, prix, descriptions et allergènes. Je confirme l’ajout des plats sélectionnés : ils seront visibles sur la carte.</label>
                  <button type="button" className={`${primary} mt-3`} disabled={!confirmed || busy !== null} onClick={() => void save()}>{busy === "save" ? "Enregistrement…" : `Importer ${selectedCount} plat(s)`}</button>
                </div>
              )}
            </div>
          )}
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          {success && <p className="mt-4 rounded-xl bg-brand-soft p-3 text-sm font-semibold text-brand" role="status">{success}</p>}
        </>
      )}
    </section>
  );
}
