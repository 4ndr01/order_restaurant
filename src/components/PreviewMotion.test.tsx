import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { KitchenMockup, ProductOverviewMockup } from "./HomeMockups";
import PremiumShowcase from "./PremiumShowcase";

test("l’aperçu téléphone et cuisine est déjà complet en rendu serveur", () => {
  const html = renderToStaticMarkup(<ProductOverviewMockup />);
  assert.match(html, /Exemple d.interface · données fictives/);
  assert.match(html, /Commande envoyée/);
  assert.match(html, /preview-new-order/);
  assert.match(html, /preview-order-sent/);
  assert.match(html, /Rejouer l’aperçu/);
  assert.match(html, /type="button"/);
  assert.doesNotMatch(html, /data-preview-playing=/);
});

test("l’illustration cuisine garde son ticket complet avant animation", () => {
  const html = renderToStaticMarkup(<KitchenMockup />);
  assert.match(html, /preview-kitchen-ticket/);
  assert.match(html, /PAYÉ EN LIGNE/);
  assert.doesNotMatch(html, /data-preview-playing=/);
});

test("le graphique Premium est présent avant toute animation et marqué fictif", () => {
  const html = renderToStaticMarkup(<PremiumShowcase />);
  assert.match(html, /preview-chart-line/);
  assert.match(html, /3 420 €/);
  assert.match(html, /données fictives/);
  assert.match(html, /Rejouer l’aperçu/);
  assert.doesNotMatch(html, /data-preview-playing=/);
});
