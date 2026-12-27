import test from "node:test";
import assert from "node:assert/strict";
import { analyticsAllowed, calendar, periodFor, summarize } from "./premium-analytics";

test("accès Premium en production et isolation du pilote de test", () => {
  const env = process.env;
  try {
    process.env = { ...env, STRIPE_PRICE_ID: "a", STRIPE_PREMIUM_PRICE_ID: "b",
      SQUARE_TEST_RESTAURANT_ID: "pilot", STRIPE_SECRET_KEY: "sk_test_example" };
    const pilot = { id: "pilot", isDemo: false, plan: "premium", priceCents: 4900,
      stripeSubscriptionStatus: "active", stripeSubscriptionId: "sub" };
    assert.ok(analyticsAllowed(pilot));
    for (const change of [{ id: "other" }, { plan: "standard" }, { isDemo: true },
      { stripeSubscriptionStatus: "canceled" }, { stripeSubscriptionId: null },
      { stripeSubscriptionStatus: "unpaid" }, { priceCents: 2900 }]) {
      assert.ok(!analyticsAllowed({ ...pilot, ...change }));
    }
    process.env.STRIPE_SECRET_KEY = "sk_live_example";
    assert.ok(analyticsAllowed({ ...pilot, id: "client" }));
    assert.ok(analyticsAllowed({ ...pilot, stripeSubscriptionStatus: "trialing" }));
    assert.ok(!analyticsAllowed({ ...pilot, plan: "standard" }));
  } finally { process.env = env; }
});

test("seules les fenêtres proposées sont acceptées", () => {
  assert.equal(periodFor("7"), 7);
  assert.equal(periodFor("90"), 90);
  assert.equal(periodFor(["7","90"]), 30);
  assert.equal(periodFor("-1"), 30);
});

test("jours complets de Paris, y compris les changements d’heure", () => {
  const dates = calendar(7, new Date("2026-03-29T22:01:00Z"));
  assert.equal(dates.length, 14);
  assert.equal(dates[0], "2026-03-16");
  assert.equal(dates[13], "2026-03-29");
  assert.equal(calendar(90, new Date("2026-10-25T22:45:00Z"))[179], "2026-10-24");
});

test("les jours vides comptent et le panier est pondéré hors pourboires", () => {
  const dates = calendar(7);
  const day = { kind: "day", label: dates[6], volume: 1, cents: 800, online: 800, tips: 35 };
  const { current, previous } = summarize([day, { ...day, label: dates[7] },
    { ...day, label: dates[13], volume: 3, cents: 5200, online: 0, tips: 0 }], dates);
  assert.equal(previous.sales, 800);
  assert.equal(current.average, 1500);
  assert.equal(current.sales, 6000);
  assert.equal(current.online, 800);
  assert.equal(current.tips, 35);
  assert.equal(current.series[1].cents, 0);
  assert.equal(summarize([], dates).current.average, null);
});

test("classements par quantité puis ventes et par fréquentation", () => {
  const row = { kind: "dish", label: "A", volume: 2, cents: 100, online: 0, tips: 0 };
  const report = summarize([row, { ...row, label: "B", cents: 300 },
    { ...row, kind: "hour", label: "18" }, { ...row, kind: "hour", label: "12", volume: 4 }], calendar(7));
  assert.equal(report.dishes[0].label, "B");
  assert.equal(report.hours[0].label, "12");
});
