import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kitchenOrder } from "./kitchen-order";
import type { Order } from "./types";

const order: Order = {
  id: "order-id", restaurantId: "restaurant-id", reference: "001", tableId: "table-id",
  tableName: "Table 4", customerEmail: "client@example.com",
  lines: [{ menuItemId: "item-id", name: "Entrecôte", unitPrice: 24.9, quantity: 2,
    options: [{ group: "Suppléments", choice: "Sauce", price: 2.9 }] }],
  total: 49.8, tip: 5, paidAmount: 49.8, note: "Sans oignons", status: "recue",
  paymentStatus: "paye", createdAt: "2026-12-27T12:00:00Z", updatedAt: "2026-12-27T12:00:00Z",
};

describe("projection des commandes cuisine", () => {
  it("ne transmet ni coordonnées ni montants ni statut de paiement à l'équipe", () => {
    const result = kitchenOrder(order, "team");
    assert.deepEqual(result, {
      id: "order-id", reference: "001", tableName: "Table 4",
      lines: [{ menuItemId: "item-id", name: "Entrecôte", quantity: 2, unitPrice: null,
        options: [{ choice: "Sauce", price: null }] }],
      note: "Sans oignons", status: "recue", createdAt: order.createdAt, canCancel: false, payment: null,
    });
    const serialized = JSON.stringify(result);
    for (const hidden of ["client@example.com", "24.9", "2.9", "49.8", "paye", "paidAmount"]) {
      assert.equal(serialized.includes(hidden), false, hidden);
    }
  });
  it("préserve les montants pour le responsable sans transmettre l'email", () => {
    const result = kitchenOrder(order, "owner");
    assert.deepEqual(result.payment, { total: 49.8, tip: 5, status: "paye" });
    assert.equal(result.lines[0].unitPrice, 24.9);
    assert.equal(result.lines[0].options[0].price, 2.9);
    assert.equal(result.canCancel, true);
    assert.equal("customerEmail" in result, false);
  });
  it("autorise l'annulation en salle, mais pas un paiement partiellement encaissé", () => {
    assert.equal(kitchenOrder({ ...order, paymentStatus: "non_requis", paidAmount: 0 }, "team").canCancel, true);
    assert.equal(kitchenOrder({ ...order, paymentStatus: "en_attente", paidAmount: 10 }, "team").canCancel, false);
  });
});
