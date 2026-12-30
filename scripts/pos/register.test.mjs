import test from "node:test";
import assert from "node:assert/strict";
import { simulator, squareSandbox, ticket } from "./register.mjs";

const sample = {
  restaurantId: "demo", tableId: "t1", tableName: "Table 1", id: "secret-order-id",
  status: "recue", paymentStatus: "non_requis", paidAmount: 0, tip: 0, total: 9.8,
  lines: [{ name: "Crêpe", quantity: 2, unitPrice: 4.9,
    options: [{ group: "Garniture", choice: "Chocolat", price: 1 }] }]
};
const t = ticket(sample);

test("A · pas de doublon après relance, supplément déjà inclus", () => {
  const pos = simulator("demo");
  assert.equal(pos.send(t), pos.send(t));
  assert.equal(pos.read("t1").amount, 980);
  assert.throws(() => pos.send({ ...t, label: "Autre table" }));
  assert.throws(() => simulator("autre").send(t));
});

test("A · rejeter les montants incohérents et les encaissements existants", () => {
  for (const change of [{ total: 10 }, { total: 9.801 }, { tip: 1 }, { paidAmount: 1 },
    { paymentStatus: "paye" }, { status: "annulee" }]) {
    assert.throws(() => ticket({ ...sample, ...change }));
  }
});

test("B · addition externe modifiée puis réglée une seule fois", () => {
  const pos = simulator("demo");
  const id = pos.open("t2", 900);
  const old = pos.read("t2");
  pos.revise(id, 1100);
  assert.throws(() => pos.settle(old, "p1"));
  const bill = pos.read("t2");
  assert.throws(() => pos.settle({ ...bill, amount: 1 }, "p1"));
  const receipt = pos.settle(bill, "p1");
  assert.equal(receipt.paid, true);
  assert.deepEqual(pos.settle(bill, "p1"), receipt);
  assert.throws(() => pos.settle(bill, "p2"));
  pos.open("t2", 1100);
  assert.throws(() => pos.settle(bill, "p3"));
});

test("B · deux notes pour une table bloquent le règlement", () => {
  const pos = simulator("demo");
  pos.open("t1", 500);
  pos.open("t1", 800);
  assert.throws(() => pos.read("t1"));
});

test("Square simulé · contrôler destination, champs, total et établissement", async () => {
  let order;
  const api = squareSandbox({ token: "fake", restaurant: "demo", location: "loc" },
    async (url, init) => {
      assert.equal(url, "https://connect.squareupsandbox.com/v2/orders" + (init.body ? "" : "/abc"));
      if (init.body) {
        assert.ok(!init.body.includes(sample.id));
        const body = JSON.parse(init.body);
        assert.equal(body.idempotency_key, t.key);
        assert.equal(body.order.line_items[0].base_price_money.amount, 490);
        order = { ...body.order, id: "abc", state: "OPEN", total_money: { amount: 980, currency: "EUR" } };
      }
      return Response.json({ order });
    });
  const id = await api.send(t);
  assert.equal((await api.verify(id, t)).amount, 980);
  order.total_money.amount++;
  await assert.rejects(api.verify(id, t));
  order.location_id = "other";
  await assert.rejects(api.verify(id, t));
});
