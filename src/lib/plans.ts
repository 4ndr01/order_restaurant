/**
 * Source unique des tarifs de la plateforme.
 *
 * Les nouveaux restaurants restent sur le plan « lancement » (0 €) pendant
 * l'essai. Rien n'est prélevé tout seul : le restaurateur s'abonne lui-même
 * depuis la page Abonnement, via Stripe Billing sur le compte plateforme
 * (pas sur son compte connecté). Le Price Stripe correspondant est
 * `STRIPE_PRICE_ID`, un prix récurrent de `PAID_PLAN.priceCents` centimes
 * EUR par mois. L'essai (`TRIAL_PERIOD_DAYS`) commence à l'inscription et
 * est stocké sur le restaurant. Checkout ne reçoit un `trial_end` que pour
 * les jours encore devant, jamais un second essai de 14 jours.
 *
 * `priceCents` reste le montant hors taxe (2 900 centimes, soit 29 €).
 * Les pages, emails et métadonnées annoncent « 29 € HT/mois, soit 34,80 € TTC »
 * (TVA 20 %). Ce module ne change pas le Price Stripe. La TVA des nouveaux
 * abonnements est ajoutée au Checkout, dans `src/lib/billing.ts`.
 *
 * L'exigence d'abonnement est activée par défaut. `BILLING_ENFORCED=false`
 * (ou `0`, `off`, `non`) la coupe. `isBillingEnforced()` dans
 * `src/lib/access.ts` est le seul endroit qui lit cette variable.
 * `describeAccess()` s'en sert pour refuser les nouvelles commandes une fois
 * l'essai terminé, sans abonnement ouvert. La page Abonnement reste accessible.
 */

export type Plan = {
  id: string;
  label: string;
  priceCents: number;
};

export const LAUNCH_PLAN: Plan = {
  id: "lancement",
  label: "Lancement",
  priceCents: 0,
};

export const PAID_PLAN: Plan = {
  id: "standard",
  label: "Standard",
  priceCents: 2900,
};

export const PREMIUM_PLAN: Plan = {
  id: "premium",
  label: "Premium",
  priceCents: 4900,
};

/** Durée de l'essai gratuit ouvert à l'inscription, en jours. */
export const TRIAL_PERIOD_DAYS = 14;

/** Plan attribué aux nouveaux restaurants à l'inscription. Jamais le plan payant. */
export const CURRENT_PLAN = LAUNCH_PLAN;

/** Tarif annoncé pour l'après-lancement, affiché sur les pages publiques. */
export const ANNOUNCED_PLAN = PAID_PLAN;

/** Nom de la variable qui peut désactiver l'exigence d'abonnement. Défaut : activée. */
export const BILLING_ENFORCED_ENV = "BILLING_ENFORCED";

/** TVA française ajoutée au prix hors taxe de l'abonnement. */
export const VAT_RATE = 0.2;

/** Mention courte affichée à côté du prix hors taxe. */
export const VAT_NOTE = "TVA 20 % en sus";

const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const euroTtc = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Montant TTC en centimes. 2 900 × 1,20 = 3 480 exactement. */
export function vatIncludedCents(priceCents: number): number {
  return Math.round(priceCents * (1 + VAT_RATE));
}

/** Montant mensuel brut, sans mention de taxe : « 29 €/mois », ou « Gratuit ». */
export function formatPlanPrice(priceCents: number): string {
  return priceCents === 0 ? "Gratuit" : `${euro.format(priceCents / 100)}/mois`;
}

/** « 29 € HT/mois », ou « Gratuit ». */
export function formatPriceHt(priceCents: number): string {
  if (priceCents === 0) return "Gratuit";
  return `${euro.format(priceCents / 100)} HT/mois`;
}

/** « 34,80 € TTC », ou « Gratuit ». */
export function formatPriceTtc(priceCents: number): string {
  if (priceCents === 0) return "Gratuit";
  return `${euroTtc.format(vatIncludedCents(priceCents) / 100)} TTC`;
}

/**
 * Phrase publique de l'abonnement : « 29 € HT/mois, soit 34,80 € TTC ».
 * « Gratuit » quand le montant est nul.
 */
export function formatPublicPrice(priceCents: number): string {
  if (priceCents === 0) return "Gratuit";
  return `${formatPriceHt(priceCents)}, soit ${formatPriceTtc(priceCents)}`;
}

/** Prix TTC pour schema.org, point décimal : « 34.80 ». */
export function schemaPriceAmount(priceCents: number): string {
  return (vatIncludedCents(priceCents) / 100).toFixed(2);
}

/**
 * Offre schema.org de l'abonnement. `price` et `priceSpecification.price`
 * sont le montant TTC ; `valueAddedTaxIncluded` le confirme.
 */
export function subscriptionOfferLd(url: string) {
  const amount = schemaPriceAmount(ANNOUNCED_PLAN.priceCents);
  const label = formatPublicPrice(ANNOUNCED_PLAN.priceCents);
  return {
    "@type": "Offer",
    name: `Abonnement ${ANNOUNCED_PLAN.label}`,
    url,
    price: amount,
    priceCurrency: "EUR",
    availability: "https://schema.org/InStock",
    description: `${TRIAL_PERIOD_DAYS} jours d'essai dès l'inscription, sans carte bancaire, puis ${label}. ${VAT_NOTE}. Aucune commission sur les commandes.`,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: amount,
      priceCurrency: "EUR",
      valueAddedTaxIncluded: true,
      unitCode: "MON",
      referenceQuantity: {
        "@type": "QuantitativeValue",
        value: 1,
        unitCode: "MON",
      },
    },
  };
}

const STATUS_LABELS: Record<string, string> = {
  trialing: "Essai",
  active: "Actif",
  past_due: "Impayé",
  unpaid: "Impayé",
  canceled: "Résilié",
  incomplete_expired: "Résilié",
  incomplete: "En attente de paiement",
  paused: "En pause",
};

/** Libellé français du statut Stripe, ou null s'il n'y a pas d'abonnement. */
export function subscriptionStatusLabel(status: string | null | undefined): string | null {
  if (!status) return null;
  return STATUS_LABELS[status] ?? "Inconnu";
}

/**
 * Le restaurant est engagé sur la formule payante : essai, actif, ou prélèvement
 * en échec (Stripe retente). Un abonnement résilié ou incomplet ne l'est pas.
 */
export function subscriptionKeepsPaidPlan(status: string | null | undefined): boolean {
  return (
    status === "trialing" ||
    status === "active" ||
    status === "past_due" ||
    status === "unpaid" ||
    status === "paused"
  );
}

export function planForSubscriptionStatus(status: string | null | undefined): Plan {
  return subscriptionKeepsPaidPlan(status) ? PAID_PLAN : LAUNCH_PLAN;
}

const STATUS_RANK = [
  "trialing",
  "active",
  "past_due",
  "unpaid",
  "paused",
  "incomplete",
  "canceled",
  "incomplete_expired",
];

function statusRank(status: string | null | undefined): number {
  if (!status) return STATUS_RANK.length;
  const index = STATUS_RANK.indexOf(status);
  return index === -1 ? STATUS_RANK.length : index;
}

/**
 * Vrai quand `incoming` doit remplacer un autre abonnement déjà enregistré
 * (un essai ou un actif gagne sur une résiliation plus ancienne). Le même
 * abonnement, lui, est toujours mis à jour, y compris vers « résilié ».
 */
export function subscriptionOutranks(
  incoming: string | null | undefined,
  stored: string | null | undefined,
): boolean {
  return statusRank(incoming) < statusRank(stored);
}

/**
 * Vrai quand cet abonnement a consommé l'essai : l'essai a démarré, ou un
 * cycle payant a commencé. Annuler une souscription jamais aboutie
 * (`incomplete`, sans `trial_start`) ne compte pas.
 */
export function subscriptionMarksTrialUsed(
  status: string | null | undefined,
  trialStart: number | null | undefined,
): boolean {
  if (trialStart != null) return true;
  return status === "active" || status === "past_due" || status === "unpaid" || status === "paused";
}
