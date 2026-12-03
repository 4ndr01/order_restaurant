import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DATABASE,
  HOST,
  LEGAL,
  PUBLISHER_PENDING,
  isPlaceholder,
  knownLegal,
} from "./legal";

const IDENTITY_FIELDS = [
  "companyName",
  "legalForm",
  "capital",
  "address",
  "registration",
  "vatNumber",
  "publicationDirector",
  "phone",
] as const;

describe("mentions provisoires", () => {
  it("ne publie que le site et l'email, sans crochets ni adresse inventée", () => {
    assert.equal(LEGAL.website, "https://wegood.kim");
    assert.equal(LEGAL.contactEmail, "contact@wegood.kim");
    assert.equal(knownLegal(LEGAL.contactEmail), "contact@wegood.kim");

    for (const field of IDENTITY_FIELDS) {
      assert.equal(LEGAL[field], "", field);
      assert.equal(knownLegal(LEGAL[field]), null, field);
    }

    for (const value of Object.values(LEGAL)) {
      assert.equal(value.includes("["), false, value);
      assert.equal(value.includes("]"), false, value);
    }
    assert.equal(PUBLISHER_PENDING.includes("["), false);
    assert.match(PUBLISHER_PENDING, /en cours d'immatriculation/);
  });

  it("laisse un champ rempli s'afficher, et masque un crochet ou une valeur vide", () => {
    assert.equal(isPlaceholder(""), true);
    assert.equal(isPlaceholder("[Raison sociale]"), true);
    assert.equal(isPlaceholder("  [SIRET]"), true);
    assert.equal(isPlaceholder("contact@wegood.kim"), false);
    assert.equal(knownLegal("  SAS Example  "), "SAS Example");
    assert.equal(knownLegal("[Adresse]"), null);
  });

  it("situe l'application et la base dans l'Union européenne, sans adresse personnelle", () => {
    assert.match(HOST.region, /Francfort/);
    assert.match(HOST.region, /Union européenne/);
    assert.match(DATABASE.region, /eu-central-1/);
    assert.match(HOST.address, /San Francisco/);
    assert.equal(LEGAL.address, "");
  });
});
