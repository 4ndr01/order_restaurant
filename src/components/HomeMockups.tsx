import { formatPrice } from "@/lib/format";
import PreviewMotion from "@/components/PreviewMotion";

/**
 * Illustrations de la page d'accueil, dessinées en HTML plutôt qu'en images :
 * nettes à toutes les tailles, et fidèles aux vrais écrans (menu client,
 * choix des options, écran cuisine, ticket). Purement décoratives pour les
 * lecteurs d'écran, le texte de la page décrit déjà le service.
 */

const DISHES = [
  { emoji: "🥗", tint: "bg-[#e8eddc]", name: "Burrata crémeuse", note: "Tomates anciennes, basilic", price: 9.5, tapped: false },
  { emoji: "🥩", tint: "bg-[#f3e3cf]", name: "Entrecôte grillée", note: "Frites maison, beurre d'herbes", price: 22, tapped: true },
] as const;

function ChoiceFace({ label, extra, active, multiple }: {
  label: string;
  extra?: number;
  active: boolean;
  multiple: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px] font-medium ${
        active ? "bg-brand text-white" : "bg-brand-soft text-foreground"
      }`}
    >
      <span className="flex items-center gap-1.5">
        <span
          className={`flex h-3 w-3 items-center justify-center border text-[7px] ${
            multiple ? "rounded-[3px]" : "rounded-full"
          } ${active ? "border-white bg-white text-brand" : "border-brand/40"}`}
        >
          {active ? "✓" : ""}
        </span>
        {label}
      </span>
      {extra ? <span className={active ? "text-white" : "text-muted"}>+ {formatPrice(extra)}</span> : null}
    </div>
  );
}

// Classes écrites en entier pour que Tailwind les trouve dans le code.
const PICK_ANIMATION = {
  first: "motion-loop animate-mock-pick-1",
  second: "motion-loop animate-mock-pick-2",
} as const;

/**
 * Un choix de la fenêtre des options. Avec `pick`, la version cochée se pose
 * par-dessus et apparaît à son moment de la boucle ; sans animation, elle
 * reste visible (état final).
 */
function Choice({ label, extra, pick, multiple = false }: {
  label: string;
  extra?: number;
  pick?: keyof typeof PICK_ANIMATION;
  multiple?: boolean;
}) {
  const face = <ChoiceFace label={label} extra={extra} active={false} multiple={multiple} />;
  if (!pick) return face;
  return (
    <div className="relative">
      {face}
      <div className={`absolute inset-0 ${PICK_ANIMATION[pick]}`}>
        <ChoiceFace label={label} extra={extra} active multiple={multiple} />
      </div>
    </div>
  );
}

/**
 * Téléphone du client : la carte, puis la fenêtre des options qui s'ouvre,
 * la cuisson et la sauce qui se cochent, et le prix qui passe de 22 à 24 €
 * (boucle de 9 s, voir les animations « mock-* » de globals.css).
 */
export function PhoneMockup() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-[17.5rem] select-none">
      <div className="rounded-[2.6rem] bg-foreground p-2.5 shadow-[0_30px_60px_-20px_rgba(27,42,33,0.45)]">
        <div className="relative h-[33rem] overflow-hidden rounded-[2.1rem] bg-background">
          <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-foreground" />

          <div className="px-4 pt-10">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-brand">
              Commande en ligne
            </p>
            <div className="mt-0.5 flex items-center justify-between">
              <p className="text-lg font-extrabold tracking-tight">Le Bistrot</p>
              <span className="rounded-full bg-brand px-2.5 py-1 text-[10px] font-semibold text-white">
                Table 4
              </span>
            </div>
            <div className="mt-3 flex gap-1.5">
              {["Entrées", "Plats", "Desserts"].map((label, index) => (
                <span
                  key={label}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                    index === 1 ? "bg-brand-soft text-brand" : "bg-surface text-foreground/70"
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
            <ul className="mt-3 space-y-2">
              {DISHES.map((dish) => (
                <li key={dish.name} className="flex gap-2.5 rounded-2xl bg-surface p-2.5 shadow-sm">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${dish.tint}`}>
                    {dish.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold leading-tight">{dish.name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-muted">{dish.note}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                        {formatPrice(dish.price)}
                      </span>
                      <span
                        className={`rounded-full bg-brand px-2.5 py-1 text-[9px] font-semibold text-white ${
                          dish.tapped ? "motion-loop animate-mock-tap" : ""
                        }`}
                      >
                        Ajouter
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Fenêtre des options, ouverte sur l'entrecôte. */}
          <div className="motion-loop absolute inset-0 animate-mock-dim bg-black/30" />
          <div className="motion-loop absolute inset-x-0 bottom-0 animate-mock-sheet rounded-t-[1.6rem] bg-surface px-4 pb-4 pt-4">
            <p className="text-[13px] font-extrabold tracking-tight">Entrecôte grillée</p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-[11px] font-bold">Cuisson</p>
              <p className="text-[9px] font-semibold text-muted">Obligatoire</p>
            </div>
            <div className="mt-1.5 space-y-1">
              <Choice label="Saignante" pick="first" />
              <Choice label="À point" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <p className="text-[11px] font-bold">Suppléments</p>
              <p className="text-[9px] font-semibold text-muted">Plusieurs choix</p>
            </div>
            <div className="mt-1.5 space-y-1">
              <Choice label="Sauce au poivre" extra={2} pick="second" multiple />
              <Choice label="Frites en plus" extra={3} multiple />
            </div>
            <div className="mt-3 grid rounded-full bg-brand py-2.5 text-center text-[12px] font-semibold text-white">
              <span className="motion-loop animate-mock-unpick-2 opacity-0 [grid-area:1/1]">
                Ajouter · {formatPrice(22)}
              </span>
              <span className="motion-loop animate-mock-pick-2 [grid-area:1/1]">
                Ajouter · {formatPrice(24)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Posée sur le bord du téléphone, sans couvrir son contenu. */}
      <div className="absolute right-[calc(100%-1.25rem)] top-40 hidden w-max rotate-[-4deg] rounded-2xl bg-surface px-3 py-2 shadow-lg sm:block">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent-strong">
          Sans application
        </p>
        <p className="text-xs font-semibold">Un scan, et la carte s&apos;ouvre</p>
      </div>
    </div>
  );
}

/** Écran cuisine et ticket imprimé, côte à côte. */
export function KitchenMockup() {
  return (
    <PreviewMotion className="min-w-0">
    <div
      aria-hidden="true"
      className="motion-reveal mx-auto flex w-full max-w-xl select-none flex-col items-center gap-6 sm:flex-row sm:items-end sm:gap-0"
    >
      <div className="preview-kitchen-card card-float w-full max-w-sm rounded-3xl bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold tracking-tight">Table 4 · n° 012</p>
            <p className="text-sm text-muted">20:14 · il y a 1 min</p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">Reçue</span>
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex justify-between gap-4">
            <span>
              <span className="font-semibold text-brand">2×</span> Entrecôte grillée
              <span className="block text-[13px] font-semibold text-amber-800">Saignante, Sauce au poivre</span>
            </span>
            <span className="text-muted">{formatPrice(48)}</span>
          </li>
          <li className="flex justify-between gap-4">
            <span>
              <span className="font-semibold text-brand">1×</span> Burrata crémeuse
            </span>
            <span className="text-muted">{formatPrice(9.5)}</span>
          </li>
        </ul>
        <p className="mt-3 rounded-xl bg-brand-soft px-3 py-2 text-sm">« Sans oignons, svp »</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-bold">
            {formatPrice(57.5)}
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Payée</span>
          </span>
          <span className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
            Démarrer la préparation
          </span>
        </div>
      </div>

      {/* Ticket 80 mm, tel qu'il sort de l'imprimante. */}
      <div className="preview-kitchen-ticket relative z-10 w-40 shrink-0 rotate-[5deg] bg-white px-3 pb-4 pt-3 font-sans text-black shadow-xl sm:-mb-8 sm:ml-3">
        <p className="text-base font-extrabold leading-none">Table 4</p>
        <p className="text-[10px]">N° 012 · 20:14</p>
        <div className="my-1.5 border-t border-dashed border-black" />
        <p className="text-[11px] font-bold">2 × Entrecôte grillée</p>
        <p className="pl-2 text-[10px] font-semibold">· Saignante</p>
        <p className="pl-2 text-[10px] font-semibold">+ Sauce au poivre</p>
        <p className="mt-0.5 text-[11px] font-bold">1 × Burrata crémeuse</p>
        <div className="my-1.5 border-t border-dashed border-black" />
        <p className="text-[10px] font-extrabold">PAYÉ EN LIGNE · {formatPrice(57.5)}</p>
      </div>
    </div>
    </PreviewMotion>
  );
}

/** Démonstration décorative sur données fictives, sans aucun envoi réel. */
export function ProductOverviewMockup() {
  const stats = [
    { label: "Commandes", value: "8" },
    { label: "En préparation", value: "3" },
    { label: "Encaissé", value: "184,50 €" },
  ];
  return (
    <PreviewMotion className="min-w-0" replay>
    <div aria-hidden="true" className="grid min-w-0 items-center gap-3 select-none sm:grid-cols-[minmax(0,1fr)_minmax(0,0.62fr)]">
      <div className="motion-enter min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center gap-2 border-b border-line px-3 py-3 text-xs text-muted">
          <span className="flex gap-1"><span className="size-1.5 rounded-full bg-line" /><span className="size-1.5 rounded-full bg-line" /><span className="size-1.5 rounded-full bg-line" /></span>
          <span className="truncate">We Good Kim · Espace restaurant</span>
        </div>
        <div className="p-3.5 sm:p-4">
          <p className="text-lg font-semibold">Aujourd’hui</p>
          <p className="text-xs text-muted">Le Bistrot des Tilleuls</p>
          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {stats.map((stat, index) => (
              <div key={stat.label} className={`min-w-0 rounded-xl p-2.5 ${index === 2 ? "bg-brand-soft text-brand" : "bg-background"}`}>
                <p className="text-[10px] leading-tight text-muted">{stat.label}</p>
                <p className="mt-1 text-xs font-semibold tracking-tight sm:text-sm lg:text-base">{stat.value}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs font-semibold">Commandes en cours</p>
          {[["#012", "Table 2", "En préparation"], ["#013", "Table 4", "Reçue"]].map(([number, table, status], index) => (
            <div key={number} className={`mt-2 flex min-w-0 items-center justify-between gap-1.5 rounded-lg border-t border-line px-1 py-2 text-[10px] sm:text-xs ${index === 1 ? "preview-new-order bg-brand-soft" : ""}`}>
              <span className="font-semibold">{number}</span><span className="whitespace-nowrap text-muted">{table}</span><span className="text-right font-medium text-brand">{status}</span>
            </div>
          ))}
          <p className="mt-4 text-[10px] text-muted">Exemple d’interface · données fictives</p>
        </div>
      </div>
      <div className="motion-enter -order-1 mx-auto w-full max-w-[14rem] rounded-[1.9rem] bg-foreground p-1.5 sm:order-none">
        <div className="min-h-[15.5rem] rounded-[1.55rem] bg-surface px-3 pb-4 pt-3">
          <div className="relative flex items-center justify-between">
            <span className="text-[9px] font-semibold">12:45</span>
            <span className="absolute left-1/2 top-0 h-2.5 w-12 -translate-x-1/2 rounded-full bg-foreground" />
          </div>
          <div className="mt-4">
            <p className="text-lg font-semibold tracking-tight">Le Bistrot</p>
            <p className="text-[10px] text-muted">Table 4</p>
            <p className="mt-3 w-fit rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-semibold text-brand">Plats</p>
            {[{ name: "Burrata", price: 10.9, emoji: "🥗" }, { name: "Saumon", price: 21.5, emoji: "🐟" }].map((dish) => (
              <div key={dish.name} className={`mt-3 flex items-center gap-2 ${dish.name === "Saumon" ? "preview-selected-dish" : ""}`}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-lg">{dish.emoji}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold">{dish.name}</p><p className="text-[10px] text-brand">{formatPrice(dish.price)}</p></div>
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-xs text-white ${dish.name === "Saumon" ? "preview-add" : ""}`}>+</span>
              </div>
            ))}
            <div className="preview-order-sent mt-4 flex min-h-8 items-center justify-center gap-1 rounded-full bg-brand px-2 py-2 text-center text-[10px] font-semibold text-white">
              <span>✓</span> Commande envoyée
            </div>
          </div>
        </div>
      </div>
    </div>
    </PreviewMotion>
  );
}
