import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AiMenuImport from "./AiMenuImport";

test("l’import IA distingue explicitement photo et PDF du CSV et commence à l’étape de dépôt", () => {
  const html = renderToStaticMarkup(createElement(AiMenuImport, { availability: { allowed: true }, onImported: async () => {} }));
  assert.match(html, /Importer votre carte/);
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp,application\/pdf,\.pdf"/);
  assert.match(html, /aria-current="step"/);
  for (const step of ["Déposer le menu", "Vérifier le brouillon", "Confirmer l’import"]) assert.ok(html.includes(step));
  assert.match(html, /<button[^>]*disabled=""[^>]*>Analyser ma carte<\/button>/);
});

test("l’import IA bloqué affiche sa raison, sans bouton de téléversement, avec le CSV distinct", () => {
  const html = renderToStaticMarkup(createElement(AiMenuImport, { availability: { allowed: false, reason: "Confirmez votre adresse email." }, onImported: async () => {} }));
  assert.match(html, /Confirmez votre adresse email/);
  assert.ok(html.includes('href="#import-menu"'));
  assert.doesNotMatch(html, /type="file"/);
});

test("les micro-interactions ne rendent pas les étapes futures actives et ne remplacent pas les états accessibles", () => {
  const html = renderToStaticMarkup(createElement(AiMenuImport, { availability: { allowed: true }, onImported: async () => {} }));
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
  assert.equal((html.match(/motion-feedback/g) ?? []).length, 1);
  assert.match(html, /<button[^>]*class="motion-control[^>]*disabled=""[^>]*>Analyser ma carte<\/button>/);
});
