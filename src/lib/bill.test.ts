import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  billChargeDescription,
  billCheckoutLines,
  billIntegrationIdentifier,
  buildPublicBill,
  collectedTipCents,
  equalShareCents,
  guestOnlinePayment,
  orderIsSettled,
  orderTipFromPayment,
  planShare,
  refundCentsForOrder,
  resolveShareTip,
  resolveTip,
  splitTip,
  webhookClaimDecision,
  type BillOrderInput,
  type BillPaymentInput,
} from "./bill";

const NOW = 1_700_000_000_000;

function order(overrides: Partial<BillOrderInput> = {}): BillOrderInput {
  return {
    id: "cmd-1",
    reference: "012",
    tableId: "table-1",
    tableName: "Table 4",
    paymentStatus: "en_attente",
    tip: 0,
    legacyHold: false,
    lines: [
      { name: "Entrecôte", unitPrice: 18, quantity: 1 },
      { name: "Café", unitPrice: 2, quantity: 2 },
    ],
    ...overrides,
  };
}

function payment(overrides: Partial<BillPaymentInput> = {}): BillPaymentInput {
  return {
    status: "en_attente",
    amountCents: 0,
    tipCents: 0,
    allocations: [],
    tipByOrder: [],
    refundedOrderIds: [],
    sessionId: "cs_test",
    createdAtMs: NOW,
    ...overrides,
  };
}

describe("pourboire", () => {
  it("calcule 0, 5, 10 et 15 % au centime près", () => {
    assert.deepEqual(resolveTip({ tipsEnabled: true, baseCents: 1990, percent: 0, customCents: null }), {
      tipCents: 0,
    });
    assert.deepEqual(resolveTip({ tipsEnabled: true, baseCents: 1990, percent: 5, customCents: null }), {
      tipCents: 100,
    });
    assert.deepEqual(resolveTip({ tipsEnabled: true, baseCents: 1990, percent: 10, customCents: null }), {
      tipCents: 199,
    });
    assert.deepEqual(resolveTip({ tipsEnabled: true, baseCents: 199, percent: 15, customCents: null }), {
      tipCents: 30,
    });
  });

  it("accepte un montant libre et refuse un pourboire hors limites", () => {
    assert.deepEqual(resolveTip({ tipsEnabled: true, baseCents: 1000, percent: 10, customCents: 250 }), {
      tipCents: 250,
    });
    assert.equal(
      "error" in resolveTip({ tipsEnabled: true, baseCents: 1000, percent: null, customCents: 50_001 }),
      true,
    );
    assert.equal(
      "error" in resolveTip({ tipsEnabled: true, baseCents: 1000, percent: 12, customCents: null }),
      true,
    );
  });

  it("reste à zéro quand le restaurant n'a pas activé le pourboire", () => {
    assert.deepEqual(resolveTip({ tipsEnabled: false, baseCents: 1000, percent: 0, customCents: null }), {
      tipCents: 0,
    });
    assert.equal(
      "error" in resolveTip({ tipsEnabled: false, baseCents: 1000, percent: 10, customCents: null }),
      true,
    );
  });

  it("met le pourboire sur une ligne Stripe à part", () => {
    assert.deepEqual(
      billCheckoutLines({ foodName: "Addition — Table 4", amountCents: 1990, tipCents: 199 }),
      [
        { name: "Addition — Table 4", unitAmountCents: 1990 },
        { name: "Pourboire", unitAmountCents: 199 },
      ],
    );
    assert.deepEqual(
      billCheckoutLines({ foodName: "Commande", amountCents: 1000, tipCents: 0 }).map((line) => line.name),
      ["Commande"],
    );
    assert.equal(
      billCheckoutLines({ foodName: "Commande", amountCents: 1000, tipCents: -50 }).some(
        (line) => line.name === "Pourboire",
      ),
      false,
    );
    assert.equal(billChargeDescription("Addition — Table 4", 199), "Addition — Table 4 · Pourboire");
    assert.equal(billChargeDescription("Addition — Table 4", 0), "Addition — Table 4");
  });

  it("répartit le pourboire sans perdre de centime", () => {
    const shares = splitTip(
      [
        { orderId: "a", lineIndex: 0, quantity: 1, amountCents: 100 },
        { orderId: "b", lineIndex: 0, quantity: 1, amountCents: 200 },
      ],
      100,
    );
    assert.deepEqual(shares, [
      { orderId: "a", tipCents: 33 },
      { orderId: "b", tipCents: 67 },
    ]);
    assert.equal(
      shares.reduce((sum, share) => sum + share.tipCents, 0),
      100,
    );
  });
});

describe("partage de l'addition", () => {
  it("donne trois parts égales, le dernier centime sur la dernière", () => {
    const orders = [order({ lines: [{ name: "Menu", unitPrice: 10, quantity: 1 }] })];
    const first = planShare({
      orders,
      payments: [],
      request: { mode: "equal", parts: 3 },
      tipsEnabled: false,
      tipPercent: 0,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in first, false);
    if ("error" in first) return;
    assert.equal(first.amountCents, 333);

    const second = planShare({
      orders,
      payments: [payment({ amountCents: 333, allocations: first.allocations })],
      request: { mode: "equal", parts: 3 },
      tipsEnabled: false,
      tipPercent: 0,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in second, false);
    if ("error" in second) return;
    assert.equal(second.amountCents, 333);

    const third = planShare({
      orders,
      payments: [
        payment({ amountCents: 333, allocations: first.allocations }),
        payment({
          amountCents: 333,
          allocations: second.allocations,
          sessionId: "cs_2",
        }),
      ],
      request: { mode: "equal", parts: 3 },
      tipsEnabled: true,
      tipPercent: 10,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in third, false);
    if ("error" in third) return;
    assert.equal(third.amountCents, 334);
    assert.equal(third.tipCents, 33);
    assert.equal(first.amountCents + second.amountCents + third.amountCents, 1000);
  });

  it("refuse un deuxième paiement des mêmes articles", () => {
    const orders = [order({ lines: [{ name: "Entrecôte", unitPrice: 18, quantity: 1 }] })];
    const first = planShare({
      orders,
      payments: [],
      request: { mode: "items", items: [{ orderId: "cmd-1", lineIndex: 0, quantity: 1 }] },
      tipsEnabled: false,
      tipPercent: null,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in first, false);
    if ("error" in first) return;
    const second = planShare({
      orders,
      payments: [payment({ allocations: first.allocations, amountCents: first.amountCents })],
      request: { mode: "items", items: [{ orderId: "cmd-1", lineIndex: 0, quantity: 1 }] },
      tipsEnabled: false,
      tipPercent: null,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in second, true);
  });

  it("laisse payer le reste d'une ligne déjà entamée par une part", () => {
    const orders = [order({ lines: [{ name: "Bouteille", unitPrice: 30, quantity: 1 }] })];
    const part = planShare({
      orders,
      payments: [],
      request: { mode: "equal", parts: 2 },
      tipsEnabled: false,
      tipPercent: 0,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in part, false);
    if ("error" in part) return;
    assert.equal(part.amountCents, 1500);
    const items = planShare({
      orders,
      payments: [payment({ allocations: part.allocations, amountCents: 1500, status: "paye" })],
      request: { mode: "items", items: [{ orderId: "cmd-1", lineIndex: 0, quantity: 1 }] },
      tipsEnabled: false,
      tipPercent: null,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in items, true);
    const rest = planShare({
      orders,
      payments: [payment({ allocations: part.allocations, amountCents: 1500, status: "paye" })],
      request: { mode: "full" },
      tipsEnabled: false,
      tipPercent: 0,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in rest, false);
    if ("error" in rest) return;
    assert.equal(rest.amountCents, 1500);
  });

  it("ne réserve plus une session jamais ouverte", () => {
    const orders = [order({ lines: [{ name: "Café", unitPrice: 2, quantity: 1 }] })];
    const stale = payment({
      sessionId: null,
      createdAtMs: NOW - 3 * 60 * 1000,
      amountCents: 200,
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 1, amountCents: 200 }],
    });
    const again = planShare({
      orders,
      payments: [stale],
      request: { mode: "full" },
      tipsEnabled: false,
      tipPercent: 0,
      tipCustomCents: null,
      now: NOW,
    });
    assert.equal("error" in again, false);
    if ("error" in again) return;
    assert.equal(again.amountCents, 200);
  });

  it("marque la commande réglée seulement quand les centimes des plats sont couverts", () => {
    const bill = order({ lines: [{ name: "Menu", unitPrice: 10, quantity: 1 }] });
    const half = payment({
      status: "paye",
      amountCents: 500,
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 500 }],
    });
    assert.equal(orderIsSettled(bill, [half]), false);
    const rest = payment({
      status: "paye",
      amountCents: 500,
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 500 }],
    });
    assert.equal(orderIsSettled(bill, [half, rest]), true);
  });

  it("affiche le reste et la table réglée", () => {
    const open = buildPublicBill({
      tipsEnabled: false,
      orders: [order()],
      payments: [],
      now: NOW,
    });
    assert.equal(open.settled, false);
    assert.equal(open.remainingCents, 2200);
    assert.equal(open.orders[0]?.lines[1]?.selectableQuantity, 2);

    const paid = buildPublicBill({
      tipsEnabled: true,
      orders: [order({ paymentStatus: "paye", tip: 1.5 })],
      payments: [],
      now: NOW,
    });
    assert.equal(paid.settled, true);
    assert.equal(paid.remainingCents, 0);
    assert.equal(paid.tipCents, 150);
    assert.equal(paid.legacyCheckout, false);
  });
});

describe("remboursement et webhooks", () => {
  it("ne rembourse pas deux fois la même commande sur un paiement partagé", () => {
    const shared = payment({
      status: "paye",
      amountCents: 3000,
      tipCents: 300,
      allocations: [
        { orderId: "a", lineIndex: 0, quantity: 1, amountCents: 1000 },
        { orderId: "b", lineIndex: 0, quantity: 1, amountCents: 2000 },
      ],
      tipByOrder: [
        { orderId: "a", tipCents: 100 },
        { orderId: "b", tipCents: 200 },
      ],
    });
    assert.equal(refundCentsForOrder(shared, "a"), 1100);
    assert.equal(refundCentsForOrder({ ...shared, refundedOrderIds: ["a"] }, "a"), 0);
    assert.equal(refundCentsForOrder({ ...shared, refundedOrderIds: ["a"] }, "b"), 2200);
  });

  it("ignore un webhook déjà traité et reprend un traitement trop vieux", () => {
    assert.equal(webhookClaimDecision(null), "process");
    assert.equal(webhookClaimDecision({ status: "done", ageMs: 10 }), "duplicate");
    assert.equal(webhookClaimDecision({ status: "processing", ageMs: 1_000 }), "busy");
    assert.equal(webhookClaimDecision({ status: "processing", ageMs: 130_000 }), "takeover");
  });

  it("garde le même identifiant Stripe pour un même paiement", () => {
    assert.equal(billIntegrationIdentifier("paiement-1"), billIntegrationIdentifier("paiement-1"));
    assert.match(billIntegrationIdentifier("paiement-1"), /^wegoodkim_bill_[a-z]{8}$/);
  });
});

describe("relance d'une part et total des pourboires", () => {
  it("reprend le pourboire de la tentative échouée, ou celui choisi à la relance", () => {
    assert.equal(resolveShareTip({ status: "echec", storedTipCents: 137, chosen: null }), 137);
    assert.equal(
      resolveShareTip({ status: "echec", storedTipCents: 137, chosen: { tipCents: 0 } }),
      0,
    );
    assert.equal(
      resolveShareTip({ status: "echec", storedTipCents: 137, chosen: { tipCents: 200 } }),
      200,
    );
    assert.equal(
      resolveShareTip({ status: "en_attente", storedTipCents: 0, chosen: { tipCents: 273 } }),
      273,
    );
    assert.equal(resolveShareTip({ status: "en_attente", storedTipCents: 137, chosen: null }), 0);
  });

  it("reconstruit le pourboire d'une commande quand la ventilation a été perdue", () => {
    const share = payment({
      status: "paye",
      tipCents: 137,
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 1, amountCents: 2734 }],
      tipByOrder: [],
    });
    assert.equal(orderTipFromPayment(share, "cmd-1"), 137);
    assert.equal(
      orderTipFromPayment(
        {
          ...share,
          tipByOrder: [{ orderId: "cmd-1", tipCents: 137 }],
        },
        "cmd-1",
      ),
      137,
    );
  });

  it("additionne les pourboires de toutes les parts payées, y compris après une relance", () => {
    const orders = [order({ paymentStatus: "paye", tip: 2.73, lines: [{ name: "Menu", unitPrice: 82, quantity: 1 }] })];
    const payments = [
      payment({
        status: "paye",
        amountCents: 2733,
        tipCents: 273,
        allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 2733 }],
        tipByOrder: [{ orderId: "cmd-1", tipCents: 273 }],
      }),
      payment({
        status: "paye",
        amountCents: 2734,
        tipCents: 137,
        allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 2734 }],
        tipByOrder: [{ orderId: "cmd-1", tipCents: 137 }],
      }),
    ];
    assert.equal(collectedTipCents(orders, payments), 410);
    const bill = buildPublicBill({
      tipsEnabled: true,
      orders,
      payments,
      now: NOW,
    });
    assert.equal(bill.paidCents, 8200);
    assert.equal(bill.tipCents, 410);
    assert.equal(bill.orders[0]?.tipCents, 410);
  });
});

describe("démonstration", () => {
  it("n'ouvre pas le paiement en ligne, même si le drapeau a été forcé", () => {
    assert.equal(guestOnlinePayment({ isDemo: true, onlinePayment: false }), false);
    assert.equal(guestOnlinePayment({ isDemo: true, onlinePayment: true }), false);
    assert.equal(guestOnlinePayment({ isDemo: false, onlinePayment: false }), false);
    assert.equal(guestOnlinePayment({ isDemo: false, onlinePayment: true }), true);
  });

  it("refuse une part trop petite", () => {
    assert.equal("error" in equalShareCents(100, 100, 3), true);
    assert.deepEqual(equalShareCents(1000, 1000, 2), { shareCents: 500 });
  });
});
