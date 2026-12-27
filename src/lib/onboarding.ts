/** Guide de démarrage : les confirmations manuelles restent locales à
 * l'appareil. Les données métier (carte, tables, Stripe) restent sur le serveur. */
export const ONBOARDING_STEPS = ["menu", "tables", "payment", "service"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
export type PaymentMode = "in_person" | "online";
export type OnboardingProgress = {
  menu: boolean;
  tables: boolean;
  payment: PaymentMode | null;
  service: boolean;
};
export type OnboardingFacts = {
  availableItems: number;
  tableCount: number;
  onlinePayment: boolean;
};
export const EMPTY_ONBOARDING: OnboardingProgress = {
  menu: false, tables: false, payment: null, service: false,
};
export const EMPTY_ONBOARDING_JSON = JSON.stringify(EMPTY_ONBOARDING);

export function onboardingStorageKey(restaurantId: string): string {
  return `wgk-onboarding-v1:${restaurantId}`;
}

/** Le stockage du navigateur peut être absent ou contenir une ancienne valeur. */
export function readOnboardingProgress(raw: string | null): OnboardingProgress {
  if (!raw) return { ...EMPTY_ONBOARDING };
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return { ...EMPTY_ONBOARDING };
    return {
      menu: value.menu === true,
      tables: value.tables === true,
      payment: value.payment === "in_person" || value.payment === "online" ? value.payment : null,
      service: value.service === true,
    };
  } catch {
    return { ...EMPTY_ONBOARDING };
  }
}

export function onboardingCompletion(progress: OnboardingProgress, facts: OnboardingFacts) {
  const completed: Record<OnboardingStep, boolean> = {
    // Les plats et les tables de démonstration sont créés à l'inscription :
    // leur présence seule ne signifie jamais que la carte est prête !
    menu: progress.menu && facts.availableItems > 0,
    tables: progress.tables && facts.tableCount > 0,
    payment: progress.payment === (facts.onlinePayment ? "online" : "in_person"),
    service: progress.service,
  };
  return {
    completed,
    count: ONBOARDING_STEPS.filter((step) => completed[step]).length,
    next: ONBOARDING_STEPS.find((step) => !completed[step]) ?? null,
  };
}

/** Confirmer uniquement un état réellement possible à l'instant de la lecture. */
export function toggleOnboardingStep(progress: OnboardingProgress, facts: OnboardingFacts, step: OnboardingStep): OnboardingProgress {
  const done = onboardingCompletion(progress, facts).completed[step];
  switch (step) {
    case "menu": return { ...progress, menu: !done && facts.availableItems > 0 };
    case "tables": return { ...progress, tables: !done && facts.tableCount > 0 };
    case "payment": return { ...progress, payment: done ? null : facts.onlinePayment ? "online" : "in_person" };
    case "service": return { ...progress, service: !done };
  }
}
