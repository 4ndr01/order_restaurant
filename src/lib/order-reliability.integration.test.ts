import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { randomUUID } from "node:crypto";
import { POST } from "../app/api/r/[slug]/orders/route";
import { signup } from "./auth";
import { createId, sql } from "./db";
import { createOrder, listMenuItems, listKitchenOrders, markOrderPaid, markOrderPaymentExpired, updateOrderStatus } from "./repo";
import type { Order } from "./types";

const prefix = `ci-reliable-${createId().toLowerCase().replace(/[^a-z0-9]/g, "")}`;

describe("fiabilité des commandes et reprise", { skip: !process.env.DATABASE_URL }, () => {
  after(async () => {
    await sql`DELETE FROM restaurants WHERE slug LIKE ${prefix + '-%'}`;
    await sql.end({ timeout: 5 });
  });
  async function restaurant(suffix: string) {
    const slug = `${prefix}-${suffix}`;
    const result = await signup({ restaurantName: "Cuisine de test", slug, email: `${slug}@example.com`, password: "motdepasse-test" });
    assert.ok(!("error" in result));
    const item = (await listMenuItems(result.restaurant.id)).find(i => i.optionGroups.length === 0)!;
    return { ...result.restaurant, body: { tableId: null, note: "Sans oignons", lines: [{ menuItemId: item.id, quantity: 1 }] } };
  }
  it("rejoue deux envois concurrents et une réponse perdue sans doublon", async () => {
    const r = await restaurant("retry");
    const key = randomUUID();
    const url = `http://localhost/api/r/${r.slug}/orders`;
    const post = (body: unknown, requestKey = key) => POST(new Request(url, {method: "POST", headers: { "content-type": "application/json", "idempotency-key": requestKey, "x-forwarded-for": "203.0.113.61" }, body: JSON.stringify(body)}), {params: Promise.resolve({slug:r.slug})});
    const results = await Promise.all([post(r.body), post(r.body)]);
    assert.deepEqual(results.map(x => x.status).sort(), [200, 201]);
    const first = await results[0].json() as Order;
    const second = await results[1].json() as Order;
    assert.equal(first.id, second.id);
    assert.equal((await listKitchenOrders(r.id)).length, 1);
    assert.equal((await post({...r.body,note:"Autre note"})).status,409);
    await sql`UPDATE restaurants SET orders_paused = true WHERE id = ${r.id}`;
    const retried = await post(r.body);
    assert.equal(retried.status,200);
    assert.equal((await retried.json()).id, first.id);
    assert.equal((await post(r.body,randomUUID())).status,403);
    assert.equal((await listKitchenOrders(r.id)).length,1);
  });
  it("isole les tentatives par restaurant, autorise deux commandes distinctes et préserve le statut", async () => {
    const r = await restaurant("concurrent");
    const other = await restaurant("other");
    const key = randomUUID();
    const result = await Promise.all([createOrder(r.id,{...r.body,requestKey:key}),createOrder(other.id,{...other.body,requestKey:key}),createOrder(r.id,{...r.body,requestKey:randomUUID()})]);
    assert.ok(result.every(x => !("error" in x)));
    const [order, unrelated, next] = result as Order[];
    assert.notEqual(order.id, unrelated.id);
    assert.notEqual(order.reference, next.reference);
    const preparing = await updateOrderStatus(r.id,order.id,"en_preparation","recue");
    assert.equal(preparing?.status,"en_preparation");
    const ready = await updateOrderStatus(r.id,order.id,"prete","en_preparation");
    assert.equal(ready?.status,"prete");
    assert.equal(await updateOrderStatus(r.id,order.id,"en_preparation","recue"),null);
    assert.equal((await listKitchenOrders(r.id)).find(x => x.id===order.id)?.status,"prete");
  });
  it("ne montre pas une commande en cuisine avant le paiement, et ne la montre qu'une fois après confirmation", async () => {
    const r = await restaurant("payment");
    const paid = await createOrder(r.id,{...r.body,paymentRequired:true,requestKey:randomUUID()});
    const abandoned = await createOrder(r.id,{...r.body,paymentRequired:true,requestKey:randomUUID()});
    assert.ok(!("error" in paid) && !("error" in abandoned));
    assert.equal((await listKitchenOrders(r.id)).length,0);
    assert.equal(await updateOrderStatus(r.id,paid.id,"en_preparation","recue"),null);
    await markOrderPaymentExpired(r.id,abandoned.id);
    const confirmations = await Promise.all([markOrderPaid(r.id,paid.id,{paymentIntentId:"pi_local_only",customerEmail:null}),markOrderPaid(r.id,paid.id,{paymentIntentId:"pi_local_only",customerEmail:null})]);
    assert.equal(confirmations.filter(Boolean).length,1);
    const kitchen = await listKitchenOrders(r.id);
    assert.deepEqual(kitchen.map(x=>x.id),[paid.id]);
    assert.equal(kitchen[0]?.paymentStatus,"paye");
  });
});
