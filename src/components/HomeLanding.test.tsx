import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HomeLanding from "./HomeLanding";

test("la refonte conserve les titres indexables, le maillage et les données FAQ de l’accueil", () => {
  const baseline = JSON.parse(readFileSync(new URL("./fixtures/home-seo-before.json", import.meta.url), "utf8"));
  const html = renderToStaticMarkup(createElement(HomeLanding));
  const headings = [...html.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((match) => [Number(match[1]), match[2].replace(/<[^>]+>/g, "").trim()]);
  const links = new Set([...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((match) => match[1]));
  const faq = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const newHeading = [2, "Pilotez vos ventes, pas seulement vos commandes."];
  assert.equal(headings.filter(heading => heading[0] === newHeading[0] && heading[1] === newHeading[1]).length, 1);
  assert.deepEqual(headings.filter(heading => heading[1] !== newHeading[1]), baseline.headings);
  for (const link of baseline.links) assert.ok(links.has(link), `Lien indexable perdu : ${link}`);
  assert.deepEqual(faq, baseline.faq);
  assert.match(html, /Un QR code par table/);
  assert.match(html, /cuisine reçoit tout en direct/);
  assert.match(html, /sans commission/);
});

test("la vitrine conserve les contenus visibles dès le rendu, avec des classes de mouvement progressif", () => {
  const html = renderToStaticMarkup(createElement(HomeLanding));
  assert.match(html, /class="marketing-motion\b/);
  assert.match(html, /class="motion-enter\b/);
  assert.match(html, /class="motion-reveal\b/);
  assert.match(html, /class="motion-control\b/);
  assert.match(html, /<h1[^>]*>.*Vos clients commandent depuis leur table\./);
  assert.match(html, /<h2[^>]*>La commande à table en trois étapes<\/h2>/);
});

test("chaque abonnement dispose de sa propre carte tarifaire sur l’accueil", () => {
  const html = renderToStaticMarkup(createElement(HomeLanding)).replace(/\s/g, " ");
  for (const [plan, ht, ttc] of [["Standard", "29", "34,80"], ["Premium", "49", "58,80"]]) {
    const card = html.split(`<article aria-label="Abonnement ${plan}"`)[1]?.split("</article>")[0];
    assert.ok(card?.includes(`${ht} € HT/mois`));
    assert.ok(card?.includes(`${ttc} € TTC`));
    assert.ok(card?.includes('href="/signup"'));
    assert.equal(card?.includes("Caisse Square · Bientôt disponible"), plan === "Premium");
  }
});


test("la vitrine présente les analyses Premium sans inventer de résultats clients", () => {
  const html = renderToStaticMarkup(createElement(HomeLanding));
  assert.match(html, /id="analyses-premium"/);
  assert.match(html, /href="#analyses-premium"/);
  assert.match(html, /Aperçu de l’espace Analyses · données fictives/);
  for (const label of ["Ventes hors pourboires", "Panier moyen", "Article le plus vendu", "Heure de pointe", "Tester les analyses gratuitement"]) assert.ok(html.includes(label));
  assert.match(html, /Inclus pendant les 14 jours d’essai, sans carte bancaire/);
  assert.match(html, /premium-chart-line/);
});
