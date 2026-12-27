import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EMPTY_ONBOARDING, ONBOARDING_STEPS, onboardingCompletion, onboardingStorageKey,
  readOnboardingProgress, toggleOnboardingStep,
} from "./onboarding";
const readyFacts = { availableItems: 6, tableCount: 6, onlinePayment: false };

describe("guide d'installation restaurant", () => {
  it("ne valide pas une carte ni des QR codes d'exemple par leur présence seule", () => {
    assert.deepEqual(onboardingCompletion(EMPTY_ONBOARDING, readyFacts), {
      completed: { menu: false, tables: false, payment: false, service: false }, count: 0, next: "menu",
    });
  });
  it("guide les quatre confirmations et permet de reprendre la progression après navigation", () => {
    let progress = { ...EMPTY_ONBOARDING };
    for (const [index, step] of ONBOARDING_STEPS.entries()) {
      assert.equal(onboardingCompletion(progress, readyFacts).next, step);
      progress = toggleOnboardingStep(progress, readyFacts, step);
      progress = readOnboardingProgress(JSON.stringify(progress));
      assert.equal(onboardingCompletion(progress, readyFacts).count, index + 1);
    }
    assert.equal(onboardingCompletion(progress, readyFacts).next, null);
    assert.equal(progress.payment, "in_person");
    progress = toggleOnboardingStep(progress, readyFacts, "menu");
    assert.equal(onboardingCompletion(progress, readyFacts).next, "menu");
  });
  it("un restaurant peut poursuivre son installation sans Stripe", () => {
    const progress = toggleOnboardingStep(EMPTY_ONBOARDING, readyFacts, "payment");
    assert.equal(progress.payment, "in_person");
    assert.equal(onboardingCompletion(progress, readyFacts).completed.payment, true);
    const changed = { ...readyFacts, onlinePayment: true };
    assert.equal(onboardingCompletion(progress, changed).completed.payment, false);
    assert.equal(toggleOnboardingStep(progress, changed, "payment").payment, "online");
  });
  it("ne permet pas de confirmer une carte ou des tables vides et invalide une ancienne validation", () => {
    const empty = { ...readyFacts, availableItems: 0, tableCount: 0 };
    assert.equal(toggleOnboardingStep(EMPTY_ONBOARDING, empty, "menu").menu, false);
    assert.equal(toggleOnboardingStep(EMPTY_ONBOARDING, empty, "tables").tables, false);
    const checked = { ...EMPTY_ONBOARDING, menu: true, tables: true };
    assert.equal(onboardingCompletion(checked, empty).count, 0);
  });
  it("isole les restaurants et ignore les contenus de stockage invalides", () => {
    assert.notEqual(onboardingStorageKey("restaurant-a"), onboardingStorageKey("restaurant-b"));
    for (const raw of [null, "", "bad-json", "null", "2", '{"menu":"true","payment":"bogus"}']) {
      assert.deepEqual(readOnboardingProgress(raw), EMPTY_ONBOARDING);
    }
  });
});
