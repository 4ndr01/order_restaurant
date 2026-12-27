import test from "node:test";
import assert from "node:assert/strict";
import { eligible, exportSale } from "./premium-square";
import { POST } from "../app/api/cron/square/route";

import { matchesPremium, premiumPilotEnabled } from "./premium";
import { PREMIUM_PLAN, PAID_PLAN, vatIncludedCents } from "./plans";
import { openSubscriptionCheckout } from "./billing";
import type { Restaurant } from "./types";

const price = { id: "premium", unit_amount: 4900, currency: "eur",
  recurring: { interval: "month", interval_count: 1, usage_type: "licensed" } };
const sub = { customer: "cus", status: "active" as const, livemode: false,
  items: { data: [{ price }] } };
const sale = { restaurant_id: "r", id: "123", cents: 850, gratuity: 100,
  lines: [{ name: "Café", unitPrice: 4.25, quantity: 2 }] };

test("seul un abonnement Premium actif du bon client test est éligible", () => {
  assert.ok(eligible(sub, "cus", "premium", "standard"));
  assert.ok(!eligible(sub, "cus", "other", "standard"));
  assert.ok(!eligible(sub, "cus", "premium", "premium"));
  assert.ok(!eligible(sub, "other", "premium", "standard"));
  assert.ok(!eligible({ ...sub, livemode: true }, "cus", "premium", "standard"));
  for (const status of ["trialing", "past_due", "canceled", "paused"] as const)
    assert.ok(!eligible({ ...sub, status }, "cus", "premium", "standard"));
});

test("cron fermé sans authentification", async () => {
  assert.equal((await POST(new Request("https://example.org"))).status, 401);
});

test("aucun envoi inter-restaurant ou avec un total erroné", async () => {
  let calls = 0;
  const send = async () => { calls++; return Response.json({}); };
  await assert.rejects(exportSale(sale, "other", "loc", "token", send));
  await assert.rejects(exportSale({ ...sale, cents: 849 }, "r", "loc", "token", send));
  assert.equal(calls, 0);
});

test("reprise après coupure avec les mêmes clés et paiement externe, pourboire séparé", async () => {
  const keys: string[] = [];
  const send: typeof fetch = async (url, init) => {
    const data = JSON.parse(String(init?.body));
    keys.push(data.idempotency_key);
    assert.equal(new URL(String(url)).host, "connect.squareupsandbox.com");
    if (data.order) {
      assert.equal(data.order.line_items[0].base_price_money.amount, 425);
      return Response.json({ order: { id: "o", location_id: "loc",
        total_money: { amount: 850, currency: "EUR" } } });
    }
    assert.equal(data.source_id, "EXTERNAL");
    assert.equal(data.amount_money.amount, 850);
    assert.equal(data.tip_money.amount, 100);
    if (keys.length === 2) throw Error("coupure");
    return Response.json({ payment: { id: "p", order_id: "o", status: "COMPLETED",
      total_money: { amount: 950, currency: "EUR" } } });
  };
  await assert.rejects(exportSale(sale, "r", "loc", "token", send), /coupure/);
  assert.deepEqual(await exportSale(sale, "r", "loc", "token", send), { order: "o", payment: "p" });
  assert.deepEqual(keys.slice(0, 2), keys.slice(2));
  assert.notEqual(keys[0], keys[1]);
});

test("un écart côté Square interrompt la vente avant le règlement", async () => {
  let calls = 0;
  await assert.rejects(exportSale(sale, "r", "loc", "token", async () => {
    calls++;
    return Response.json({ order: { id: "o", location_id: "loc",
      total_money: { amount: 900, currency: "EUR" } } });
  }));
  assert.equal(calls, 1);
});

test("49 € HT mensuels, TVA en sus, sans modifier Standard", () => {
  assert.equal(PAID_PLAN.priceCents, 2900);
  assert.equal(PREMIUM_PLAN.priceCents, 4900);
  assert.equal(vatIncludedCents(PREMIUM_PLAN.priceCents), 5880);
  assert.ok(matchesPremium(price, "premium"));
  for (const change of [{ unit_amount: 2900 }, { currency: "usd" }, { tax_behavior: "inclusive" },
    { recurring: null }, { recurring: { ...price.recurring, interval: "year" } }]) {
    assert.ok(!matchesPremium({ ...price, ...change }, "premium"));
  }
});

test("aucun Checkout Premium réel ou hors pilote, même en appel direct", async () => {
  const previous = process.env;
  try {
    process.env = { ...previous, STRIPE_PRICE_ID: "standard", STRIPE_PREMIUM_PRICE_ID: "premium",
      SQUARE_TEST_RESTAURANT_ID: "pilot", STRIPE_SECRET_KEY: "sk_test_example" };
    const checkout = (id: string) => openSubscriptionCheckout({ id } as Restaurant,
      null, "https://example.org", "premium");
    assert.ok(premiumPilotEnabled("pilot"));
    await assert.rejects(checkout("other"), /réservé au pilote/);
    process.env.STRIPE_SECRET_KEY = "sk_live_example";
    await assert.rejects(checkout("pilot"), /réservé au pilote/);
    process.env.STRIPE_SECRET_KEY = "sk_test_example";
    process.env.STRIPE_PREMIUM_PRICE_ID = "standard";
    await assert.rejects(checkout("pilot"), /réservé au pilote/);
  } finally {
    process.env = previous;
  }
});
