/**
 * Pourboire et partage d'addition, sans base ni Stripe.
 * Les centimes sont des entiers. Le serveur recalcule tout : le téléphone
 * ne fait qu'afficher.
 */

export const TIP_PERCENTS = [0, 5, 10, 15] as const;
export type TipPercent = (typeof TIP_PERCENTS)[number];

/** Stripe refuse un paiement sous 0,50 €. */
export const MIN_CHARGE_CENTS = 50;

/** Plafond d'un pourboire libre, pour écarter une faute de frappe. */
export const MAX_TIP_CENTS = 50_000;

export const MAX_EQUAL_PARTS = 20;

/**
 * Réservation sans session Stripe : la création a planté ou n'a pas abouti.
 * Au-delà, les articles redeviennent disponibles.
 */
export const HOLD_WITHOUT_SESSION_MS = 2 * 60 * 1000;

/**
 * Un webhook encore « en cours » depuis plus longtemps est repris : le
 * traitement précédent n'a pas fini (processus coupé).
 */
export const WEBHOOK_PROCESSING_STALE_MS = 2 * 60 * 1000;

/** Commandes payées encore montrées sur l'addition de la table. */
export const TABLE_BILL_WINDOW_HOURS = 12;

export type ShareKind = "full" | "equal" | "items" | "amounts";

export type Allocation = {
  orderId: string;
  lineIndex: number;
  quantity: number;
  amountCents: number;
};

export type TipShare = {
  orderId: string;
  tipCents: number;
};

export type BillLineInput = {
  name: string;
  unitPrice: number;
  quantity: number;
  detail?: string;
};

export type BillOrderInput = {
  id: string;
  reference: string;
  tableId: string | null;
  tableName: string;
  paymentStatus: "non_requis" | "en_attente" | "paye" | "expire" | "rembourse";
  tip: number;
  lines: BillLineInput[];
  /**
   * Vrai quand une session Checkout ancienne réserve déjà le total de la
   * commande. On ne crée pas un second paiement par-dessus.
   */
  legacyHold: boolean;
};

export type BillPaymentInput = {
  status: "en_attente" | "paye" | "expire" | "echec";
  amountCents: number;
  tipCents: number;
  allocations: Allocation[];
  tipByOrder: TipShare[];
  refundedOrderIds: string[];
  sessionId: string | null;
  createdAtMs: number;
  /**
   * Part d'un partage annoncé (toutes les parts créées ensemble).
   * Absent sur un paiement lancé seul : le délai court de deux minutes
   * s'applique alors pour libérer une réservation sans page Stripe.
   */
  splitGroupId?: string | null;
};

export type ShareRequest =
  | { mode: "full" }
  | { mode: "equal"; parts: number }
  | { mode: "items"; items: { orderId: string; lineIndex: number; quantity: number }[] };

export type SharePlan = {
  amountCents: number;
  tipCents: number;
  allocations: Allocation[];
  tipByOrder: TipShare[];
  shareKind: ShareKind;
  equalParts: number | null;
};

export type OpenLine = {
  orderId: string;
  lineIndex: number;
  name: string;
  detail: string;
  unitPriceCents: number;
  quantity: number;
  foodCents: number;
  paidCents: number;
  reservedCents: number;
  claimedQuantity: number;
};

export type PublicBillLine = {
  index: number;
  name: string;
  detail: string;
  unitPriceCents: number;
  quantity: number;
  remainingCents: number;
  selectableQuantity: number;
};

export type PublicBillOrder = {
  id: string;
  reference: string;
  tableName: string;
  paymentStatus: BillOrderInput["paymentStatus"];
  totalCents: number;
  paidCents: number;
  tipCents: number;
  lines: PublicBillLine[];
};

export type PublicBill = {
  tipsEnabled: boolean;
  settled: boolean;
  remainingCents: number;
  pendingCents: number;
  paidCents: number;
  tipCents: number;
  legacyCheckout: boolean;
  tableId: string | null;
  tableName: string | null;
  orders: PublicBillOrder[];
};

export function eurosToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}

export type BillCheckoutLine = {
  name: string;
  unitAmountCents: number;
};

/**
 * Lignes de la session Checkout. Le pourboire est une ligne distincte
 * nommée « Pourboire », jamais fondue dans le prix des plats.
 * Nul ou négatif : pas de ligne.
 */
export function billCheckoutLines(input: {
  foodName: string;
  amountCents: number;
  tipCents: number;
}): BillCheckoutLine[] {
  const lines: BillCheckoutLine[] = [
    { name: input.foodName.slice(0, 250), unitAmountCents: input.amountCents },
  ];
  if (Number.isInteger(input.tipCents) && input.tipCents > 0) {
    lines.push({ name: "Pourboire", unitAmountCents: input.tipCents });
  }
  return lines;
}

/**
 * Le PaymentIntent Stripe n'a pas de lignes. La description reprend
 * « Pourboire » pour que le tableau Stripe montre la même chose que Checkout.
 */
export function billChargeDescription(foodName: string, tipCents: number): string {
  const description =
    Number.isInteger(tipCents) && tipCents > 0 ? `${foodName} · Pourboire` : foodName;
  return description.slice(0, 500);
}

/** Le paiement en ligne (pourboire compris) n'est jamais proposé sur la démo. */
export function guestOnlinePayment(restaurant: {
  isDemo: boolean;
  onlinePayment: boolean;
}): boolean {
  return restaurant.isDemo === false && restaurant.onlinePayment === true;
}

export function lineUnitCents(unitPrice: number): number {
  return unitPrice > 0 ? eurosToCents(unitPrice) : 0;
}

export function lineFoodCents(line: BillLineInput): number {
  if (line.unitPrice <= 0 || line.quantity <= 0) return 0;
  return lineUnitCents(line.unitPrice) * line.quantity;
}

export function orderFoodCents(order: { lines: BillLineInput[] }): number {
  return order.lines.reduce((sum, line) => sum + lineFoodCents(line), 0);
}

export function isTipPercent(value: number): value is TipPercent {
  return (TIP_PERCENTS as readonly number[]).includes(value);
}

/**
 * Pourboire du paiement en cours. `customCents` l'emporte sur le pourcentage.
 * Désactivé : seul zéro est accepté.
 */
export function resolveTip(input: {
  tipsEnabled: boolean;
  baseCents: number;
  percent: number | null;
  customCents: number | null;
}): { tipCents: number } | { error: string } {
  const custom = input.customCents;
  const percent = input.percent;
  if (!input.tipsEnabled) {
    const asked =
      (custom != null && custom !== 0) || (percent != null && percent !== 0 && custom == null);
    if (asked) return { error: "Le pourboire n'est pas activé pour ce restaurant." };
    return { tipCents: 0 };
  }
  if (custom != null) {
    if (!Number.isInteger(custom) || custom < 0 || custom > MAX_TIP_CENTS) {
      return { error: "Indiquez un pourboire entre 0 € et 500 €." };
    }
    return { tipCents: custom };
  }
  const chosen = percent ?? 0;
  if (!isTipPercent(chosen)) {
    return { error: "Le pourboire se choisit à 0 %, 5 %, 10 % ou 15 %, ou en montant libre." };
  }
  return { tipCents: Math.round((input.baseCents * chosen) / 100) };
}

/**
 * Pourboire envoyé à Stripe pour une part déjà annoncée.
 * Un choix présent au moment du paiement (y compris 0) remplace celui
 * enregistré. Sans choix, une part échouée reprend le pourboire de la
 * tentative initiale. On ne le remet pas à zéro tout seul.
 */
export function resolveShareTip(input: {
  status: BillPaymentInput["status"];
  storedTipCents: number;
  chosen: { tipCents: number } | null;
}): number {
  if (input.chosen && Number.isInteger(input.chosen.tipCents) && input.chosen.tipCents >= 0) {
    return input.chosen.tipCents;
  }
  if (input.status === "echec" && Number.isInteger(input.storedTipCents) && input.storedTipCents > 0) {
    return input.storedTipCents;
  }
  return 0;
}

/** Pourboire d'une part à reporter sur une commande. La ventilation enregistrée
 *  prime lorsqu'elle couvre exactement le pourboire. Sinon on la reconstruit. */
export function orderTipFromPayment(
  payment: Pick<BillPaymentInput, "tipCents" | "tipByOrder" | "allocations">,
  orderId: string,
): number {
  const tipCents = Number.isInteger(payment.tipCents) ? Math.max(0, payment.tipCents) : 0;
  const listedSum = payment.tipByOrder.reduce(
    (sum, share) => sum + (Number.isInteger(share.tipCents) ? share.tipCents : 0),
    0,
  );
  const shares =
    payment.tipByOrder.length > 0 && listedSum === tipCents
      ? payment.tipByOrder
      : splitTip(payment.allocations, tipCents);
  return shares
    .filter((share) => share.orderId === orderId)
    .reduce((sum, share) => sum + share.tipCents, 0);
}

/** Pourboire déjà encaissé sur une commande, à partir des parts payées. */
export function paidTipCentsForOrder(orderId: string, payments: BillPaymentInput[]): number | null {
  const paid = payments.filter(
    (payment) =>
      payment.status === "paye" &&
      (payment.allocations.some((allocation) => allocation.orderId === orderId) ||
        payment.tipByOrder.some((share) => share.orderId === orderId)),
  );
  if (paid.length === 0) return null;
  return paid.reduce((sum, payment) => sum + orderTipFromPayment(payment, orderId), 0);
}

/**
 * Total des pourboires affiché. Chaque part payée compte. S'il n'y a aucune
 * part payée (ancien règlement), on reprend le pourboire porté par la commande.
 */
export function collectedTipCents(
  orders: { paymentStatus: string; tip: number }[],
  payments: Pick<BillPaymentInput, "status" | "tipCents">[],
): number {
  const paid = payments.filter((payment) => payment.status === "paye");
  if (paid.length > 0) {
    return paid.reduce(
      (sum, payment) => sum + (Number.isInteger(payment.tipCents) ? Math.max(0, payment.tipCents) : 0),
      0,
    );
  }
  return orders.reduce((sum, order) => {
    if (order.paymentStatus === "rembourse" || order.paymentStatus === "expire") return sum;
    return sum + eurosToCents(order.tip);
  }, 0);
}

export function holdWithoutSessionIsStale(payment: BillPaymentInput, now: number): boolean {
  if (payment.splitGroupId) return false;
  return (
    payment.status === "en_attente" &&
    !payment.sessionId &&
    now - payment.createdAtMs >= HOLD_WITHOUT_SESSION_MS
  );
}

function activePayments(payments: BillPaymentInput[], now: number): BillPaymentInput[] {
  return payments.filter(
    (payment) =>
      payment.status === "paye" ||
      payment.status === "echec" ||
      (payment.status === "en_attente" && !holdWithoutSessionIsStale(payment, now)),
  );
}

export function openLines(
  orders: BillOrderInput[],
  payments: BillPaymentInput[],
  now: number,
): OpenLine[] {
  const active = activePayments(payments, now);
  const lines: OpenLine[] = [];
  for (const order of orders) {
    if (order.paymentStatus !== "en_attente") continue;
    order.lines.forEach((line, lineIndex) => {
      const foodCents = lineFoodCents(line);
      const unitPriceCents = lineUnitCents(line.unitPrice);
      let paidCents = 0;
      let reservedCents = 0;
      let claimedQuantity = 0;
      for (const payment of active) {
        for (const allocation of payment.allocations) {
          if (allocation.orderId !== order.id || allocation.lineIndex !== lineIndex) continue;
          if (payment.status === "paye") paidCents += allocation.amountCents;
          else reservedCents += allocation.amountCents;
          claimedQuantity += allocation.quantity;
        }
      }
      if (order.legacyHold) {
        reservedCents = Math.max(reservedCents, foodCents - paidCents);
        claimedQuantity = line.quantity;
      }
      lines.push({
        orderId: order.id,
        lineIndex,
        name: line.name,
        detail: line.detail ?? "",
        unitPriceCents,
        quantity: line.quantity,
        foodCents,
        paidCents,
        reservedCents,
        claimedQuantity,
      });
    });
  }
  return lines;
}

export function availableCents(lines: OpenLine[]): number {
  return lines.reduce(
    (sum, line) => sum + Math.max(0, line.foodCents - line.paidCents - line.reservedCents),
    0,
  );
}

export function selectableQuantity(line: OpenLine): number {
  if (line.unitPriceCents <= 0) return 0;
  const available = line.foodCents - line.paidCents - line.reservedCents;
  const byCents = Math.floor(Math.max(0, available) / line.unitPriceCents);
  const byUnits = line.quantity - line.claimedQuantity;
  return Math.max(0, Math.min(byCents, byUnits));
}

export function unpaidCents(lines: OpenLine[]): number {
  return lines.reduce((sum, line) => sum + Math.max(0, line.foodCents - line.paidCents), 0);
}

/**
 * Une part de l'addition encore due (ce qui est déjà réservé compte dans le
 * total, pour que deux clients qui choisissent le même nombre de parts
 * paient la même somme). Le dernier centime, ou un reste trop petit pour
 * Stripe, est ajouté à la part qui le laisserait.
 */
export function equalShareCents(
  available: number,
  unpaid: number,
  parts: number,
): { shareCents: number } | { error: string } {
  if (!Number.isInteger(parts) || parts < 2 || parts > MAX_EQUAL_PARTS) {
    return { error: "Choisissez entre 2 et 20 parts." };
  }
  if (available <= 0) return { error: "Cette addition est déjà réglée." };
  const share = Math.min(available, Math.floor(Math.max(unpaid, available) / parts));
  if (share < MIN_CHARGE_CENTS) {
    return {
      error: "Chaque part doit faire au moins 0,50 €. Réduisez le nombre de parts, ou payez le reste.",
    };
  }
  const rest = available - share;
  if (rest !== 0 && rest < MIN_CHARGE_CENTS) return { shareCents: available };
  return { shareCents: share };
}

export function maxEqualParts(available: number, unpaid = available): number {
  let max = 1;
  for (let parts = 2; parts <= MAX_EQUAL_PARTS; parts += 1) {
    if ("error" in equalShareCents(available, unpaid, parts)) break;
    max = parts;
  }
  return max;
}

export function allocateAmount(lines: OpenLine[], amountCents: number): Allocation[] | { error: string } {
  if (amountCents < MIN_CHARGE_CENTS) {
    return { error: "Le paiement en ligne demande au moins 0,50 €." };
  }
  let left = amountCents;
  const allocations: Allocation[] = [];
  for (const line of lines) {
    if (left === 0) break;
    const available = line.foodCents - line.paidCents - line.reservedCents;
    if (available <= 0) continue;
    const take = Math.min(left, available);
    const quantity =
      line.unitPriceCents > 0 && take % line.unitPriceCents === 0
        ? take / line.unitPriceCents
        : 0;
    allocations.push({
      orderId: line.orderId,
      lineIndex: line.lineIndex,
      quantity,
      amountCents: take,
    });
    left -= take;
  }
  if (left !== 0) return { error: "Ce montant n'est plus disponible. Actualisez l'addition." };
  return allocations;
}

function allocateItems(
  lines: OpenLine[],
  items: { orderId: string; lineIndex: number; quantity: number }[],
): Allocation[] | { error: string } {
  if (items.length === 0) return { error: "Sélectionnez au moins un article." };
  const seen = new Set<string>();
  const allocations: Allocation[] = [];
  for (const item of items) {
    const key = `${item.orderId}:${item.lineIndex}`;
    if (seen.has(key)) return { error: "Un article est indiqué deux fois." };
    seen.add(key);
    const line = lines.find(
      (candidate) => candidate.orderId === item.orderId && candidate.lineIndex === item.lineIndex,
    );
    if (!line) return { error: "Un article sélectionné ne fait plus partie de l'addition." };
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return { error: "Quantité invalide." };
    }
    const selectable = selectableQuantity(line);
    if (item.quantity > selectable) {
      return { error: `${line.name} n'est plus disponible en cette quantité.` };
    }
    allocations.push({
      orderId: line.orderId,
      lineIndex: line.lineIndex,
      quantity: item.quantity,
      amountCents: item.quantity * line.unitPriceCents,
    });
  }
  const amount = allocations.reduce((sum, allocation) => sum + allocation.amountCents, 0);
  if (amount < MIN_CHARGE_CENTS) {
    return { error: "Le paiement en ligne demande au moins 0,50 €." };
  }
  return allocations;
}

/** Répartit le pourboire au prorata des plats, le dernier centime sur la dernière commande. */
export function splitTip(allocations: Allocation[], tipCents: number): TipShare[] {
  const byOrder = new Map<string, number>();
  for (const allocation of allocations) {
    byOrder.set(allocation.orderId, (byOrder.get(allocation.orderId) ?? 0) + allocation.amountCents);
  }
  const entries = [...byOrder.entries()];
  const total = entries.reduce((sum, [, cents]) => sum + cents, 0);
  if (entries.length === 0) return [];
  if (tipCents === 0 || total <= 0) {
    return entries.map(([orderId]) => ({ orderId, tipCents: 0 }));
  }
  let assigned = 0;
  return entries.map(([orderId, cents], index) => {
    const share =
      index === entries.length - 1 ? tipCents - assigned : Math.floor((tipCents * cents) / total);
    assigned += share;
    return { orderId, tipCents: share };
  });
}

export function planShare(input: {
  orders: BillOrderInput[];
  payments: BillPaymentInput[];
  request: ShareRequest;
  tipsEnabled: boolean;
  tipPercent: number | null;
  tipCustomCents: number | null;
  now: number;
}): SharePlan | { error: string } {
  const waiting = input.orders.filter((order) => order.paymentStatus === "en_attente");
  if (waiting.length === 0) return { error: "Cette addition est déjà réglée." };
  const lines = openLines(input.orders, input.payments, input.now);
  if (waiting.every((order) => order.legacyHold) && availableCents(lines) === 0) {
    return { error: "Un paiement est déjà ouvert. Reprenez-le pour terminer." };
  }

  let allocations: Allocation[];
  let shareKind: ShareKind;
  let equalParts: number | null = null;
  if (input.request.mode === "items") {
    const planned = allocateItems(lines, input.request.items);
    if ("error" in planned) return planned;
    allocations = planned;
    shareKind = "items";
  } else if (input.request.mode === "equal") {
    const share = equalShareCents(availableCents(lines), unpaidCents(lines), input.request.parts);
    if ("error" in share) return share;
    const planned = allocateAmount(lines, share.shareCents);
    if ("error" in planned) return planned;
    allocations = planned;
    shareKind = "equal";
    equalParts = input.request.parts;
  } else {
    const available = availableCents(lines);
    if (available <= 0) {
      return {
        error: waiting.some((order) => order.legacyHold)
          ? "Un paiement est déjà ouvert. Reprenez-le pour terminer."
          : "Cette addition est déjà réglée.",
      };
    }
    const planned = allocateAmount(lines, available);
    if ("error" in planned) return planned;
    allocations = planned;
    shareKind = "full";
  }

  const amountCents = allocations.reduce((sum, allocation) => sum + allocation.amountCents, 0);
  const tip = resolveTip({
    tipsEnabled: input.tipsEnabled,
    baseCents: amountCents,
    percent: input.tipPercent,
    customCents: input.tipCustomCents,
  });
  if ("error" in tip) return tip;
  return {
    amountCents,
    tipCents: tip.tipCents,
    allocations,
    tipByOrder: splitTip(allocations, tip.tipCents),
    shareKind,
    equalParts,
  };
}

export function paidCentsForOrder(orderId: string, payments: BillPaymentInput[]): number {
  return payments
    .filter((payment) => payment.status === "paye")
    .reduce(
      (sum, payment) =>
        sum +
        payment.allocations
          .filter((allocation) => allocation.orderId === orderId)
          .reduce((lineSum, allocation) => lineSum + allocation.amountCents, 0),
      0,
    );
}

export function orderIsSettled(order: BillOrderInput, payments: BillPaymentInput[]): boolean {
  const due = orderFoodCents(order);
  if (due === 0) return true;
  return paidCentsForOrder(order.id, payments) >= due;
}

export function refundCentsForOrder(payment: BillPaymentInput, orderId: string): number {
  if (payment.status !== "paye") return 0;
  if (payment.refundedOrderIds.includes(orderId)) return 0;
  const food = payment.allocations
    .filter((allocation) => allocation.orderId === orderId)
    .reduce((sum, allocation) => sum + allocation.amountCents, 0);
  const tip = payment.tipByOrder.find((share) => share.orderId === orderId)?.tipCents ?? 0;
  return food + tip;
}

export function webhookClaimDecision(
  existing: { status: "processing" | "done"; ageMs: number } | null,
): "process" | "duplicate" | "busy" | "takeover" {
  if (!existing) return "process";
  if (existing.status === "done") return "duplicate";
  if (existing.ageMs >= WEBHOOK_PROCESSING_STALE_MS) return "takeover";
  return "busy";
}

/**
 * Identifiant stable pour une session : le même paiement réessayé envoie
 * les mêmes paramètres à Stripe (clé d'idempotence). Huit lettres dérivées
 * de l'identifiant déjà aléatoire du paiement.
 */
export function billIntegrationIdentifier(paymentId: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let index = 0; index < 8; index += 1) {
    const code = paymentId.charCodeAt(index % Math.max(paymentId.length, 1)) || 0;
    suffix += alphabet[code % 26];
  }
  return `wegoodkim_bill_${suffix}`;
}

export function validClientToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,80}$/.test(value);
}

export function buildPublicBill(input: {
  tipsEnabled: boolean;
  orders: BillOrderInput[];
  payments: BillPaymentInput[];
  now: number;
}): PublicBill {
  const lines = openLines(input.orders, input.payments, input.now);
  const remainingCents = availableCents(lines);
  const pendingCents = lines.reduce((sum, line) => sum + line.reservedCents, 0);
  const waiting = input.orders.filter((order) => order.paymentStatus === "en_attente");
  const paidOrders = input.orders.filter((order) => order.paymentStatus === "paye");
  const paidCents = input.orders.reduce((sum, order) => {
    if (order.paymentStatus === "en_attente") return sum + paidCentsForOrder(order.id, input.payments);
    if (order.paymentStatus === "paye") return sum + orderFoodCents(order);
    return sum;
  }, 0);
  const tipCents = collectedTipCents(input.orders, input.payments);
  const table = input.orders.find((order) => order.tableId) ?? input.orders[0];
  return {
    tipsEnabled: input.tipsEnabled,
    settled: waiting.length === 0 && pendingCents === 0 && paidOrders.length > 0,
    remainingCents,
    pendingCents,
    paidCents,
    tipCents,
    legacyCheckout: waiting.some((order) => order.legacyHold) && remainingCents === 0,
    tableId: table?.tableId ?? null,
    tableName: table?.tableName ?? null,
    orders: input.orders
      .filter((order) => order.paymentStatus === "en_attente" || order.paymentStatus === "paye")
      .map((order) => ({
        id: order.id,
        reference: order.reference,
        tableName: order.tableName,
        paymentStatus: order.paymentStatus,
        totalCents: orderFoodCents(order),
        paidCents:
          order.paymentStatus === "paye"
            ? orderFoodCents(order)
            : paidCentsForOrder(order.id, input.payments),
        tipCents: paidTipCentsForOrder(order.id, input.payments) ?? eurosToCents(order.tip),
        lines: order.lines.map((line, index) => {
          const open = lines.find((candidate) => candidate.orderId === order.id && candidate.lineIndex === index);
          const food = lineFoodCents(line);
          const remaining = open
            ? Math.max(0, open.foodCents - open.paidCents - open.reservedCents)
            : order.paymentStatus === "paye"
              ? 0
              : food;
          return {
            index,
            name: line.name,
            detail: line.detail ?? "",
            unitPriceCents: lineUnitCents(line.unitPrice),
            quantity: line.quantity,
            remainingCents: remaining,
            selectableQuantity: open ? selectableQuantity(open) : 0,
          };
        }),
      })),
  };
}
