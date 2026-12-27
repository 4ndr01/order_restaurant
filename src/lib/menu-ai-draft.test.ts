import assert from "node:assert/strict";
import test from "node:test";
import { MENU_AI_MAX_ITEMS, canCommitMenuAi, parseMenuAnnotation, reviewedMenuCsv, toMenuAiDraft } from "./menu-ai-draft";
import { parseMenuCsv } from "./menu-import";

const first = { category: "Plats", name: 'Galette "maison"', description: "Fromage; salade", price: "12,50", allergen_evidence: "Lait", note: null };
const second = { category: "Desserts", name: "Tarte", description: null, price: null, allergen_evidence: null, note: "Prix illisible" };
const annotation = JSON.stringify({ items: [first, second] });

test("Mistral annotation starts an editable draft with no inferred allergens or price", () => {
  const draft = toMenuAiDraft(parseMenuAnnotation(annotation));
  assert.deepEqual(draft[0].allergens, []);
  assert.equal(draft[0].allergenEvidence, "Lait");
  assert.equal(draft[1].price, "");
  assert.equal(draft[1].description, "");
  assert.equal(reviewedMenuCsv(draft).errors[1], undefined);
  assert.ok(reviewedMenuCsv(draft).errors[2].length >= 1);
  assert.equal(canCommitMenuAi(reviewedMenuCsv(draft), reviewedMenuCsv(draft).csv, true), false);
});

test("only selected rows are previewed; global confirmation gates import, with correct CSV escaping", () => {
  const draft = toMenuAiDraft(parseMenuAnnotation(annotation));
  draft[0].allergens = ["lait"];
  draft[1].included = false;
  const reviewed = reviewedMenuCsv(draft);
  assert.equal(reviewed.fatal, null);
  assert.deepEqual(reviewed.errors, {});
  assert.equal(canCommitMenuAi(reviewed, reviewed.csv, false), false);
  assert.equal(canCommitMenuAi(reviewed, null, true), false);
  assert.equal(canCommitMenuAi(reviewed, reviewed.csv, true), true);
  const result = parseMenuCsv(reviewed.csv);
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].name, first.name);
  assert.equal(result.rows[0].description, first.description);
  assert.equal(result.rows[0].price, 12.5);
  assert.deepEqual(result.rows[0].allergens, ["lait"]);
});

test("invalid or excessive structured annotation is rejected", () => {
  assert.throws(() => parseMenuAnnotation(null));
  assert.throws(() => parseMenuAnnotation('{"items":[]}'));
  assert.throws(() => parseMenuAnnotation(JSON.stringify({ items: [{ ...first, price: 12 }] })));
  assert.throws(() => parseMenuAnnotation(JSON.stringify({ items: Array(MENU_AI_MAX_ITEMS + 1).fill(first) })));
});

test("global confirmation covers every selected dish and cannot publish changed CSV", () => {
  const draft = toMenuAiDraft(parseMenuAnnotation(annotation));
  draft[1].price = "5";
  const review = reviewedMenuCsv(draft);
  assert.equal(review.selected.length, 2);
  assert.deepEqual(review.errors, {});
  assert.equal(canCommitMenuAi(review, review.csv, false), false);
  assert.equal(canCommitMenuAi(review, review.csv, true), true);
  draft[1].allergens = ["gluten"];
  assert.equal(canCommitMenuAi(reviewedMenuCsv(draft), review.csv, true), false);
  draft[1].included = false;
  assert.equal(canCommitMenuAi(reviewedMenuCsv(draft), review.csv, true), false);
});
