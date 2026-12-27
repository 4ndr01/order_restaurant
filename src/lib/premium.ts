import "server-only";
import { PREMIUM_PLAN } from "./plans";

export function premiumPilotEnabled(restaurantId: string): boolean {
  const premium = process.env.STRIPE_PREMIUM_PRICE_ID?.trim();
  const standard = process.env.STRIPE_PRICE_ID?.trim();
  return !!restaurantId && restaurantId === process.env.SQUARE_TEST_RESTAURANT_ID?.trim() &&
    /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY?.trim() ?? "") &&
    !!premium && !!standard && premium !== standard;
}

export function premiumAvailable(restaurantId: string): boolean {
  const id = process.env.STRIPE_PREMIUM_PRICE_ID?.trim();
  const standard = process.env.STRIPE_PRICE_ID?.trim();
  return premiumPilotEnabled(restaurantId) || (!!restaurantId && !!id && !!standard &&
    id !== standard && /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY?.trim() ?? ""));
}

export type PilotPrice = {
  id: string;
  currency: string;
  unit_amount: number | null;
  tax_behavior?: string | null;
  recurring: { interval: string; interval_count: number; usage_type: string } | null;
};

export function matchesPremium(price: PilotPrice, expectedId: string) {
  return !!expectedId && price.id === expectedId && price.currency === "eur" &&
    price.unit_amount === PREMIUM_PLAN.priceCents && price.tax_behavior !== "inclusive" &&
    price.recurring?.interval === "month" && price.recurring.interval_count === 1 &&
    price.recurring.usage_type === "licensed";
}
