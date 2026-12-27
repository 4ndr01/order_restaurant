"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PdfMenuPreview from "@/components/PdfMenuPreview";
import AllergenPicker from "@/components/AllergenPicker";
import { allergenLabels } from "@/lib/allergens";
import { api } from "@/lib/client";
import {
  MENU_AI_MAX_FILE_BYTES, MENU_AI_MAX_ITEMS, MENU_AI_MAX_PAGES, canCommitMenuAi, reviewedMenuCsv, toMenuAiDraft,
  type ExtractedMenuItem, type MenuAiDraftItem,
} from "@/lib/menu-ai-draft";

export type AiImportAvailability = { allowed: boolean; reason?: string };
type CsvPreview = { ok: boolean; summary: { ready: number; errors: number }; createdItems?: number };
const field = "mt-1 block min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand";
const primary = "motion-control inline-flex min-h-12 items-center justify-center rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "motion-control inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50";

export default function AiMenuImport({ availability, onImported }: { availability: AiImportAvailability; onImported: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [original, setOriginal] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [draft, setDraft] = useState<MenuAiDraftItem[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<number, string[]>>({});
  const [validatedCsv, setValidatedCsv] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<"extract" | "validate" | "save" | null>(null);
  const lock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  function reset() {
    if (busy !== null) return;
    if (draft.length && !window.confirm("Abandonner ce brouillon ? Aucun plat ne sera ajouté.")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setOriginal(null); setFile(null); setConsent(false); setDraft([]);
    setPageCount(0); setExpandedId(null); invalidate(); setSuccess(null);
  }

  function selectFile(next: File | null) {
    if (!next) return;
    if (draft.length && !window.confirm("Choisir un nouveau fichier remplacera le brouillon actuel. Continuer ?")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    // Le type du blob de prévisualisation est limité aux formats autorisés.
    // Les octets sont toujours vérifiés à nouveau sur le serveur avant analyse.
    const previewType = /\.pdf$/i.test(next.name) || next.type === "application/pdf" ? "application/pdf"
      : /\.png$/i.test(next.name) || next.type === "image/png" ? "image/png"
      : /\.webp$/i.test(next.name) || next.type === "image/webp" ? "image/webp" : "image/jpeg";
    objectUrl.current = URL.createObjectURL(new Blob([next], { type: previewType }));
    setOriginal(objectUrl.current);
    setFile(next);
    setDraft([]);
    setPageCount(0);
    setExpandedId(null);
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
    const id = Math.max(0, ...draft.map((item) => item.id)) + 1;
    setExpandedId(id);
    setDraft((current) => [...current, {
      id,
      category: "", name: "", price: "", description: "", allergenEvidence: "", note: "",
      included: true, allergens: [],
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
      setExpandedId(null);
      setPageCount(Number(payload.pageCount) || 0);
    } catch (cause) { setError((cause as Error).message); }
    finally { lock.current = false; setBusy(null); }
  }

  async function validate() {
    if (lock.current) return;
    const ready = reviewedMenuCsv(draft);
    setErrors(ready.errors); setConfirmed(false); setValidatedCsv(null); setError(null);
    if (ready.fatal || Object.keys(ready.errors).length) {
      setError(ready.fatal ?? "Vérifiez les lignes à corriger avant de continuer.");
      setExpandedId(ready.selected.find((item) => ready.errors[item.id]?.length)?.id ?? null);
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
    if (!validatedCsv || !canCommitMenuAi(ready, validatedCsv, confirmed) || lock.current) return;
    setBusy("save"); lock.current = true; setError(null); setSuccess(null);
    try {
      const result = await api<CsvPreview>("/api/admin/menu/import", { method: "POST", body: JSON.stringify({ csv: validatedCsv, commit: true }) });
      setDraft([]); setValidatedCsv(null); setConfirmed(false); setFile(null); setConsent(false); setPageCount(0); setExpandedId(null);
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

  const review = useMemo(() => reviewedMenuCsv(draft), [draft]);
  const selectedCount = review.selected.length;
  const needsReview = review.selected.filter((item) => review.errors[item.id]?.length).length;
  const readyCount = review.fatal ? 0 : selectedCount - needsReview;
  const stage = validatedCsv ? 3 : draft.length > 0 ? 2 : 1;
  const isPdf = file?.type === "application/pdf" || Boolean(file?.name.match(/\.pdf$/i));

  return (
    <section id="import-ia" className="mt-7 scroll-mt-32 rounded-[1.75rem] border border-line bg-surface p-4 sm:p-6 lg:p-7" aria-labelledby="ai-import-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-brand">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-4"><path d="M12 2c1.4 6 3.9 8.6 10 10-6.1 1.4-8.6 4-10 10C10.6 16 8.1 13.4 2 12 8.1 10.6 10.6 8 12 2Z" /></svg>
            Import par intelligence artificielle <span className="text-muted">· Mistral OCR</span>
          </div>
          <h2 id="ai-import-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Importer votre carte</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">Une photo ou un PDF devient un brouillon modifiable. Mistral extrait les plats et les prix ; vous vérifiez et validez avant publication.</p>
        </div>
        {file && <button type="button" className={secondary} disabled={busy !== null} onClick={reset}>Annuler l’import</button>}
      </div>
      {!availability.allowed ? (
        <div className="mt-5 rounded-2xl border border-line bg-background p-4">
          <p className="font-semibold">Import IA (photo ou PDF) indisponible pour le moment</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{availability.reason ?? "L’import IA n’est pas disponible pour ce compte."}</p>
          <p className="mt-3 text-sm text-muted">Vous pouvez toujours <a href="#import-menu" className="font-semibold text-brand underline underline-offset-2">importer un CSV classique</a>.</p>
        </div>
      ) : (
        <>
          <ol aria-label="Étapes de l’import de carte" className="mt-6 grid gap-2 border-b border-line pb-5 sm:grid-cols-3">
            {["Déposer le menu", "Vérifier le brouillon", "Confirmer l’import"].map((label, index) => {
              const step = index + 1;
              return <li key={label} aria-current={stage === step ? "step" : undefined} className={`flex min-w-0 items-center gap-2 text-sm ${stage >= step ? "font-semibold text-foreground" : "text-muted"}`}>
                <span key={stage === step ? "current" : stage > step ? "done" : "pending"} className={`${stage >= step ? "motion-feedback" : ""} flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${stage === step ? "border-foreground bg-foreground text-white" : stage > step ? "border-brand-soft bg-brand-soft text-brand" : "border-line bg-surface text-muted"}`}>{stage > step ? <span aria-label="Terminé">✓</span> : step}</span>
                {label}
              </li>;
            })}
          </ol>

          {stage === 1 && (
            <fieldset disabled={busy !== null} className="mt-5 space-y-4">
              <label className="motion-control block cursor-pointer rounded-2xl border border-dashed border-line bg-background p-6 text-center hover:border-brand focus-within:outline focus-within:outline-2 focus-within:outline-brand sm:p-8">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-3 size-8 text-brand"><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" /></svg>
                <span className="block font-semibold text-foreground break-words">{file?.name ?? "Choisir une photo ou un PDF"}</span>
                <span className="mt-1 block text-sm text-muted">JPG, PNG, WebP ou PDF · {MENU_AI_MAX_PAGES} pages maximum · 8 Mo</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf" className="sr-only" onChange={(event) => { selectFile(event.target.files?.[0] ?? null); event.target.value = ""; }} />
              </label>
              <label className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm leading-relaxed text-muted">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" />
                <span>J’autorise l’envoi de ce fichier de carte à Mistral AI pour l’analyse. Il ne contient pas de données de clients, de pièces d’identité ni de documents confidentiels.</span>
              </label>
              <button type="button" className={`${primary} w-full sm:w-auto`} disabled={!file || file.size > MENU_AI_MAX_FILE_BYTES || !consent || busy !== null} onClick={() => void analyze()}>{busy === "extract" ? "Analyse en cours…" : "Analyser ma carte"}</button>
              {busy === "extract" && <p role="status" className="flex items-center gap-2 text-sm text-muted"><span aria-hidden="true" className="motion-busy size-2 shrink-0 rounded-full bg-brand" />Mistral analyse le document. Cela peut prendre quelques secondes.</p>}
            </fieldset>
          )}

          {stage === 2 && (
            <div className="mt-6 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)]">
              <aside className="min-w-0 self-start rounded-2xl border border-line bg-background p-4 lg:sticky lg:top-24">
                <h3 className="font-semibold">Document original</h3>
                <p className="mt-1 break-words text-xs text-muted">{file?.name} · {pageCount} page(s)</p>
                {original && (
                  <>
                    {isPdf && file ? (
                      <PdfMenuPreview file={file} />
                    ) : (
                      // URL blob locale du fichier contrôlé par le serveur : pas d’upload supplémentaire.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={original} alt="Photo du menu original" className="my-4 hidden max-h-[28rem] w-full rounded-xl border border-line bg-surface object-contain lg:block" />
                    )}
                    <a className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-line bg-surface px-4 text-sm font-semibold text-foreground hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand" href={original} target="_blank" rel="noopener noreferrer">Ouvrir le fichier original</a>
                  </>
                )}
                <p className="mt-3 text-xs leading-relaxed text-muted">Le fichier original n’est pas enregistré dans votre carte. Comparez les plats et prix à l’original.</p>
              </aside>

              <div className="motion-enter min-w-0 rounded-2xl border border-line p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight">Vérifiez votre brouillon</h3>
                    <p className="mt-1 text-sm text-muted" aria-live="polite">{draft.length} plat(s) détecté(s) · {selectedCount} à importer</p>
                  </div>
                  <button type="button" className={secondary} disabled={busy !== null || draft.length >= MENU_AI_MAX_ITEMS} onClick={addMissingItem}>+ Ajouter un plat</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold" aria-live="polite">
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-brand">{readyCount} sans erreur de saisie</span>
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-accent-strong">{needsReview} à corriger</span>
                  {draft.length !== selectedCount && <span className="rounded-full bg-background px-3 py-1 text-muted">{draft.length - selectedCount} exclu(s)</span>}
                </div>
                <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm leading-relaxed text-accent-strong">L’IA peut se tromper ou manquer un plat. Renseignez les allergènes de chaque plat à partir de sa recette, puis confirmez une seule fois à la fin. Aucun allergène n’est déduit automatiquement.</p>
                <fieldset disabled={busy !== null} className="mt-4 divide-y divide-line border-y border-line">
                  {draft.map((item, index) => {
                    const expanded = item.included && expandedId === item.id;
                    const invalid = item.included && Boolean(review.errors[item.id]?.length);
                    const newCategory = index === 0 || draft[index - 1].category !== item.category;
                    return (
                      <article key={item.id} className={`min-w-0 py-3 ${item.included ? "" : "opacity-65"}`}>
                        {newCategory && <p className="mb-1.5 break-words text-xs font-medium text-muted">{item.category || "Catégorie à renseigner"}</p>}
                        <div className="flex min-w-0 items-center gap-2.5">
                          <label className="flex size-10 shrink-0 items-center justify-center">
                            <input type="checkbox" className="size-5 accent-brand" aria-label={`Inclure ${item.name || `le plat ${item.id}`}`} checked={item.included} onChange={(event) => update(item.id, { included: event.target.checked })} />
                          </label>
                          <button type="button" aria-expanded={expanded} aria-controls={expanded ? `ai-row-${item.id}` : undefined} aria-label={`Modifier ${item.name || `le plat ${item.id}`}`} onClick={() => { if (!item.included) update(item.id, { included: true }); setExpandedId(expanded ? null : item.id); }} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                            <span className="min-w-0 flex-1">
                              <span className="block break-words text-sm font-semibold">{item.name || "Nom à renseigner"}</span>
                              {item.description && <span className="mt-0.5 block truncate text-xs text-muted">{item.description}</span>}
                              {item.included && <span className="mt-1 block break-words text-xs text-muted">{item.allergens.length ? `Allergènes : ${allergenLabels(item.allergens).join(", ")}` : "Aucun allergène renseigné"}</span>}
                              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${!item.included ? "bg-background text-muted" : invalid ? "bg-accent-soft text-accent-strong" : "bg-brand-soft text-brand"}`}>{!item.included ? "Exclu" : invalid ? "À corriger" : "Saisie valide"}</span>
                            </span>
                            <span className="max-w-[35%] shrink-0 break-words text-right text-sm font-semibold">{item.price ? `${item.price} €` : "Prix manquant"}</span>
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={`size-4 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
                          </button>
                        </div>
                        {expanded && (
                          <div id={`ai-row-${item.id}`} className="motion-enter mt-3 grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-2 sm:p-4">
                            <label className="text-sm font-semibold">Catégorie<input className={field} maxLength={40} value={item.category} onChange={(event) => update(item.id, { category: event.target.value })} /></label>
                            <label className="text-sm font-semibold">Nom du plat<input className={field} maxLength={80} value={item.name} onChange={(event) => update(item.id, { name: event.target.value })} /></label>
                            <label className="text-sm font-semibold sm:col-span-2">Description<textarea className={field} rows={2} maxLength={200} value={item.description} onChange={(event) => update(item.id, { description: event.target.value })} /></label>
                            <label className="text-sm font-semibold">Prix en euros<input className={field} inputMode="decimal" placeholder="Ex. 12,50" value={item.price} onChange={(event) => update(item.id, { price: event.target.value })} /></label>
                            {item.note && <p className="self-end rounded-xl bg-accent-soft p-2 text-sm text-accent-strong">À vérifier : {item.note}</p>}
                            <div className="sm:col-span-2">
                              {item.allergenEvidence && <p className="mb-2 text-sm text-muted">Mention lue sur la carte (à contrôler) : {item.allergenEvidence}</p>}
                              <div className="rounded-xl border border-line bg-surface p-3"><AllergenPicker value={item.allergens} onChange={(allergens) => update(item.id, { allergens })} /></div>
                            </div>
                            {errors[item.id]?.length > 0 && <ul className="sm:col-span-2 text-sm text-red-700" role="alert">{errors[item.id].map((message) => <li key={message}>{message}</li>)}</ul>}
                            <button type="button" className={`${secondary} sm:col-span-2`} onClick={() => setExpandedId(null)}>Terminer la modification</button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </fieldset>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-xs text-xs leading-relaxed text-muted">Les anciens plats ne sont pas supprimés. Aucune modification avant votre confirmation finale.</p>
                  <button type="button" className={`${primary} w-full sm:w-auto`} disabled={busy !== null || selectedCount === 0} onClick={() => void validate()}>{busy === "validate" ? "Vérification…" : "Vérifier et continuer"}</button>
                </div>
              </div>
            </div>
          )}

          {stage === 3 && (
            <div className="motion-enter mx-auto mt-6 max-w-2xl rounded-2xl border border-line p-5 sm:p-7">
              <div className="motion-feedback flex size-10 items-center justify-center rounded-full bg-brand-soft font-bold text-brand" aria-hidden="true">✓</div>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{selectedCount} plat(s) prêt(s) à importer.</h3>
              <p className="mt-2 text-sm text-muted">Les plats sélectionnés seront ajoutés à votre carte existante. Les anciens plats sont conservés.</p>
              <ul className="mt-4 max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line">
                {review.selected.map((item) => <li key={item.id} className="flex justify-between gap-4 p-3 text-sm"><div className="min-w-0"><span className="break-words font-medium">{item.name}</span><p className="mt-1 break-words text-xs text-muted">{item.allergens.length ? `Allergènes : ${allergenLabels(item.allergens).join(", ")}` : "Aucun allergène renseigné"}</p></div><span className="shrink-0">{item.price} €</span></li>)}
              </ul>
              <label className="mt-4 flex items-start gap-3 rounded-xl bg-brand-soft p-4 text-sm leading-relaxed"><input type="checkbox" checked={confirmed} disabled={busy !== null} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" />J’ai relu tous les plats sélectionnés, leurs noms, prix et descriptions. J’ai vérifié les allergènes de chaque plat à partir de sa recette, y compris ceux sans allergène renseigné. Je confirme leur publication sur ma carte.</label>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" className={secondary} disabled={busy !== null} onClick={() => { setValidatedCsv(null); setConfirmed(false); }}>Revenir au brouillon</button>
                <button type="button" className={primary} disabled={!canCommitMenuAi(review, validatedCsv, confirmed) || busy !== null} onClick={() => void save()}>{busy === "save" ? "Enregistrement…" : `Importer ${selectedCount} plat(s)`}</button>
              </div>
            </div>
          )}
          {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          {success && <p className="motion-enter mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand" role="status">{success}</p>}
        </>
      )}
    </section>
  );
}
