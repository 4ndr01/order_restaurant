import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { signup } from "./auth";
import { createId, ensureSchema, sql } from "./db";
import { createOrder, getRestaurantBySlug, listKitchenOrders, listMenuItems } from "./repo";

const hasDatabase = Boolean(process.env.DATABASE_URL);
const prefix = `ci-kitchen-${createId().toLowerCase().replace(/[^a-z0-9]/g, "")}`;

describe("inscription atomique et historique cuisine", { skip: !hasDatabase }, () => {
  after(async () => {
    await sql`DELETE FROM restaurants WHERE slug LIKE ${prefix + '-%'}`;
    await sql.end({ timeout: 5 });
  });

  it("ne laisse pas un restaurant orphelin lors d'une inscription concurrente", async () => {
    await ensureSchema();
    const email = `${prefix}@example.com`;
    const candidates = [`${prefix}-a`, `${prefix}-b`];
    const results = await Promise.all(candidates.map((slug) => signup({
      restaurantName: "Restaurant de test", slug, email, password: "motdepasse-test",
    })));
    assert.equal(results.filter((result) => !("error" in result)).length, 1);
    const existing = (await Promise.all(candidates.map(getRestaurantBySlug))).filter(Boolean);
    assert.equal(existing.length, 1);
    const restaurant = existing[0]!;
    assert.ok((await listMenuItems(restaurant.id)).length > 0);
    const [tables] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM restaurant_tables WHERE restaurant_id = ${restaurant.id}`;
    assert.equal(tables.count, 6);
  });

  it("distingue l’URL du restaurant du compte email lors d'une inscription", async () => {
    const slug = `${prefix}-url`;
    const password = "motdepasse-test";
    const original = await signup({ restaurantName: "Restaurant de test", slug, email: `${slug}@example.com`, password });
    assert.ok(!("error" in original));
    const taken = await signup({ restaurantName: "Autre restaurant", slug, email: `${slug}-2@example.com`, password });
    assert.ok("error" in taken);
    if ("error" in taken) assert.match(taken.error, /URL de restaurant.*ce n’est pas votre email/);
  });

  it("garde les anciennes commandes actives et les archives récentes, sans mélanger les restaurants", async () => {
    const createRestaurant = async (slug: string) => {
      const result = await signup({restaurantName: "Cuisine de test", slug, email: `${slug}@example.com`, password: "motdepasse-test"});
      assert.ok(!("error" in result));
      return result.restaurant;
    };
    const restaurant = await createRestaurant(`${prefix}-c`);
    const other = await createRestaurant(`${prefix}-d`);
    const order = async (restaurantId: string) => {
      const item = (await listMenuItems(restaurantId)).find((candidate) => candidate.optionGroups.length === 0)!;
      const result = await createOrder(restaurantId, { tableId: null, note: "", lines: [{ menuItemId: item.id, quantity: 1 }] });
      assert.ok(!("error" in result));
      return result.id;
    };
    const active = await order(restaurant.id);
    const archived = await order(restaurant.id);
    const recent = await order(restaurant.id);
    const unrelated = await order(other.id);
    await sql`UPDATE orders SET created_at = now() - interval '20 days', updated_at = now() - interval '20 days' WHERE id = ${active}`;
    await sql`UPDATE orders SET status = 'servie', created_at = now() - interval '20 days', updated_at = now() - interval '20 days' WHERE id = ${archived}`;
    await sql`UPDATE orders SET status = 'servie' WHERE id = ${recent}`;
    const ids = (await listKitchenOrders(restaurant.id)).map((item) => item.id);
    assert.ok(ids.includes(active));
    assert.ok(ids.includes(recent));
    assert.ok(!ids.includes(archived));
    assert.ok(!ids.includes(unrelated));
    assert.deepEqual((await listKitchenOrders(restaurant.id, "servie")).map((item) => item.id), [recent]);
  });
});
