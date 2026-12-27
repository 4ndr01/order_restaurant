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
  assert.deepEqual(headings, baseline.headings);
  for (const link of baseline.links) assert.ok(links.has(link), `Lien indexable perdu : ${link}`);
  assert.deepEqual(faq, baseline.faq);
  assert.match(html, /Un QR code par table/);
  assert.match(html, /cuisine reçoit tout en direct/);
  assert.match(html, /sans commission/);
});
