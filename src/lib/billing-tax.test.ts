import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { clearVatTaxRateCache, getVatTaxRateId } from "./billing";

const previous = process.env.STRIPE_TAX_RATE_ID;

type Rate = {
  id: string;
  active: boolean;
  inclusive: boolean;
  percentage: number;
  metadata: { app?: string } | null;
};

function rate(overrides: Partial<Rate> & Pick<Rate, "id">): Rate {
  return {
    active: true,
    inclusive: false,
    percentage: 20,
    metadata: { app: "wegoodkim" },
    ...overrides,
  };
}

afterEach(() => {
  clearVatTaxRateCache();
  if (previous === undefined) delete process.env.STRIPE_TAX_RATE_ID;
  else process.env.STRIPE_TAX_RATE_ID = previous;
});

describe("taux de TVA des nouveaux abonnements", { concurrency: 1 }, () => {
  it("utilise STRIPE_TAX_RATE_ID sans appeler Stripe", async () => {
    clearVatTaxRateCache();
    process.env.STRIPE_TAX_RATE_ID = "  txr_configure  ";
    let called = false;
    const id = await getVatTaxRateId({
      async list() {
        called = true;
        return { data: [], has_more: false };
      },
      async create() {
        called = true;
        return { id: "txr_cree" };
      },
    });
    assert.equal(id, "txr_configure");
    assert.equal(called, false);
  });

  it("réutilise un taux actif à 20 % exclusif marqué wegoodkim", async () => {
    clearVatTaxRateCache();
    delete process.env.STRIPE_TAX_RATE_ID;
    const lists: Array<{ inclusive?: boolean; active?: boolean; starting_after?: string }> = [];
    let created = false;
    const client = {
      async list(params: { inclusive?: boolean; active?: boolean; starting_after?: string }) {
        lists.push(params);
        if (!params.starting_after) {
          return {
            has_more: true,
            data: [
              rate({ id: "txr_autre", metadata: { app: "ailleurs" } }),
              rate({ id: "txr_inclus", inclusive: true }),
              rate({ id: "txr_10", percentage: 10 }),
              rate({ id: "txr_archive", active: false }),
            ],
          };
        }
        return { has_more: false, data: [rate({ id: "txr_tva" })] };
      },
      async create() {
        created = true;
        return { id: "txr_cree" };
      },
    };

    assert.equal(await getVatTaxRateId(client), "txr_tva");
    assert.equal(created, false);
    assert.equal(lists[0]?.active, true);
    assert.equal(lists[0]?.inclusive, false);
    assert.equal(lists[1]?.starting_after, "txr_archive");
  });

  it("crée le taux français à 20 % exclusive s'il n'existe pas, puis le garde en mémoire", async () => {
    clearVatTaxRateCache();
    delete process.env.STRIPE_TAX_RATE_ID;
    let lists = 0;
    let creates = 0;
    const client = {
      async list() {
        lists += 1;
        return { data: [], has_more: false };
      },
      async create(params: {
        display_name: string;
        percentage: number;
        inclusive: boolean;
        country?: string;
        jurisdiction?: string;
        tax_type?: string;
        metadata?: { app?: string };
      }) {
        creates += 1;
        assert.deepEqual(params, {
          display_name: "TVA",
          percentage: 20,
          inclusive: false,
          country: "FR",
          jurisdiction: "FR",
          tax_type: "vat",
          metadata: { app: "wegoodkim" },
        });
        return { id: "txr_nouveau" };
      },
    };

    assert.equal(await getVatTaxRateId(client), "txr_nouveau");
    assert.equal(await getVatTaxRateId(), "txr_nouveau");
    assert.equal(lists, 1);
    assert.equal(creates, 1);
  });

  it("laisse une variable d'environnement définie primer sur le cache", async () => {
    clearVatTaxRateCache();
    delete process.env.STRIPE_TAX_RATE_ID;
    await getVatTaxRateId({
      async list() {
        return { data: [], has_more: false };
      },
      async create() {
        return { id: "txr_cache" };
      },
    });
    process.env.STRIPE_TAX_RATE_ID = "txr_env";
    assert.equal(await getVatTaxRateId(), "txr_env");
  });

  it("réessaie la lecture si Stripe a échoué", async () => {
    clearVatTaxRateCache();
    delete process.env.STRIPE_TAX_RATE_ID;
    let calls = 0;
    const client = {
      async list() {
        calls += 1;
        if (calls === 1) throw new Error("réseau");
        return { data: [rate({ id: "txr_ok" })], has_more: false };
      },
      async create() {
        throw new Error("pas de création");
      },
    };
    await assert.rejects(() => getVatTaxRateId(client), /réseau/);
    assert.equal(await getVatTaxRateId(client), "txr_ok");
    assert.equal(calls, 2);
  });
});
