"use client";

import Link from "next/link";
import { useCallback, useState, useSyncExternalStore } from "react";
import {
  EMPTY_ONBOARDING_JSON, ONBOARDING_STEPS, onboardingCompletion, onboardingStorageKey,
  readOnboardingProgress, toggleOnboardingStep, type OnboardingFacts, type OnboardingStep,
} from "@/lib/onboarding";

const PROGRESS_EVENT = "wgk-onboarding-progress";
const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-full bg-brand-soft px-4 py-2 text-sm font-semibold text-brand hover:bg-accent-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const confirmButton = "min-h-11 rounded-full border border-line px-4 py-2 text-sm font-semibold text-foreground hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

export default function RestaurantOnboarding({
  restaurantId, slug, firstTableId, facts, aiImportEnabled = false,
}: {
  restaurantId: string;
  slug: string;
  firstTableId: string | null;
  facts: OnboardingFacts;
  aiImportEnabled?: boolean;
}) {
  const key = onboardingStorageKey(restaurantId);
  const [fallback, setFallback] = useState(EMPTY_ONBOARDING_JSON);
  const [storageFailed, setStorageFailed] = useState(false);

  const subscribe = useCallback((listener: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(PROGRESS_EVENT, listener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PROGRESS_EVENT, listener);
    };
  }, [key]);
  const getSnapshot = useCallback(() => {
    if (storageFailed) return fallback;
    try { return window.localStorage.getItem(key) ?? EMPTY_ONBOARDING_JSON; }
    catch { return fallback; }
  }, [key, fallback, storageFailed]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_ONBOARDING_JSON);
  const progress = readOnboardingProgress(raw);
  const { completed, count, next } = onboardingCompletion(progress, facts);
  const base = `/r/${slug}/admin`;

  function toggle(step: OnboardingStep) {
    // Relire la dernière valeur : une autre fenêtre peut avoir avancé le guide.
    const current = readOnboardingProgress(getSnapshot());
    const nextRaw = JSON.stringify(toggleOnboardingStep(current, facts, step));
    setFallback(nextRaw);
    try {
      window.localStorage.setItem(key, nextRaw);
      setStorageFailed(false);
      window.dispatchEvent(new Event(PROGRESS_EVENT));
    } catch { setStorageFailed(true); }
  }

  const steps: { id: OnboardingStep; title: string; description: string; confirmLabel: string; blocked?: string; actions: React.ReactNode }[] = [
    {
      id: "menu", title: "Personnalisez votre carte",
      description: `Remplacez ou retirez les plats d’exemple, vérifiez les prix et les allergènes de vos recettes. ${aiImportEnabled ? "Importez votre photo ou PDF grâce à l’IA, ou utilisez votre CSV." : "Importez votre CSV si vous disposez déjà d’une carte numérique."}`,
      confirmLabel: "Ma carte a été vérifiée",
      blocked: facts.availableItems === 0 ? "Ajoutez au moins un plat disponible dans votre carte." : undefined,
      actions: <>{aiImportEnabled && <Link href={`${base}/menu#import-ia`} className={primary} prefetch={false}>Importer ma carte avec l’IA</Link>}<Link href={`${base}/menu`} className={aiImportEnabled ? secondary : primary} prefetch={false}>Modifier ma carte</Link><Link href={`${base}/menu#import-menu`} className={secondary} prefetch={false}>Importer un CSV</Link><Link href={`/r/${slug}/menu`} className={secondary} target="_blank" rel="noopener" prefetch={false}>Aperçu client</Link></>,
    },
    {
      id: "tables", title: "Préparez vos tables et QR codes",
      description: "Renommez les tables d’exemple, imprimez vos QR codes et scannez-les avec votre téléphone. Vérifiez le nom de la table et la carte affichée.",
      confirmLabel: "Mes QR codes ont été testés",
      blocked: facts.tableCount === 0 ? "Créez au moins une table pour générer un QR code." : undefined,
      actions: <><Link href={`${base}/tables`} className={primary} prefetch={false}>Gérer mes QR codes</Link>{firstTableId && <Link href={`/r/${slug}/table/${firstTableId}`} className={secondary} target="_blank" rel="noopener" prefetch={false}>Tester une table</Link>}</>,
    },
    {
      id: "payment", title: "Choisissez comment encaisser",
      description: facts.onlinePayment
        ? "Le paiement en ligne est activé : les commandes réglées sont encaissées sur votre compte Stripe. Vérifiez vos paramètres avant le service."
        : "Les commandes peuvent être envoyées en cuisine sans Stripe, avec règlement en salle. Si vous voulez encaisser en ligne, connectez votre compte Stripe.",
      confirmLabel: facts.onlinePayment ? "Je valide le paiement en ligne" : "Je commence avec le règlement en salle",
      actions: <Link href={`${base}/paiements`} className={facts.onlinePayment ? secondary : primary} prefetch={false}>Configurer les paiements</Link>,
    },
    {
      id: "service", title: "Préparez votre premier service",
      description: "Réglez vos horaires, ouvrez l’écran cuisine et activez le carillon. Si besoin, créez un code pour l’équipe. Vous pouvez essayer une commande sans paiement réel sur la démo avant de démarrer votre service.",
      confirmLabel: "Mon équipe est prête",
      actions: <><Link href={`${base}#service`} className={primary} prefetch={false}>Configurer le service</Link><Link href={`${base}/cuisine`} className={secondary} prefetch={false}>Ouvrir la cuisine</Link><Link href={`${base}#acces-equipe`} className={secondary} prefetch={false}>Accès équipe</Link><Link href="/demo" target="_blank" rel="noopener" className={secondary} prefetch={false}>Tester la démo</Link></>,
    },
  ];

  return (
    <>
      <section className="card-float mt-6 rounded-[2rem] bg-brand p-6 text-white sm:p-8" aria-labelledby="progress-title">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-white/80">Votre installation</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h2 id="progress-title" className="text-3xl font-extrabold tracking-tight" aria-live="polite">{count === 4 ? "Votre guide est terminé !" : `${count} étape${count !== 1 ? "s" : ""} sur ${ONBOARDING_STEPS.length}`}</h2>
          <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{Math.round(count / ONBOARDING_STEPS.length * 100)} %</span>
        </div>
        <div role="progressbar" aria-label="Étapes d’installation terminées" aria-valuemin={0} aria-valuemax={ONBOARDING_STEPS.length} aria-valuenow={count} className="mt-4 h-3 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${count / ONBOARDING_STEPS.length * 100}%` }} />
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/90">{next ? `Prochaine étape : ${steps.find((step) => step.id === next)?.title}.` : "Vous pouvez retrouver ce guide à tout moment. Il ne modifie pas l’ouverture de votre service."}</p>
        {next && <a href={`#etape-${next}`} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 text-sm font-bold text-brand hover:bg-accent-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{count === 0 ? "Commencer" : "Reprendre mon installation"}</a>}
      </section>

      <ol className="mt-6 grid gap-4">
        {steps.map((step, index) => {
          const done = completed[step.id];
          const current = next === step.id;
          return (
            <li key={step.id} id={`etape-${step.id}`} className={`card-float-sm scroll-mt-32 rounded-3xl bg-surface p-5 sm:p-6 ${current ? "border-2 border-brand" : "border border-line"}`}>
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full font-extrabold ${done || current ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}>{done ? "✓" : index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{step.title}</h2>
                    {done && <span className="motion-feedback rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">Vérifié</span>}
                    {current && <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent-strong">À faire ensuite</span>}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{step.description}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">{step.actions}</div>
              {step.blocked && <p className="mt-3 text-sm text-red-700" role="status">{step.blocked}</p>}
              <div className="mt-4 border-t border-line pt-4">
                <button type="button" className={confirmButton} disabled={Boolean(step.blocked)} onClick={() => toggle(step.id)} aria-pressed={done}>
                  {done ? "Rouvrir cette étape" : step.confirmLabel}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm leading-relaxed text-muted" role={storageFailed ? "status" : undefined}>{storageFailed ? "Le stockage du navigateur est indisponible : la progression n’est pas sauvegardée après avoir quitté cette page." : "La progression du guide est mémorisée dans ce navigateur pour votre restaurant. Les modifications de carte, de tables et de paiements sont enregistrées dans votre espace comme d’habitude."}</p>
      <Link href={base} className={`${primary} mt-6 w-full sm:w-auto`} prefetch={false}>{count === ONBOARDING_STEPS.length ? "Aller à mon tableau de bord" : "Continuer plus tard"}</Link>
    </>
  );
}
