import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPrice } from "./format";
import { orderReceiptMessage } from "./order-receipt-text";
import type { Order } from "./types";

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: "cmd-1",
    restaurantId: "r1",
    reference: "12",
    tableId: "t1",
    tableName: "Table 4",
    customerEmail: "client@example.com",
    lines: [{ menuItemId: "m1", name: "Menu du jour", unitPrice: 19.9, quantity: 1 }],
    total: 19.9,
    tip: 0,
    paidAmount: 19.9,
    note: "",
    status: "recue",
    paymentStatus: "paye",
    createdAt: "2026-12-14T12:30:00.000Z",
    updatedAt: "2026-12-14T12:30:00.000Z",
    ...overrides,
  };
}

describe("reçu client", () => {
  it("affiche le pourboire et le montant réellement encaissé", () => {
    const message = orderReceiptMessage(order({ tip: 1.99 }), "Chez Léo", "https://wegood.kim/suivi");
    assert.ok(message);
    assert.match(message.text, /Dont pourboire : /);
    assert.ok(message.text.includes(formatPrice(1.99)));
    assert.ok(message.text.includes(`Payé en ligne : ${formatPrice(21.89)}`));
    assert.equal(message.text.includes(`Payé en ligne : ${formatPrice(19.9)}`), false);
  });

  it("n'ajoute pas de ligne de pourboire quand il est à zéro", () => {
    const message = orderReceiptMessage(order(), "Chez Léo", "https://wegood.kim/suivi");
    assert.ok(message);
    assert.ok(message.text.includes(`Payé en ligne : ${formatPrice(19.9)}`));
    assert.equal(message.text.toLowerCase().includes("pourboire"), false);
  });

  it("ne part pas sans adresse email", () => {
    assert.equal(orderReceiptMessage(order({ customerEmail: null }), "Chez Léo", "https://x"), null);
  });
});
