// Initialisation au démarrage du seul service de production, jamais en build ou en preview.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.npm_lifecycle_event !== "start" ||
      process.env.RENDER_SERVICE_ID !== "srv-danvp5142hec73fu74b0" ||
      process.env.STRIPE_PREMIUM_PRICE_ID?.trim()) return;
  const standard = process.env.STRIPE_PRICE_ID?.trim();
  if (!standard || !/^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY?.trim() ?? "")) {
    console.warn("Premium : configuration Stripe live absente");
    return;
  }
  try {
    const { getStripe } = await import("./lib/stripe");
    const { provisionPremium } = await import("./lib/premium-catalog");
    process.env.STRIPE_PREMIUM_PRICE_ID = await provisionPremium(getStripe().prices, standard);
    console.info("Premium : tarif mensuel 49 EUR HT vérifié sur Stripe");
  } catch (error) {
    // Une indisponibilité de Stripe ne doit jamais interrompre le service en salle.
    console.error("Premium : tarif indisponible", (error as { code?: string })?.code ?? "validation");
  }
}
