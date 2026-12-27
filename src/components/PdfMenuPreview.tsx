"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";

/** Rendu local de l'original : aucune donnée envoyée, aucun contenu PDF exécuté. */
const desktopQuery = "(min-width: 1024px)";
function subscribeToDesktopChange(callback: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export default function PdfMenuPreview({ file }: { file: File }) {
  const desktop = useSyncExternalStore(subscribeToDesktopChange, () => window.matchMedia(desktopQuery).matches, () => false);
  const [opened, setOpened] = useState(false);
  return (
    <>
      {!desktop && <button type="button" className="mt-3 min-h-11 w-full rounded-full border border-line bg-surface px-4 text-sm font-semibold text-foreground" aria-expanded={opened} onClick={() => setOpened((value) => !value)}>{opened ? "Masquer l’aperçu" : "Afficher l’aperçu du PDF"}</button>}
      {(desktop || opened) && <PdfCanvas file={file} />}
    </>
  );
}

function PdfCanvas({ file }: { file: File }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [renderedPage, setRenderedPage] = useState(0);
  const [failed, setFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let loading: PDFDocumentLoadingTask | null = null;
    async function load() {
      try {
        // Chargement uniquement après import d'un PDF, jamais sur le site vitrine.
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const data = await file.arrayBuffer();
        if (cancelled) return;
        loading = pdfjs.getDocument({ data, isEvalSupported: false, useWasm: false, maxImageSize: 15_000_000 });
        const document = await loading.promise;
        if (!cancelled) setPdf(document);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }
    void load();
    return () => { cancelled = true; if (loading) void loading.destroy().catch(() => undefined); };
  }, [file]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let task: RenderTask | null = null;
    async function render() {
      try {
        const source = await pdf!.getPage(page);
        if (cancelled) return;
        const base = source.getViewport({ scale: 1 });
        if (!Number.isFinite(base.width) || !Number.isFinite(base.height) || base.width <= 0 || base.height <= 0) throw new Error("Page invalide");
        const viewport = source.getViewport({ scale: Math.min(780 / base.width, 1100 / base.height) });
        // Un canvas distinct par rendu : la navigation ne provoque pas de conflit.
        const temporary = document.createElement("canvas");
        temporary.width = Math.max(1, Math.ceil(viewport.width));
        temporary.height = Math.max(1, Math.ceil(viewport.height));
        task = source.render({ canvas: temporary, viewport });
        await task.promise;
        const target = canvasRef.current;
        if (!cancelled && target) {
          target.width = temporary.width;
          target.height = temporary.height;
          target.getContext("2d")?.drawImage(temporary, 0, 0);
          setRenderedPage(page);
        }
      } catch { if (!cancelled) setFailed(true); }
    }
    void render();
    return () => { cancelled = true; task?.cancel(); };
  }, [pdf, page]);

  return (
    <div className="my-4">
      <div className="flex min-h-44 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface p-2" aria-busy={!failed && renderedPage !== page}>
        {failed && <p className="p-3 text-center text-sm text-muted" role="status">Aperçu indisponible sur ce navigateur. Ouvrez le fichier original pour le relire.</p>}
        {!failed && renderedPage !== page && <p className="p-3 text-center text-sm text-muted" role="status">Chargement de l’aperçu…</p>}
        <canvas aria-label={`Aperçu de la page ${page} du PDF original`} ref={canvasRef} className={`max-h-[28rem] max-w-full object-contain ${failed || renderedPage !== page ? "hidden" : "block"}`} />
      </div>
      {!failed && pdf && pdf.numPages > 1 && <div className="mt-2 flex items-center justify-between gap-2 text-sm text-muted">
        <button type="button" className="min-h-11 rounded-xl border border-line px-3 font-semibold disabled:opacity-40" disabled={page === 1} aria-label="Page précédente" onClick={() => setPage((value) => value - 1)}>‹</button>
        <span>Page {page} / {pdf.numPages}</span>
        <button type="button" className="min-h-11 rounded-xl border border-line px-3 font-semibold disabled:opacity-40" disabled={page === pdf.numPages} aria-label="Page suivante" onClick={() => setPage((value) => value + 1)}>›</button>
      </div>}
    </div>
  );
}
