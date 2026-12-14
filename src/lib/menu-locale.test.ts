import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allergenLabels } from "./allergens";
import { MENU_CSV_TEMPLATE, menuCsvReady, parseMenuCsv } from "./menu-import";
import {
  displayBillError,
  localizedCategory,
  localizedDish,
  localeFromAcceptLanguage,
  MENU_COPY,
  normalizeItemTranslations,
  resolveMenuLocale,
} from "./menu-locale";
import { verificationMessage } from "./verification-email";

describe("langue de la carte", () => {
  it("retombe sur le français sans traduction", () => {
    const item = {
      name: "Soupe",
      description: "Gratinée",
      translations: normalizeItemTranslations({
        en: { name: "Onion soup", description: "" },
        es: { name: "  ", description: "  " },
        de: { name: "Zwiebelsuppe", description: "Überbacken" },
      }),
    };
    assert.deepEqual(localizedDish(item, "fr"), { name: "Soupe", description: "Gratinée" });
    assert.deepEqual(localizedDish(item, "en"), { name: "Onion soup", description: "Gratinée" });
    assert.deepEqual(localizedDish(item, "es"), { name: "Soupe", description: "Gratinée" });
    assert.deepEqual(localizedDish(item, "de"), { name: "Zwiebelsuppe", description: "Überbacken" });
  });

  it("retombe sur le nom français de la catégorie", () => {
    assert.equal(localizedCategory({ name: "Entrées", translations: {} }, "en"), "Entrées");
    assert.equal(
      localizedCategory({ name: "Entrées", translations: { en: { name: "Starters" } } }, "en"),
      "Starters",
    );
  });

  it("ignore une langue inconnue et coupe les textes trop longs", () => {
    const translations = normalizeItemTranslations({
      en: { name: "x".repeat(200), description: "y".repeat(400) },
      it: { name: "Zuppa" },
    });
    assert.equal(translations.en?.name.length, 80);
    assert.equal(translations.en?.description.length, 200);
    assert.equal("it" in translations, false);
  });

  it("choisit la langue dans l'ordre adresse, cookie, navigateur, puis le restaurant", () => {
    assert.equal(resolveMenuLocale({ query: "es", cookie: "en", acceptLanguage: "de" }), "es");
    assert.equal(resolveMenuLocale({ query: "xx", cookie: "de" }), "de");
    assert.equal(localeFromAcceptLanguage("fr-FR,fr;q=0.9,en;q=0.8"), "fr");
    assert.equal(localeFromAcceptLanguage("en-US,en;q=0.9"), "en");
    assert.equal(localeFromAcceptLanguage("es-ES,es;q=0.9"), "es");
    assert.equal(resolveMenuLocale({ acceptLanguage: "en-US,en;q=0.9" }), "en");
    // Italien en tête, anglais seulement en repli : pas une préférence claire.
    assert.equal(localeFromAcceptLanguage("it;q=1, en;q=0.8, fr;q=0.5"), null);
    assert.equal(resolveMenuLocale({ acceptLanguage: "it;q=1, en;q=0.8, fr;q=0.5" }), "fr");
    assert.equal(resolveMenuLocale({ acceptLanguage: "*" }), "fr");
    assert.equal(resolveMenuLocale({}), "fr");
    assert.equal(resolveMenuLocale({ restaurantLocale: "fr", acceptLanguage: "*" }), "fr");
  });

  it("nomme les statuts de part en français : payée, en attente, échec", () => {
    assert.equal(MENU_COPY.fr.sharePaid, "payée");
    assert.equal(MENU_COPY.fr.sharePending, "en attente");
    assert.equal(MENU_COPY.fr.shareFailed, "échec");
    assert.equal(MENU_COPY.en.sharePaid, "Paid");
    assert.equal(MENU_COPY.en.sharePending, "Pending");
    assert.equal(MENU_COPY.en.shareFailed, "Failed");
    assert.equal(MENU_COPY.fr.billWithTable, "Addition · {table}");
    assert.equal(MENU_COPY.fr.payEqual, "Parts égales");
    assert.notEqual(MENU_COPY.es.shareFailed, MENU_COPY.en.shareFailed);
    assert.notEqual(MENU_COPY.de.splitTitle, MENU_COPY.en.splitTitle);
  });

  it("traduit le pourboire, le partage et le reste à payer", () => {
    assert.equal(MENU_COPY.en.remainingToPay, "Left to pay");
    assert.equal(MENU_COPY.fr.noTip, "Sans pourboire");
    assert.equal(MENU_COPY.en.noTip, "No tip");
    assert.equal(MENU_COPY.es.noTip, "Sin propina");
    assert.equal(MENU_COPY.de.noTip, "Kein Trinkgeld");
    assert.equal(MENU_COPY.es.tipLabel, "Propina");
    assert.equal(MENU_COPY.de.payEqual, "Gleiche Teile");
    assert.equal(
      displayBillError("Indiquez un pourboire entre 0 € et 500 €.", "en"),
      MENU_COPY.en.tipRange,
    );
    assert.equal(displayBillError("Cette addition est déjà réglée.", "fr"), MENU_COPY.fr.billAlreadySettled);
  });

  it("a les mêmes textes d'interface dans chaque langue", () => {
    const keys = Object.keys(MENU_COPY.fr).sort();
    for (const locale of ["en", "es", "de"] as const) {
      assert.deepEqual(Object.keys(MENU_COPY[locale]).sort(), keys);
      assert.equal(MENU_COPY[locale].days.length, 7);
    }
  });
});

describe("libellés d'allergènes", () => {
  it("traduit les 14 allergènes et garde le français par défaut", () => {
    assert.deepEqual(allergenLabels(["lait", "fruits_a_coque"]), ["Lait", "Fruits à coque"]);
    assert.deepEqual(allergenLabels(["lait", "oeufs"], "en"), ["Milk", "Eggs"]);
    assert.deepEqual(allergenLabels(["celeri"], "es"), ["Apio"]);
    assert.deepEqual(allergenLabels(["mollusques"], "de"), ["Weichtiere"]);
    assert.deepEqual(allergenLabels(["inconnu"], "en"), []);
  });
});

describe("import CSV", () => {
  it("lit le modèle, y compris un prix à virgule et des libellés français", () => {
    const parsed = parseMenuCsv(MENU_CSV_TEMPLATE);
    assert.equal(parsed.fatal, null);
    assert.equal(parsed.rows.length, 3);
    assert.equal(menuCsvReady(parsed.rows), true);
    assert.equal(parsed.rows[0].category, "Entrées");
    assert.equal(parsed.rows[0].price, 8.5);
    assert.deepEqual(parsed.rows[0].allergens, ["gluten", "lait"]);
    assert.equal(parsed.rows[2].description, "Citron, meringue");
    assert.deepEqual(parsed.rows[2].allergens, ["oeufs", "lait"]);
  });

  it("accepte le point-virgule d'Excel et les noms anglais", () => {
    const parsed = parseMenuCsv(
      "categorie;nom;description;prix;allergenes\nStarters;Soup;Onion;8,50;gluten,milk\n",
    );
    assert.equal(parsed.fatal, null);
    assert.equal(parsed.rows[0].price, 8.5);
    assert.deepEqual(parsed.rows[0].allergens, ["gluten", "lait"]);
  });

  it("signale un prix, un allergène ou un nom manquant sans rien inventer", () => {
    const parsed = parseMenuCsv(
      "categorie,nom,description,prix,allergenes\n,Plat,,abc,ketchup\nEntrées,Soupe,,4,lait\n",
    );
    assert.equal(parsed.fatal, null);
    assert.equal(menuCsvReady(parsed.rows), false);
    assert.ok(parsed.rows[0].errors.some((error) => error.includes("catégorie")));
    assert.ok(parsed.rows[0].errors.some((error) => error.includes("Prix")));
    assert.ok(parsed.rows[0].errors.some((error) => error.includes("ketchup")));
    assert.equal(parsed.rows[1].errors.length, 0);
  });

  it("refuse un fichier sans en-tête ou sans plat", () => {
    assert.match(parseMenuCsv("").fatal ?? "", /vide/);
    assert.match(parseMenuCsv("bonjour,le,monde").fatal ?? "", /En-têtes/);
    assert.match(parseMenuCsv("categorie,nom,prix\n").fatal ?? "", /aucun plat/);
  });
});

describe("email de vérification", () => {
  it("contient le lien et rappelle que l'accès n'est pas bloqué", () => {
    const message = verificationMessage({
      brand: "We Good Kim",
      link: "https://wegood.kim/verifier-email/abc",
    });
    assert.match(message.subject, /We Good Kim/);
    assert.match(message.text, /https:\/\/wegood\.kim\/verifier-email\/abc/);
    assert.match(message.text, /restent ouverts/);
    assert.match(message.html, /href="https:\/\/wegood\.kim\/verifier-email\/abc"/);
  });
});
