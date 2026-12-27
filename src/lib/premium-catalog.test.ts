import test from "node:test";
import assert from "node:assert/strict";
import { provisionPremium, lookupKey } from "./premium-catalog";

test("le catalogue réutilise le prix mensuel hors taxe sans modifier Standard", async () => {
  const standard = { active: true, livemode: true, currency: "eur", unit_amount: 2900,
    recurring: { interval: "month", interval_count: 1, usage_type: "licensed" } };
  const premium = { ...standard, unit_amount: 4900, id: "price_premium",
    tax_behavior: "exclusive", lookup_key: lookupKey };
  let created = 0;
  const prices = {
    retrieve: async () => standard,
    list: async () => ({ data: created ? [premium] : [] }),
    create: async (input: typeof premium) => {
      assert.equal(input.tax_behavior, "exclusive");
      assert.equal(input.unit_amount, 4900);
      assert.equal(input.lookup_key, lookupKey);
      created++;
      return premium;
    },
  } as unknown as Parameters<typeof provisionPremium>[0];
  assert.equal(await provisionPremium(prices, "standard"), premium.id);
  assert.equal(await provisionPremium(prices, "standard"), premium.id);
  assert.equal(created, 1);
  premium.unit_amount = 5000;
  await assert.rejects(provisionPremium(prices, "standard"), /Premium invalide/);
  standard.livemode = false;
  await assert.rejects(provisionPremium(prices, "standard"), /Standard invalide/);
  assert.equal(created, 1);
});
