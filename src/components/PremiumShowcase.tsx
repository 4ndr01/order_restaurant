import Link from "next/link";
import PreviewMotion from "@/components/PreviewMotion";
import { TRIAL_DAYS, primaryCta } from "@/components/MarketingChrome";

const METRICS = [
  { title: "Ventes hors pourboires", value: "3 420 €", trend: "+12 %" },
  { title: "Commandes", value: "120", trend: "+8 %" },
  { title: "Panier moyen", value: "28,50 €", trend: "+4 %" },
] as const;

/** Illustration du vrai écran Analyses. Valeurs entièrement fictives,
 * aucune donnée client chargée sur la vitrine. */
function AnalyticsPreview() {
  return (
    <PreviewMotion className="min-w-0" replay>
    <figure className="min-w-0 rounded-[2rem] border border-line bg-background p-3 sm:p-5">
      <div aria-hidden="true" className="motion-reveal rounded-[1.4rem] border border-line bg-surface p-3 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">WeGoodKim · Premium</p>
            <p className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">Analyse des ventes</p>
          </div>
          <div className="flex shrink-0 gap-1 rounded-full bg-background p-0.5 text-[10px] font-semibold sm:text-xs">
            {[7, 30, 90].map(days => <span key={days} className={`rounded-full px-2.5 py-1.5 ${days === 7 ? "bg-brand text-white" : "text-muted"}`}>{days} j</span>)}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {METRICS.map((metric, index) => (
            <div key={metric.title} className={`preview-metric motion-reveal min-w-0 rounded-2xl border border-line bg-background p-2.5 sm:p-3 ${index === 2 ? "col-span-2 sm:col-span-1" : ""}`}>
              <p className="text-[10px] leading-tight text-muted sm:text-xs">{metric.title}</p>
              <p className="mt-1 text-lg font-extrabold tracking-tight tabular-nums sm:text-xl">{metric.value}</p>
              <p className="mt-1 text-[10px] font-bold text-brand">{metric.trend} <span className="font-normal text-muted">vs avant</span></p>
            </div>
          ))}
        </div>
        <div className="motion-reveal mt-3 rounded-2xl border border-line p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold sm:text-sm">Ventes par jour</p>
            <span className="rounded-full bg-brand-soft px-2 py-1 text-[10px] font-semibold text-brand">Période précédente</span>
          </div>
          <svg aria-hidden="true" viewBox="0 0 360 128" preserveAspectRatio="none" className="mt-3 h-28 w-full sm:h-32">
            <defs><linearGradient id="premium-preview-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#32825c" stopOpacity=".23"/><stop offset="1" stopColor="#32825c" stopOpacity="0"/></linearGradient></defs>
            {[16, 48, 80, 112].map(y => <path key={y} d={`M0 ${y}H360`} stroke="currentColor" opacity=".1" />)}
            <path d="M0 92 L60 72 L120 86 L180 58 L240 66 L300 28 L360 16 L360 112 L0 112Z" fill="url(#premium-preview-fill)" />
            <path d="M0 102 L60 87 L120 96 L180 77 L240 78 L300 57 L360 38" fill="none" stroke="#85978a" strokeDasharray="4 5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <path d="M0 92 L60 72 L120 86 L180 58 L240 66 L300 28 L360 16" pathLength="1" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="premium-chart-line preview-chart-line text-brand" />
          </svg>
          <div className="mt-1 grid grid-cols-7 text-center text-[10px] text-muted">{["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(day => <span key={day}>{day}</span>)}</div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="motion-reveal min-w-0 rounded-2xl bg-brand-soft p-3">
            <p className="text-[10px] font-semibold text-muted">Article le plus vendu</p>
            <p className="mt-1 text-sm font-bold text-brand">Burrata crémeuse</p>
            <p className="text-xs text-muted">32 unités</p>
          </div>
          <div className="motion-reveal min-w-0 rounded-2xl bg-accent-soft p-3">
            <p className="text-[10px] font-semibold text-muted">Heure de pointe</p>
            <p className="mt-1 text-sm font-bold text-accent-strong">12 h – 13 h</p>
            <p className="text-xs text-muted">28 commandes</p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted">Aperçu de l’espace Analyses · données fictives</figcaption>
    </figure>
    </PreviewMotion>
  );
}

const BENEFITS = [
  ["Anticipez les heures de pointe", "Identifiez les créneaux les plus chargés pour mieux organiser votre service."],
  ["Repérez vos meilleures ventes", "Connaissez les plats les plus commandés pour ajuster votre carte et anticiper les stocks."],
  ["Comprenez vos performances", "Comparez vos ventes, votre panier moyen et vos pourboires sur 7, 30 ou 90 jours."],
];

export default function PremiumShowcase() {
  return (
    <section id="analyses-premium" aria-labelledby="analyses-premium-titre" className="scroll-mt-28 border-y border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-5 py-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-20">
        <div className="min-w-0">
          <p className="inline-flex rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-brand">Analyses Premium</p>
          <h2 id="analyses-premium-titre" className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Pilotez vos ventes, pas seulement vos commandes.</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">Comprenez ce qui se passe dans votre restaurant et prenez vos décisions à partir de vos propres données.</p>
          <ul className="mt-6 space-y-4">
            {BENEFITS.map(([title, copy]) => (
              <li key={title} className="motion-reveal flex items-start gap-3">
                <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">✓</span>
                <div><p className="font-semibold">{title}</p><p className="mt-0.5 text-sm leading-relaxed text-muted">{copy}</p></div>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/signup" className={`${primaryCta} inline-flex w-full sm:w-auto`}>Tester les analyses gratuitement</Link>
            <Link href="#tarif" className="rounded-full px-3 py-2 text-sm font-semibold text-brand hover:underline">Comparer les offres →</Link>
          </div>
          <p className="mt-3 text-sm text-muted">Inclus pendant les {TRIAL_DAYS} jours d’essai, sans carte bancaire.</p>
        </div>
        <AnalyticsPreview />
      </div>
    </section>
  );
}
