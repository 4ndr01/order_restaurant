import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { availableCents, openLines, unpaidCents, type BillOrderInput, type BillPaymentInput } from "./bill";
import {
  groupSharesForDashboard,
  partitionFloorShares,
  planSplitShares,
  publicSplitShares,
  shareStatusLabel,
  splitCustomAmounts,
  splitEqualAmounts,
  type ShareView,
} from "./bill-split";

const NOW = 1_700_000_000_000;

function order(totalEuros: number, id = "cmd-1"): BillOrderInput {
  return {
    id,
    reference: "012",
    tableId: "table-1",
    tableName: "Table 4",
    paymentStatus: "en_attente",
    tip: 0,
    legacyHold: false,
    lines: [{ name: "Menu", unitPrice: totalEuros, quantity: 1 }],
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

describe("parts annoncées", () => {
  it("met le reste de l'arrondi sur la dernière part égale", () => {
    assert.deepEqual(splitEqualAmounts(1000, 3), { amounts: [333, 333, 334] });
    assert.deepEqual(splitEqualAmounts(1001, 3), { amounts: [333, 333, 335] });
    assert.deepEqual(splitEqualAmounts(151, 2), { amounts: [75, 76] });
    for (const total of [100, 101, 999, 1000, 2500, 3333]) {
      for (const parts of [2, 3, 4, 7]) {
        const split = splitEqualAmounts(total, parts);
        if ("error" in split) continue;
        assert.equal(
          split.amounts.reduce((sum, amount) => sum + amount, 0),
          total,
        );
        assert.equal(split.amounts.at(-1)! >= split.amounts[0], true);
      }
    }
  });

  it("refuse une part égale sous 0,50 €", () => {
    assert.equal("error" in splitEqualAmounts(100, 3), true);
    assert.equal("error" in splitEqualAmounts(1000, 1), true);
    assert.equal("error" in splitEqualAmounts(0, 2), true);
  });

  it("donne le reste au dernier montant libre", () => {
    assert.deepEqual(splitCustomAmounts(3001, [1000, 1000]), { amounts: [1000, 1000, 1001] });
    assert.deepEqual(splitCustomAmounts(2200, [500]), { amounts: [500, 1700] });
    assert.equal("error" in splitCustomAmounts(1000, [600, 500]), true);
    assert.equal("error" in splitCustomAmounts(1000, [40]), true);
    assert.equal("error" in splitCustomAmounts(1000, [980]), true);
  });

  it("couvre l'addition sans que deux parts prennent les mêmes centimes", () => {
    const orders = [
      order(18),
      {
        ...order(4, "cmd-2"),
        reference: "013",
        lines: [{ name: "Café", unitPrice: 2, quantity: 2 }],
      },
    ];
    const plan = planSplitShares({
      orders,
      payments: [],
      request: { mode: "equal", parts: 3 },
      now: NOW,
    });
    assert.equal("error" in plan, false);
    if ("error" in plan) return;
    assert.deepEqual(
      plan.shares.map((share) => share.amountCents),
      [733, 733, 734],
    );
    const seen = new Map<string, number>();
    for (const share of plan.shares) {
      for (const allocation of share.allocations) {
        const key = `${allocation.orderId}:${allocation.lineIndex}`;
        seen.set(key, (seen.get(key) ?? 0) + allocation.amountCents);
      }
    }
    assert.equal([...seen.values()].reduce((sum, cents) => sum + cents, 0), 2200);
    assert.equal(seen.get("cmd-1:0"), 1800);
    assert.equal(seen.get("cmd-2:0"), 400);
  });

  it("laisse une part échouée réserver son montant", () => {
    const orders = [order(10)];
    const failed = payment({
      status: "echec",
      sessionId: "cs_dead",
      amountCents: 500,
      splitGroupId: "groupe-1",
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 500 }],
    });
    const lines = openLines(orders, [failed], NOW);
    assert.equal(availableCents(lines), 500);
    assert.equal(unpaidCents(lines), 1000);
    const again = planSplitShares({
      orders,
      payments: [failed],
      request: { mode: "equal", parts: 2 },
      now: NOW,
    });
    assert.equal("error" in again, false);
    if ("error" in again) return;
    assert.deepEqual(
      again.shares.map((share) => share.amountCents),
      [250, 250],
    );
  });

  it("garde une part annoncée même sans page Stripe", () => {
    const orders = [order(10)];
    const held = payment({
      status: "en_attente",
      sessionId: null,
      createdAtMs: NOW - 10 * 60 * 1000,
      amountCents: 1000,
      splitGroupId: "groupe-1",
      allocations: [{ orderId: "cmd-1", lineIndex: 0, quantity: 0, amountCents: 1000 }],
    });
    assert.equal(availableCents(openLines(orders, [held], NOW)), 0);
    const blocked = planSplitShares({
      orders,
      payments: [held],
      request: { mode: "equal", parts: 2 },
      now: NOW,
    });
    assert.equal("error" in blocked, true);
  });
});

describe("récapitulatif des parts", () => {
  function view(overrides: Partial<ShareView>): ShareView {
    return {
      id: "p1",
      amountCents: 500,
      tipCents: 0,
      status: "en_attente",
      shareKind: "equal",
      equalParts: 2,
      shareIndex: 0,
      splitGroupId: "groupe-1",
      tableName: "Table 4",
      ...overrides,
    };
  }

  it("n'affiche que les parts d'un partage encore ouvertes", () => {
    const shares = publicSplitShares([
      view({ id: "a", shareIndex: 1, status: "paye", amountCents: 501 }),
      view({ id: "b", shareIndex: 0, status: "echec" }),
      view({ id: "c", splitGroupId: null, shareKind: "full" }),
      view({ id: "d", status: "expire", shareIndex: 2 }),
    ]);
    assert.deepEqual(
      shares.map((share) => share.id),
      ["b", "a"],
    );
    assert.equal(shares[1]?.status, "paye");
  });

  it("groupe les parts d'une table pour la salle", () => {
    const groups = groupSharesForDashboard([
      view({ id: "a", shareIndex: 1, status: "paye" }),
      view({ id: "b", shareIndex: 0, status: "en_attente" }),
      view({
        id: "c",
        splitGroupId: null,
        shareKind: "items",
        shareIndex: null,
        equalParts: null,
        status: "echec",
        tableName: "Comptoir",
      }),
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0]?.tableName, "Table 4");
    assert.deepEqual(
      groups[0]?.shares.map((share) => share.status),
      ["en_attente", "paye"],
    );
    assert.equal(groups[1]?.tableName, "Comptoir");
    assert.equal(groups[1]?.shares[0]?.status, "echec");
  });

  it("garde les parts d'une table ouverte et range les tables réglées dans l'historique", () => {
    const openShare = { status: "paye", orderIds: ["cmd-1"] };
    const waitingShare = { status: "en_attente", orderIds: ["cmd-1"] };
    const failedShare = { status: "echec", orderIds: ["cmd-1"] };
    const settled = { status: "paye", orderIds: ["cmd-2"] };
    const dropped = { status: "expire", orderIds: ["cmd-2"] };
    const floor = partitionFloorShares(
      [openShare, waitingShare, failedShare, settled, dropped],
      new Set(["cmd-1"]),
    );
    assert.deepEqual(floor.open.map((share) => share.status), ["paye", "en_attente", "echec"]);
    assert.deepEqual(floor.history.map((share) => share.status), ["paye"]);
    assert.equal(shareStatusLabel("paye"), "payée");
    assert.equal(shareStatusLabel("en_attente"), "en attente");
    assert.equal(shareStatusLabel("echec"), "échec");
    assert.equal(shareStatusLabel("echec", "en"), "Failed");
    assert.equal(shareStatusLabel("paye", "es"), "Pagada");
    assert.equal(shareStatusLabel("en_attente", "de"), "Offen");
  });
});
