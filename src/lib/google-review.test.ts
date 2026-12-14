import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INVALID_REVIEW_LINK,
  customerReviewUrl,
  parseReviewInput,
  planReviewInvite,
  readFindPlace,
  reviewInviteMessage,
  writereviewUrl,
} from "./google-review";

const PLACE = "ChIJN1t_tDeuEmsRUsoyG83frY4";

describe("lien d'avis Google", () => {
  it("transforme un Place ID en lien writereview", () => {
    assert.deepEqual(parseReviewInput(`  ${PLACE}  `), {
      url: writereviewUrl(PLACE),
      placeId: PLACE,
    });
  });

  it("garde une URL d'avis collée et en retire le Place ID", () => {
    const pasted = `https://search.google.com/local/writereview?placeid=${PLACE}`;
    assert.deepEqual(parseReviewInput(pasted), { url: pasted, placeId: PLACE });
    const gpage = "https://g.page/r/Cabc123/review";
    assert.deepEqual(parseReviewInput(gpage), { url: gpage, placeId: null });
  });

  it("passe un lien http Google en https", () => {
    const parsed = parseReviewInput("http://g.page/r/Cabc123/review");
    assert.deepEqual(parsed, { url: "https://g.page/r/Cabc123/review", placeId: null });
  });

  it("construit le lien d'avis si l'URL Google contient un Place ID", () => {
    const parsed = parseReviewInput(
      `https://www.google.com/maps/place/?q=place_id:${PLACE}`,
    );
    assert.deepEqual(parsed, { url: writereviewUrl(PLACE), placeId: PLACE });
  });

  it("refuse un lien qui n'est pas un avis Google", () => {
    assert.deepEqual(parseReviewInput("https://evil.example/review"), { error: INVALID_REVIEW_LINK });
    assert.deepEqual(parseReviewInput("javascript:alert(1)"), { error: INVALID_REVIEW_LINK });
    assert.deepEqual(parseReviewInput("bonjour"), { error: INVALID_REVIEW_LINK });
    assert.deepEqual(parseReviewInput(""), { error: INVALID_REVIEW_LINK });
  });

  it("ne montre le lien au client que si la fonction est ouverte", () => {
    const stored = { googleReviewUrl: "https://g.page/r/Cabc123/review", googlePlaceId: null };
    assert.equal(customerReviewUrl({ ...stored, googleReviewsEnabled: false }), null);
    assert.equal(
      customerReviewUrl({ ...stored, googleReviewsEnabled: true }),
      "https://g.page/r/Cabc123/review",
    );
    assert.equal(
      customerReviewUrl({ googleReviewsEnabled: true, googleReviewUrl: null, googlePlaceId: PLACE }),
      writereviewUrl(PLACE),
    );
  });
});

describe("invitation après paiement", () => {
  const now = new Date("2026-12-14T20:00:00.000Z");

  it("prévoit l'envoi deux minutes plus tard", () => {
    const plan = planReviewInvite({
      isDemo: false,
      enabled: true,
      email: " Client@Example.com ",
      reviewUrl: writereviewUrl(PLACE),
      now,
    });
    assert.equal(plan.send, true);
    if (!plan.send) return;
    assert.equal(plan.email, "client@example.com");
    assert.equal(plan.sendAt.toISOString(), "2026-12-14T20:02:00.000Z");
  });

  it("n'envoie pas pour la démo, ni sans lien, ni sans email", () => {
    assert.equal(
      planReviewInvite({ isDemo: true, enabled: true, email: "a@b.fr", reviewUrl: "https://g.page/r/x/review", now }).send,
      false,
    );
    assert.deepEqual(
      planReviewInvite({ isDemo: false, enabled: false, email: "a@b.fr", reviewUrl: "https://g.page/r/x/review", now }),
      { send: false, reason: "disabled" },
    );
    assert.deepEqual(
      planReviewInvite({ isDemo: false, enabled: true, email: null, reviewUrl: "https://g.page/r/x/review", now }),
      { send: false, reason: "no-email" },
    );
    assert.deepEqual(
      planReviewInvite({ isDemo: false, enabled: true, email: "a@b.fr", reviewUrl: null, now }),
      { send: false, reason: "no-link" },
    );
    assert.deepEqual(
      planReviewInvite({ isDemo: false, enabled: true, email: "pas-un-email", reviewUrl: "https://g.page/r/x/review", now }),
      { send: false, reason: "bad-email" },
    );
  });
});

describe("email d'invitation", () => {
  it("nomme le restaurant, le bouton, et un pied de page unique", () => {
    const message = reviewInviteMessage({
      restaurantName: "Chez <Léa>",
      reviewUrl: writereviewUrl(PLACE),
      brand: "We Good Kim",
    });
    assert.match(message.subject, /Chez <Léa>/);
    assert.match(message.text, /Laisser un avis Google|avis Google/);
    assert.match(message.text, new RegExp(PLACE));
    assert.match(message.html, /Laisser un avis Google/);
    assert.match(message.html, /Chez &lt;Léa&gt;/);
    assert.equal(message.html.includes("<Léa>"), false);
    assert.match(message.html, new RegExp(`href="${writereviewUrl(PLACE).replace(/[?]/g, "\\?")}"`));
    assert.match(message.text, /une seule fois/);
    assert.match(message.html, /Aucune autre invitation/);
  });
});

describe("Find Place", () => {
  it("lit le premier Place ID et ignore une recherche vide", () => {
    assert.deepEqual(
      readFindPlace({ status: "OK", candidates: [{ place_id: PLACE, name: "Bistrot" }] }),
      { placeId: PLACE },
    );
    assert.deepEqual(readFindPlace({ status: "ZERO_RESULTS", candidates: [] }), { miss: "none" });
    assert.deepEqual(readFindPlace({ status: "OVER_QUERY_LIMIT" }), { miss: "retry" });
    assert.deepEqual(readFindPlace({ status: "OK", candidates: [{ place_id: "nope" }] }), { miss: "none" });
  });
});
