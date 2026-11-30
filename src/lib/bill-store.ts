import "server-only";
import type { TransactionSql } from "postgres";
import { optionsLabel } from "./menu-options";
import {
  TABLE_BILL_WINDOW_HOURS,
  centsToEuros,
  eurosToCents,
  orderIsSettled,
  planShare,
  type Allocation,
  type BillOrderInput,
  type BillPaymentInput,
  type ShareKind,
  type ShareRequest,
  type TipShare,
} from "./bill";
import { createId, ensureSchema, sql } from "./db";
import type { OrderLine } from "./types";

class BillPaymentConflict extends Error {
  constructor() {
    super("Paiement en conflit");
    this.name = "BillPaymentConflict";
  }
}

type PaymentStatus = BillOrderInput["paymentStatus"];

type OrderRow = {
  id: string;
  reference_number: number;
  table_id: string | null;
  table_name: string;
  lines: OrderLine[];
  payment_status: PaymentStatus;
  tip: string;
  paid_amount: string;
  stripe_checkout_session_id: string | null;
  customer_email: string | null;
};

type PaymentRow = {
  id: string;
  restaurant_id: string;
  table_id: string | null;
  table_name: string;
  amount: string;
  tip: string;
  status: "en_attente" | "paye" | "expire";
  share_kind: ShareKind;
  equal_parts: number | null;
  allocations: unknown;
  tip_by_order: unknown;
  order_ids: string[];
  refunded_order_ids: string[] | null;
  client_token: string | null;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  created_at: Date;
};

export type StoredBillPayment = {
  id: string;
  restaurantId: string;
  tableId: string | null;
  tableName: string;
  amountCents: number;
  tipCents: number;
  status: "en_attente" | "paye" | "expire";
  shareKind: ShareKind;
  equalParts: number | null;
  allocations: Allocation[];
  tipByOrder: TipShare[];
  orderIds: string[];
  refundedOrderIds: string[];
  clientToken: string | null;
  sessionId: string | null;
  paymentIntentId: string | null;
  createdAtMs: number;
};

export type BillScope = { tableId: string } | { orderId: string };

export type BillSnapshot = {
  orders: BillOrderInput[];
  payments: StoredBillPayment[];
  otherOpenOrders: number;
};

function cents(value: string | number): number {
  return Math.round(Number(value) * 100);
}

function euros(centsValue: number): string {
  return centsToEuros(centsValue).toFixed(2);
}

function asAllocations(value: unknown): Allocation[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.orderId !== "string") return [];
    return [
      {
        orderId: row.orderId,
        lineIndex: Number(row.lineIndex),
        quantity: Number(row.quantity),
        amountCents: Number(row.amountCents),
      },
    ];
  });
}

function asTipShares(value: unknown): TipShare[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.orderId !== "string") return [];
    return [{ orderId: row.orderId, tipCents: Number(row.tipCents) }];
  });
}

function mapPayment(row: PaymentRow): StoredBillPayment {
  return {
    id: row.id,
    restaurantId: row.restaurant_id,
    tableId: row.table_id,
    tableName: row.table_name,
    amountCents: cents(row.amount),
    tipCents: cents(row.tip),
    status: row.status,
    shareKind: row.share_kind,
    equalParts: row.equal_parts,
    allocations: asAllocations(row.allocations),
    tipByOrder: asTipShares(row.tip_by_order),
    orderIds: row.order_ids ?? [],
    refundedOrderIds: row.refunded_order_ids ?? [],
    clientToken: row.client_token,
    sessionId: row.stripe_checkout_session_id,
    paymentIntentId: row.stripe_payment_intent_id,
    createdAtMs: row.created_at.getTime(),
  };
}

export function toBillPaymentInput(payment: StoredBillPayment): BillPaymentInput {
  return {
    status: payment.status,
    amountCents: payment.amountCents,
    tipCents: payment.tipCents,
    allocations: payment.allocations,
    tipByOrder: payment.tipByOrder,
    refundedOrderIds: payment.refundedOrderIds,
    sessionId: payment.sessionId,
    createdAtMs: payment.createdAtMs,
  };
}

function mapBillOrder(row: OrderRow): BillOrderInput {
  return {
    id: row.id,
    reference: String(row.reference_number).padStart(3, "0"),
    tableId: row.table_id,
    tableName: row.table_name,
    paymentStatus: row.payment_status,
    tip: Number(row.tip),
    legacyHold: Boolean(row.stripe_checkout_session_id) && row.payment_status === "en_attente",
    lines: row.lines.map((line) => ({
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      detail: optionsLabel(line.options),
    })),
  };
}

function lockKey(restaurantId: string, tableId: string | null, orderId: string): string {
  return `bill:${restaurantId}:${tableId ? `table:${tableId}` : `order:${orderId}`}`;
}

function orderIdsOf(orders: OrderRow[]): string[] {
  return orders.map((order) => order.id);
}

export async function loadBillSnapshot(
  restaurantId: string,
  scope: BillScope,
): Promise<BillSnapshot | null> {
  await ensureSchema();
  if ("orderId" in scope) {
    const [row] = await sql<OrderRow[]>`
      SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
             paid_amount, stripe_checkout_session_id, customer_email
      FROM orders
      WHERE id = ${scope.orderId} AND restaurant_id = ${restaurantId}
    `;
    if (!row) return null;
    const siblings = row.table_id
      ? await sql<{ count: string }[]>`
          SELECT COUNT(*) AS count FROM orders
          WHERE restaurant_id = ${restaurantId}
            AND table_id = ${row.table_id}
            AND id <> ${row.id}
            AND payment_status = 'en_attente'
        `
      : [{ count: "0" }];
    const payments = await paymentsForOrders(restaurantId, [row.id]);
    return {
      orders: [mapBillOrder(row)],
      payments,
      otherOpenOrders: Number(siblings[0]?.count ?? 0),
    };
  }

  const [table] = await sql<{ id: string }[]>`
    SELECT id FROM restaurant_tables WHERE id = ${scope.tableId} AND restaurant_id = ${restaurantId}
  `;
  if (!table) return null;
  const rows = await sql<OrderRow[]>`
    SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
           paid_amount, stripe_checkout_session_id, customer_email
    FROM orders
    WHERE restaurant_id = ${restaurantId}
      AND table_id = ${scope.tableId}
      AND (
        payment_status = 'en_attente'
        OR (
          payment_status = 'paye'
          AND status <> 'annulee'
          AND created_at >= now() - (${TABLE_BILL_WINDOW_HOURS} * interval '1 hour')
        )
      )
    ORDER BY created_at ASC
  `;
  const payments = await paymentsForOrders(
    restaurantId,
    rows.map((row) => row.id),
  );
  return { orders: rows.map(mapBillOrder), payments, otherOpenOrders: 0 };
}

async function paymentsForOrders(
  restaurantId: string,
  orderIds: string[],
): Promise<StoredBillPayment[]> {
  if (orderIds.length === 0) return [];
  const rows = await sql<PaymentRow[]>`
    SELECT * FROM bill_payments
    WHERE restaurant_id = ${restaurantId}
      AND status IN ('en_attente', 'paye')
      AND order_ids && ${sql.array(orderIds)}
    ORDER BY created_at ASC
  `;
  return rows.map(mapPayment);
}

export async function listPendingBillPayments(
  restaurantId: string,
  orderIds: string[],
): Promise<StoredBillPayment[]> {
  await ensureSchema();
  if (orderIds.length === 0) return [];
  const rows = await sql<PaymentRow[]>`
    SELECT * FROM bill_payments
    WHERE restaurant_id = ${restaurantId}
      AND status = 'en_attente'
      AND order_ids && ${sql.array(orderIds)}
    ORDER BY created_at ASC
  `;
  return rows.map(mapPayment);
}

export async function listPaidBillPaymentsForOrder(
  restaurantId: string,
  orderId: string,
): Promise<StoredBillPayment[]> {
  await ensureSchema();
  const rows = await sql<PaymentRow[]>`
    SELECT * FROM bill_payments
    WHERE restaurant_id = ${restaurantId}
      AND status = 'paye'
      AND order_ids && ${sql.array([orderId])}
    ORDER BY created_at ASC
  `;
  return rows.map(mapPayment);
}

export async function getBillPayment(
  restaurantId: string,
  paymentId: string,
): Promise<StoredBillPayment | null> {
  await ensureSchema();
  const [row] = await sql<PaymentRow[]>`
    SELECT * FROM bill_payments WHERE id = ${paymentId} AND restaurant_id = ${restaurantId}
  `;
  return row ? mapPayment(row) : null;
}

export async function reserveBillPayment(input: {
  restaurantId: string;
  scope: BillScope;
  request: ShareRequest;
  tipsEnabled: boolean;
  tipPercent: number | null;
  tipCustomCents: number | null;
  clientToken: string | null;
  now: number;
}): Promise<{ payment: StoredBillPayment; reused: boolean } | { error: string }> {
  await ensureSchema();
  const preview = await readWaitingOrders(input.restaurantId, input.scope, false);
  if ("error" in preview) return preview;
  const tableId = preview.orders.find((order) => order.table_id)?.table_id ?? null;
  const key = lockKey(input.restaurantId, tableId, preview.orders[0].id);
  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
    const fresh = await readWaitingOrders(
      input.restaurantId,
      input.scope,
      true,
      tx as unknown as typeof sql,
    );
    if ("error" in fresh) return fresh;
    const ids = orderIdsOf(fresh.orders);
    await tx`
      UPDATE bill_payments
      SET status = 'expire', updated_at = now()
      WHERE restaurant_id = ${input.restaurantId}
        AND status = 'en_attente'
        AND stripe_checkout_session_id IS NULL
        AND created_at < now() - interval '2 minutes'
        AND order_ids && ${tx.array(ids)}
    `;
    if (input.clientToken) {
      const [existing] = await tx<PaymentRow[]>`
        SELECT * FROM bill_payments
        WHERE restaurant_id = ${input.restaurantId}
          AND client_token = ${input.clientToken}
          AND status = 'en_attente'
        FOR UPDATE
      `;
      if (existing) return { payment: mapPayment(existing), reused: true };
    }
    const paymentRows = await tx<PaymentRow[]>`
      SELECT * FROM bill_payments
      WHERE restaurant_id = ${input.restaurantId}
        AND status IN ('en_attente', 'paye')
        AND order_ids && ${tx.array(ids)}
      FOR UPDATE
    `;
    const plan = planShare({
      orders: fresh.orders.map(mapBillOrder),
      payments: paymentRows.map(mapPayment).map(toBillPaymentInput),
      request: input.request,
      tipsEnabled: input.tipsEnabled,
      tipPercent: input.tipPercent,
      tipCustomCents: input.tipCustomCents,
      now: input.now,
    });
    if ("error" in plan) return plan;
    const id = createId();
    const orderIds = [...new Set(plan.allocations.map((allocation) => allocation.orderId))];
    const [inserted] = await tx<PaymentRow[]>`
      INSERT INTO bill_payments (
        id, restaurant_id, table_id, table_name, amount, tip, status, share_kind,
        equal_parts, allocations, tip_by_order, order_ids, client_token
      ) VALUES (
        ${id}, ${input.restaurantId}, ${tableId}, ${fresh.orders[0].table_name},
        ${euros(plan.amountCents)}::numeric, ${euros(plan.tipCents)}::numeric,
        'en_attente', ${plan.shareKind}, ${plan.equalParts},
        ${tx.json(plan.allocations)}, ${tx.json(plan.tipByOrder)},
        ${tx.array(orderIds)}, ${input.clientToken}
      )
      RETURNING *
    `;
    return { payment: mapPayment(inserted), reused: false };
  });
}

async function readWaitingOrders(
  restaurantId: string,
  scope: BillScope,
  forUpdate: boolean,
  tx: typeof sql = sql,
): Promise<{ orders: OrderRow[] } | { error: string }> {
  let rows: OrderRow[];
  if ("orderId" in scope) {
    rows = forUpdate
      ? await tx<OrderRow[]>`
          SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
                 paid_amount, stripe_checkout_session_id, customer_email
          FROM orders
          WHERE id = ${scope.orderId} AND restaurant_id = ${restaurantId}
          ORDER BY id
          FOR UPDATE
        `
      : await tx<OrderRow[]>`
          SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
                 paid_amount, stripe_checkout_session_id, customer_email
          FROM orders
          WHERE id = ${scope.orderId} AND restaurant_id = ${restaurantId}
          ORDER BY id
        `;
  } else {
    rows = forUpdate
      ? await tx<OrderRow[]>`
          SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
                 paid_amount, stripe_checkout_session_id, customer_email
          FROM orders
          WHERE restaurant_id = ${restaurantId}
            AND table_id = ${scope.tableId}
            AND payment_status = 'en_attente'
          ORDER BY id
          FOR UPDATE
        `
      : await tx<OrderRow[]>`
          SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
                 paid_amount, stripe_checkout_session_id, customer_email
          FROM orders
          WHERE restaurant_id = ${restaurantId}
            AND table_id = ${scope.tableId}
            AND payment_status = 'en_attente'
          ORDER BY id
        `;
  }
  if ("orderId" in scope) {
    if (!rows[0]) return { error: "Commande introuvable." };
    if (rows[0].payment_status !== "en_attente") return { error: "Cette addition est déjà réglée." };
    return { orders: rows };
  }
  if (rows.length === 0) return { error: "Cette addition est déjà réglée." };
  return { orders: rows };
}

export async function attachBillSession(
  restaurantId: string,
  paymentId: string,
  sessionId: string,
): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE bill_payments
    SET stripe_checkout_session_id = ${sessionId}, updated_at = now()
    WHERE id = ${paymentId}
      AND restaurant_id = ${restaurantId}
      AND stripe_checkout_session_id IS NULL
  `;
}

export async function expireBillPayment(restaurantId: string, paymentId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE bill_payments
    SET status = 'expire', updated_at = now()
    WHERE id = ${paymentId} AND restaurant_id = ${restaurantId} AND status = 'en_attente'
  `;
}

export type ApplyBillPaymentResult =
  | { applied: false }
  | { applied: true; justPaidOrderIds: string[] }
  | { error: "mismatch" | "conflict" | "missing" };

/**
 * Enregistre un paiement confirmé. Une seconde livraison du même webhook ne
 * fait rien : la ligne n'est plus « en attente ». Si la réservation a été
 * relâchée entre-temps et que les articles sont repris, le résultat est
 * `conflict` pour que l'appelant rembourse.
 */
export async function markBillPaymentPaid(input: {
  restaurantId: string;
  paymentId: string;
  sessionId: string;
  paymentIntentId: string | null;
  customerEmail: string | null;
  amountCents: number;
  tipCents: number;
}): Promise<ApplyBillPaymentResult> {
  await ensureSchema();
  const current = await getBillPayment(input.restaurantId, input.paymentId);
  if (!current) return { error: "missing" };
  const key = lockKey(
    input.restaurantId,
    current.tableId,
    current.orderIds[0] ?? input.paymentId,
  );
  try {
    return await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
    const [row] = await tx<PaymentRow[]>`
      SELECT * FROM bill_payments
      WHERE id = ${input.paymentId} AND restaurant_id = ${input.restaurantId}
      FOR UPDATE
    `;
    if (!row) return { error: "missing" as const };
    const payment = mapPayment(row);
    if (payment.status === "paye") return { applied: false as const };
    if (
      payment.amountCents !== input.amountCents ||
      payment.tipCents !== input.tipCents ||
      (payment.sessionId != null && payment.sessionId !== input.sessionId)
    ) {
      return { error: "mismatch" as const };
    }
    if (payment.status === "expire") {
      const blocked = await allocationsConflict(tx, input.restaurantId, payment);
      if (blocked) return { error: "conflict" as const };
    }
    const updated = await tx<{ id: string }[]>`
      UPDATE bill_payments SET
        status = 'paye',
        stripe_checkout_session_id = COALESCE(stripe_checkout_session_id, ${input.sessionId}),
        stripe_payment_intent_id = ${input.paymentIntentId},
        paid_at = now(),
        updated_at = now()
      WHERE id = ${payment.id}
        AND restaurant_id = ${input.restaurantId}
        AND status IN ('en_attente', 'expire')
      RETURNING id
    `;
    if (!updated[0]) return { applied: false as const };

    const email = input.customerEmail?.toLowerCase() ?? null;
    const justPaidOrderIds: string[] = [];
    for (const orderId of payment.orderIds) {
      const food = payment.allocations
        .filter((allocation) => allocation.orderId === orderId)
        .reduce((sum, allocation) => sum + allocation.amountCents, 0);
      const tip =
        payment.tipByOrder.find((share) => share.orderId === orderId)?.tipCents ?? 0;
      const [order] = await tx<OrderRow[]>`
        SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
               paid_amount, stripe_checkout_session_id, customer_email
        FROM orders
        WHERE id = ${orderId} AND restaurant_id = ${input.restaurantId}
        FOR UPDATE
      `;
      if (!order || order.payment_status !== "en_attente") {
        throw new BillPaymentConflict();
      }
      await tx`
        UPDATE orders SET
          paid_amount = paid_amount + ${euros(food)}::numeric,
          tip = tip + ${euros(tip)}::numeric,
          customer_email = COALESCE(customer_email, ${email}),
          updated_at = now()
        WHERE id = ${orderId} AND restaurant_id = ${input.restaurantId}
      `;
      const settled = orderIsSettled(mapBillOrder(order), [
        ...((
          await tx<PaymentRow[]>`
            SELECT * FROM bill_payments
            WHERE restaurant_id = ${input.restaurantId}
              AND status = 'paye'
              AND order_ids && ${tx.array([orderId])}
          `
        ).map(mapPayment).map(toBillPaymentInput)),
      ]);
      if (settled) {
        const paid = await tx<{ id: string }[]>`
          UPDATE orders SET
            payment_status = 'paye',
            stripe_payment_intent_id = ${input.paymentIntentId},
            paid_at = now(),
            updated_at = now()
          WHERE id = ${orderId}
            AND restaurant_id = ${input.restaurantId}
            AND payment_status = 'en_attente'
          RETURNING id
        `;
        if (paid[0]) justPaidOrderIds.push(orderId);
      }
    }
    return { applied: true as const, justPaidOrderIds };
  });
  } catch (error) {
    if (error instanceof BillPaymentConflict) return { error: "conflict" };
    throw error;
  }
}

async function allocationsConflict(
  tx: TransactionSql,
  restaurantId: string,
  payment: StoredBillPayment,
): Promise<boolean> {
  if (payment.orderIds.length === 0) return false;
  const others = await tx<PaymentRow[]>`
    SELECT * FROM bill_payments
    WHERE restaurant_id = ${restaurantId}
      AND id <> ${payment.id}
      AND status IN ('en_attente', 'paye')
      AND order_ids && ${tx.array(payment.orderIds)}
    FOR UPDATE
  `;
  const orders = await tx<OrderRow[]>`
    SELECT id, reference_number, table_id, table_name, lines, payment_status, tip,
           paid_amount, stripe_checkout_session_id, customer_email
    FROM orders
    WHERE restaurant_id = ${restaurantId} AND id = ANY(${tx.array(payment.orderIds)})
    FOR UPDATE
  `;
  const byId = new Map(orders.map((order) => [order.id, order]));
  for (const allocation of payment.allocations) {
    const order = byId.get(allocation.orderId);
    if (!order || order.payment_status !== "en_attente") return true;
    const food = lineFood(order, allocation.lineIndex);
    const taken = others
      .map(mapPayment)
      .reduce(
        (sum, other) =>
          sum +
          other.allocations
            .filter(
              (item) => item.orderId === allocation.orderId && item.lineIndex === allocation.lineIndex,
            )
            .reduce((lineSum, item) => lineSum + item.amountCents, 0),
        0,
      );
    if (taken + allocation.amountCents > food) return true;
  }
  return false;
}

function lineFood(order: OrderRow, lineIndex: number): number {
  const line = order.lines[lineIndex];
  if (!line || line.unitPrice <= 0) return 0;
  return eurosToCents(line.unitPrice) * line.quantity;
}

export async function rememberOrderRefund(paymentId: string, orderId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE bill_payments
    SET refunded_order_ids = refunded_order_ids || ${sql.array([orderId])},
        updated_at = now()
    WHERE id = ${paymentId}
      AND NOT (refunded_order_ids @> ${sql.array([orderId])})
  `;
}

/** Abandonne les commandes jamais payées dont le délai de paiement est passé. */
export async function sweepAbandonedOnlineOrders(restaurantId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE orders SET payment_status = 'expire', status = 'annulee', updated_at = now()
    WHERE restaurant_id = ${restaurantId}
      AND payment_status = 'en_attente'
      AND paid_amount = 0
      AND stripe_checkout_session_id IS NULL
      AND created_at < now() - interval '35 minutes'
      AND NOT EXISTS (
        SELECT 1 FROM bill_payments
        WHERE bill_payments.restaurant_id = orders.restaurant_id
          AND bill_payments.status IN ('en_attente', 'paye')
          AND bill_payments.order_ids && ARRAY[orders.id]
      )
  `;
}

export async function claimStripeWebhookEvent(
  eventId: string,
  eventType: string,
): Promise<"process" | "duplicate" | "busy"> {
  await ensureSchema();
  return sql.begin(async (tx) => {
    const inserted = await tx<{ event_id: string }[]>`
      INSERT INTO stripe_webhook_events (event_id, event_type, status)
      VALUES (${eventId}, ${eventType}, 'processing')
      ON CONFLICT (event_id) DO NOTHING
      RETURNING event_id
    `;
    if (inserted[0]) return "process" as const;
    const [row] = await tx<{ status: string; received_at: Date }[]>`
      SELECT status, received_at FROM stripe_webhook_events
      WHERE event_id = ${eventId}
      FOR UPDATE
    `;
    if (!row || row.status === "done") return "duplicate" as const;
    const age = Date.now() - row.received_at.getTime();
    if (age < 2 * 60 * 1000) return "busy" as const;
    await tx`
      UPDATE stripe_webhook_events
      SET status = 'processing', received_at = now()
      WHERE event_id = ${eventId} AND status = 'processing'
    `;
    return "process" as const;
  });
}

export async function finishStripeWebhookEvent(eventId: string): Promise<void> {
  await ensureSchema();
  await sql`
    UPDATE stripe_webhook_events SET status = 'done' WHERE event_id = ${eventId}
  `;
}

export async function releaseStripeWebhookEvent(eventId: string): Promise<void> {
  await ensureSchema();
  await sql`
    DELETE FROM stripe_webhook_events
    WHERE event_id = ${eventId} AND status = 'processing'
  `;
}
