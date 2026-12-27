import type { Order, OrderStatus, PaymentStatus } from "./types";

/** Données nécessaires au service, distinctes de la commande complète. */
export type KitchenOrder = {
  id: string;
  reference: string;
  tableName: string;
  lines: {
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number | null;
    options: { choice: string; price: number | null }[];
  }[];
  note: string;
  status: OrderStatus;
  createdAt: string;
  canCancel: boolean;
  payment: { total: number; tip: number; status: PaymentStatus } | null;
};

/** Projection explicite avant tout transfert vers le navigateur, y compris les props SSR. */
export function kitchenOrder(order: Order, role: "owner" | "team"): KitchenOrder {
  const owner = role === "owner";
  const hasCapturedPayment = order.paymentStatus === "paye" || order.paidAmount > 0;
  return {
    id: order.id,
    reference: order.reference,
    tableName: order.tableName,
    lines: order.lines.map((line) => ({
      menuItemId: line.menuItemId,
      name: line.name,
      quantity: line.quantity,
      unitPrice: owner ? line.unitPrice : null,
      options: (line.options ?? []).map((option) => ({
        choice: option.choice,
        price: owner ? option.price : null,
      })),
    })),
    note: order.note,
    status: order.status,
    createdAt: order.createdAt,
    canCancel: owner || !hasCapturedPayment,
    payment: owner ? { total: order.total, tip: order.tip, status: order.paymentStatus } : null,
  };
}
