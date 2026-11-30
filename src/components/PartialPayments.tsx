"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";

/**
 * Additions déjà encaissées en partie. Elles n'apparaissent en cuisine
 * que lorsque le solde est payé. Le responsable peut rendre ce qui a été pris.
 */
export default function PartialPayments({ orders }: { orders: Order[] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const visible = orders.filter((order) => !hidden.includes(order.id));
  if (visible.length === 0) return null;

  async function refund(order: Order) {
    const amount = order.paidAmount + order.tip;
    if (
      !window.confirm(
        `Rembourser ${formatPrice(amount)} et annuler la commande n° ${order.reference} ?`,
      )
    ) {
      return;
    }
    setPending(order.id);
    setError(null);
    try {
      await api(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "annulee" }),
      });
      setHidden((current) => [...current, order.id]);
    } catch (cause) {
      setError((cause as Error).message);
    }
    setPending(null);
  }

  return (
    <section className="card-float-sm mt-8 rounded-3xl bg-surface p-5">
      <h2 className="font-bold">Paiements en cours sur une addition</h2>
      <p className="mt-1 text-sm text-muted">
        Une partie est déjà encaissée. La commande part en cuisine quand le reste est payé.
      </p>
      <ul className="mt-4 space-y-3">
        {visible.map((order) => (
          <li key={order.id} className="flex flex-wrap items-center justify-between gap-3">
            <p>
              <span className="font-semibold">
                n° {order.reference} · {order.tableName}
              </span>
              <span className="mt-0.5 block text-sm text-muted">
                {formatPrice(order.paidAmount)} encaissés sur {formatPrice(order.total)}
                {order.tip > 0 ? ` · pourboire ${formatPrice(order.tip)}` : ""}
              </span>
            </p>
            <button
              type="button"
              disabled={pending === order.id}
              onClick={() => refund(order)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              Rembourser
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  );
}
