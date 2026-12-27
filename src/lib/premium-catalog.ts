import "server-only";
import type Stripe from "stripe";
import { PAID_PLAN, PREMIUM_PLAN } from "./plans";
import { matchesPremium } from "./premium";

export const lookupKey = "wegoodkim_premium_eur_monthly_4900_v1";

// Utiliser uniquement le compte plateforme qui détient déjà le tarif Standard.
export async function provisionPremium(prices: Stripe["prices"], standardId: string) {
  const standard = await prices.retrieve(standardId);
  if (!standard.active || !standard.livemode || standard.currency !== "eur" ||
      standard.unit_amount !== PAID_PLAN.priceCents || standard.recurring?.interval !== "month" ||
      standard.recurring.interval_count !== 1) throw Error("Standard invalide");
  const existing = await prices.list({ lookup_keys: [lookupKey], limit: 1 });
  const price = existing.data[0] ?? await prices.create({
    currency: "eur", unit_amount: PREMIUM_PLAN.priceCents, tax_behavior: "exclusive",
    recurring: { interval: "month", usage_type: "licensed" },
    product_data: { name: "We Good Kim Premium" },
    lookup_key: lookupKey, metadata: { app: "wegoodkim", plan: PREMIUM_PLAN.id },
  }, { idempotencyKey: lookupKey });
  if (!price.livemode || !price.active || price.tax_behavior !== "exclusive" ||
      price.lookup_key !== lookupKey || !matchesPremium(price, price.id)) throw Error("Premium invalide");
  return price.id;
}
