import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import RestaurantOnboarding from "./RestaurantOnboarding";

function markup(availableItems: number, tableCount: number, onlinePayment: boolean) {
  return renderToStaticMarkup(createElement(RestaurantOnboarding, {
    restaurantId: "rest-id", slug: "chez-test", firstTableId: tableCount ? "table-id" : null,
    facts: { availableItems, tableCount, onlinePayment },
  }));
}

describe("rendu du guide de démarrage", () => {
  it("affiche les étapes et dirige vers les écrans réellement existants, sans forcer Stripe", () => {
    const html = markup(6, 6, false);
    for (const href of ["/r/chez-test/admin/menu", "/r/chez-test/admin/menu#import-menu", "/r/chez-test/admin/tables", "/r/chez-test/table/table-id", "/r/chez-test/admin/paiements", "/r/chez-test/admin#service", "/r/chez-test/admin/cuisine", "/r/chez-test/admin#acces-equipe", "/demo", "/r/chez-test/admin"]) {
      assert.ok(html.includes(`href="${href}"`), href);
    }
    assert.ok(html.includes("0 étape") && html.includes('aria-valuenow="0"'));
    assert.match(html, /Je commence avec le règlement en salle/);
    assert.match(html, /Continuer plus tard/);
    assert.ok(html.includes('href="#etape-menu"'));
  });
  it("n'affiche pas un lien vers une table fictive si aucune table n'existe", () => {
    const html = markup(0, 0, true);
    assert.ok(!html.includes("/r/chez-test/table/table-id"));
    assert.match(html, /Ajoutez au moins un plat/);
    assert.match(html, /Créez au moins une table/);
    assert.match(html, /Je valide le paiement en ligne/);
  });
});
