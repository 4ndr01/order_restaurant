import "server-only";
import { createHash } from "node:crypto";
import { matchesPremium, type PilotPrice } from "./premium";
import type Stripe from "stripe";

export function eligible(
  subscription: Pick<Stripe.Subscription, "status" | "customer" | "livemode"> & {
    items: { data: { price: PilotPrice }[] };
  },
  customer: string,
  premium: string,
  standard: string,
) {
  const owner = subscription.customer;
  return !!customer && !!standard && !!premium && premium !== standard &&
    !subscription.livemode && subscription.status === "active" &&
    (typeof owner === "string" ? owner : owner.id) === customer &&
    subscription.items.data.length === 1 && matchesPremium(subscription.items.data[0].price, premium);
}

export type Sale = {
  id: string;
  restaurant_id: string;
  lines: { name: string; quantity: number; unitPrice: number }[];
  cents: number;
  gratuity: number;
};

export async function exportSale(
  sale: Sale, restaurant: string, location: string, token: string, send = fetch,
) {
  const { cents, gratuity } = sale;
  if (sale.restaurant_id !== restaurant || !Number.isSafeInteger(cents) || cents <= 0 ||
      !Number.isSafeInteger(gratuity) || gratuity < 0) throw Error("Vente invalide");
  const money = (amount: number) => ({ amount, currency: "EUR" });
  let sum = 0;
  const lines = sale.lines.map(line => {
    const amount = Math.round(line.unitPrice * 100);
    if (!line.name.trim() || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
        !Number.isSafeInteger(amount) || amount < 0) throw Error("Article invalide");
    sum += amount * line.quantity;
    return { name: line.name, quantity: String(line.quantity), base_price_money: money(amount) };
  });
  if (sum !== cents) throw Error("Total incohérent");

  async function post(path: string, data: object) {
    const key = createHash("sha256").update(JSON.stringify([restaurant, sale.id, path]))
      .digest("base64url");
    const response = await send("https://connect.squareupsandbox.com/v2/" + path, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json",
        "Square-Version": "2026-12-16" },
      body: JSON.stringify({ ...data, idempotency_key: key }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw Error("Square HTTP " + response.status);
    return response.json();
  }

  const { order } = await post("orders", {
    order: { location_id: location, reference_id: sale.id, line_items: lines },
  });
  if (!order?.id || order.location_id !== location || order.total_money?.currency !== "EUR" ||
      order.total_money.amount !== cents) throw Error("Commande Square incohérente");

  // Stripe a déjà encaissé. Aucun moyen de paiement client n'est transmis.
  const { payment } = await post("payments", {
    order_id: order.id, location_id: location, source_id: "EXTERNAL",
    external_details: { type: "EXTERNAL", source: "Stripe / We Good Kim" },
    amount_money: money(cents), ...(gratuity ? { tip_money: money(gratuity) } : {}),
    reference_id: sale.id,
  });
  if (!payment?.id || payment.order_id !== order.id || payment.status !== "COMPLETED" ||
      payment.total_money?.currency !== "EUR" || payment.total_money.amount !== cents + gratuity)
    throw Error("Règlement Square non confirmé");
  return { order: order.id as string, payment: payment.id as string };
}
