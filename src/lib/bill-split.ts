/**
 * Partage annoncé de l'addition : toutes les parts sont calculées d'un coup,
 * le dernier centime va toujours à la dernière. Chaque part est ensuite payée
 * seule (un PaymentIntent Stripe par part). Le téléphone ne fait qu'afficher :
 * le serveur recalcule.
 */

import {
  MAX_EQUAL_PARTS,
  MIN_CHARGE_CENTS,
  allocateAmount,
  availableCents,
  openLines,
  type Allocation,
  type BillOrderInput,
  type BillPaymentInput,
  type OpenLine,
  type ShareKind,
} from "./bill";
import { MENU_COPY, type MenuLocale } from "./menu-locale";

export type SplitPlanRequest =
  | { mode: "equal"; parts: number }
  | { mode: "amounts"; amountsCents: number[] };

export type PlannedShare = {
  amountCents: number;
  allocations: Allocation[];
  shareKind: "equal" | "amounts";
  equalParts: number;
  shareIndex: number;
};

export type ShareView = {
  id: string;
  amountCents: number;
  tipCents: number;
  status: "en_attente" | "paye" | "expire" | "echec";
  shareKind: ShareKind;
  equalParts: number | null;
  shareIndex: number | null;
  splitGroupId: string | null;
  tableName?: string;
};

export type PublicShare = {
  id: string;
  index: number | null;
  parts: number | null;
  amountCents: number;
  tipCents: number;
  status: "en_attente" | "paye" | "echec";
  shareKind: ShareKind;
  groupId: string | null;
  tableName: string | null;
};

/**
 * Parts égales du total encore libre. Les `parts - 1` premières reçoivent
 * `floor(total / parts)`, la dernière reçoit le reste (donc le ou les
 * centimes de l'arrondi).
 */
export function splitEqualAmounts(
  totalCents: number,
  parts: number,
): { amounts: number[] } | { error: string } {
  if (!Number.isInteger(parts) || parts < 2 || parts > MAX_EQUAL_PARTS) {
    return { error: "Choisissez entre 2 et 20 parts." };
  }
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    return { error: "Cette addition est déjà réglée." };
  }
  const base = Math.floor(totalCents / parts);
  const last = totalCents - base * (parts - 1);
  if (base < MIN_CHARGE_CENTS || last < MIN_CHARGE_CENTS) {
    return {
      error: "Chaque part doit faire au moins 0,50 €. Réduisez le nombre de parts, ou payez le reste.",
    };
  }
  return { amounts: [...Array.from({ length: parts - 1 }, () => base), last] };
}

/**
 * Montants choisis pour tout le monde sauf la dernière personne, qui reçoit
 * le reste au centime près. `headCents` a donc une entrée de moins que le
 * nombre de personnes.
 */
export function splitCustomAmounts(
  totalCents: number,
  headCents: number[],
): { amounts: number[] } | { error: string } {
  if (!Array.isArray(headCents) || headCents.length < 1 || headCents.length + 1 > MAX_EQUAL_PARTS) {
    return { error: "Indiquez entre 2 et 20 personnes." };
  }
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    return { error: "Cette addition est déjà réglée." };
  }
  let used = 0;
  for (const amount of headCents) {
    if (!Number.isInteger(amount) || amount < MIN_CHARGE_CENTS) {
      return { error: "Chaque part doit faire au moins 0,50 €." };
    }
    used += amount;
  }
  if (used >= totalCents) {
    return { error: "Les montants dépassent le reste à payer." };
  }
  const last = totalCents - used;
  if (last < MIN_CHARGE_CENTS) {
    return { error: "Chaque part doit faire au moins 0,50 €." };
  }
  return { amounts: [...headCents, last] };
}

function withReserved(lines: OpenLine[], allocations: Allocation[]): OpenLine[] {
  return lines.map((line) => {
    const taken = allocations
      .filter((allocation) => allocation.orderId === line.orderId && allocation.lineIndex === line.lineIndex)
      .reduce(
        (sum, allocation) => ({
          cents: sum.cents + allocation.amountCents,
          quantity: sum.quantity + allocation.quantity,
        }),
        { cents: 0, quantity: 0 },
      );
    if (taken.cents === 0 && taken.quantity === 0) return line;
    return {
      ...line,
      reservedCents: line.reservedCents + taken.cents,
      claimedQuantity: line.claimedQuantity + taken.quantity,
    };
  });
}

/**
 * Découpe tout le disponible en parts qui ne se recouvrent pas.
 * La somme des parts est exactement le disponible, en centimes.
 */
export function planSplitShares(input: {
  orders: BillOrderInput[];
  payments: BillPaymentInput[];
  request: SplitPlanRequest;
  now: number;
}): { shares: PlannedShare[] } | { error: string } {
  const waiting = input.orders.filter((order) => order.paymentStatus === "en_attente");
  if (waiting.length === 0) return { error: "Cette addition est déjà réglée." };
  const lines = openLines(input.orders, input.payments, input.now);
  const available = availableCents(lines);
  if (available <= 0) {
    const grouped = input.payments.some(
      (payment) => payment.splitGroupId && (payment.status === "en_attente" || payment.status === "echec"),
    );
    if (grouped) return { error: "Un partage est déjà en cours sur cette addition." };
    return {
      error: waiting.some((order) => order.legacyHold)
        ? "Un paiement est déjà ouvert. Reprenez-le pour terminer."
        : "Cette addition est déjà réglée.",
    };
  }

  const split =
    input.request.mode === "equal"
      ? splitEqualAmounts(available, input.request.parts)
      : splitCustomAmounts(available, input.request.amountsCents);
  if ("error" in split) return split;

  const shareKind = input.request.mode === "equal" ? "equal" : "amounts";
  let cursor = lines;
  const shares: PlannedShare[] = [];
  for (let index = 0; index < split.amounts.length; index += 1) {
    const amountCents = split.amounts[index];
    const planned = allocateAmount(cursor, amountCents);
    if ("error" in planned) return planned;
    shares.push({
      amountCents,
      allocations: planned,
      shareKind,
      equalParts: split.amounts.length,
      shareIndex: index,
    });
    cursor = withReserved(cursor, planned);
  }

  const covered = shares.reduce((sum, share) => sum + share.amountCents, 0);
  if (covered !== available) {
    return { error: "Ce montant n'est plus disponible. Actualisez l'addition." };
  }
  return { shares };
}

export function publicSplitShares(payments: ShareView[]): PublicShare[] {
  return payments
    .filter((payment) => payment.splitGroupId && payment.status !== "expire")
    .map((payment) => ({
      id: payment.id,
      index: payment.shareIndex,
      parts: payment.equalParts,
      amountCents: payment.amountCents,
      tipCents: payment.tipCents,
      status: payment.status as PublicShare["status"],
      shareKind: payment.shareKind,
      groupId: payment.splitGroupId,
      tableName: payment.tableName ?? null,
    }))
    .sort((a, b) => {
      const group = (a.groupId ?? "").localeCompare(b.groupId ?? "");
      if (group !== 0) return group;
      return (a.index ?? 0) - (b.index ?? 0);
    });
}

export type DashboardShareGroup = {
  key: string;
  tableName: string;
  shares: PublicShare[];
};

/** Parts encore liées à une addition ouverte, groupées par table puis par partage. */
export function groupSharesForDashboard(payments: ShareView[]): DashboardShareGroup[] {
  const visible = payments.filter((payment) => payment.status !== "expire");
  const groups = new Map<string, DashboardShareGroup>();
  for (const payment of visible) {
    const key = payment.splitGroupId
      ? `group:${payment.splitGroupId}`
      : `single:${payment.id}`;
    const share: PublicShare = {
      id: payment.id,
      index: payment.shareIndex,
      parts: payment.equalParts,
      amountCents: payment.amountCents,
      tipCents: payment.tipCents,
      status: payment.status as PublicShare["status"],
      shareKind: payment.shareKind,
      groupId: payment.splitGroupId,
      tableName: payment.tableName ?? null,
    };
    const existing = groups.get(key);
    if (existing) {
      existing.shares.push(share);
      continue;
    }
    groups.set(key, {
      key,
      tableName: payment.tableName?.trim() || "Addition",
      shares: [share],
    });
  }
  for (const group of groups.values()) {
    group.shares.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  }
  return [...groups.values()];
}

export function shareTitle(share: {
  shareKind: ShareKind;
  index: number | null;
  parts: number | null;
}): string {
  if (share.index != null && share.parts) {
    return `Part ${share.index + 1}/${share.parts}`;
  }
  if (share.shareKind === "items") return "Articles";
  if (share.shareKind === "equal") return "Part égale";
  if (share.shareKind === "amounts") return "Montant";
  return "Total";
}

export function shareStatusLabel(status: PublicShare["status"], locale: MenuLocale = "fr"): string {
  const copy = MENU_COPY[locale];
  if (status === "paye") return copy.sharePaid;
  if (status === "echec") return copy.shareFailed;
  return copy.sharePending;
}

/**
 * Parts encore dues (une commande liée n'est pas réglée) et récapitulatif
 * une fois la table réglée. Le filtre se fait ici pour que l'écran salle
 * ne perde pas les parts payées d'un partage en cours, et garde l'historique.
 */
export function partitionFloorShares<T extends { status: string; orderIds: readonly string[] }>(
  payments: readonly T[],
  waitingOrderIds: ReadonlySet<string>,
): { open: T[]; history: T[] } {
  const open: T[] = [];
  const history: T[] = [];
  for (const payment of payments) {
    if (payment.status === "expire") continue;
    const stillOpen = payment.orderIds.some((id) => waitingOrderIds.has(id));
    if (stillOpen) open.push(payment);
    else history.push(payment);
  }
  return { open, history };
}
