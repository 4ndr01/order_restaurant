import type { summarize } from "./premium-analytics";

type Report = ReturnType<typeof summarize>;

export function variation(current: number | null, previous: number | null) {
  if (current === null || previous === null || previous <= 0) return null;
  return Math.round((current - previous) / previous * 1000) / 10;
}

// Aucun libellé saisi par le restaurant, identifiant, montant brut ou nom de client.
export function signals({ current, previous, hours, dishes }: Report) {
  return {
    jours: current.series.length,
    evolutionVentesPct: variation(current.sales, previous.sales),
    evolutionCommandesPct: variation(current.count, previous.count),
    evolutionPanierPct: variation(current.average, previous.average),
    partEnLignePct: current.sales ? Math.round(100 * current.online / current.sales) : null,
    heuresDePointeParis: hours.slice(0, 3).map(h => Number(h.label)),
    articlesLesPlusVendusEnUnites: dishes.map(d => d.volume),
  };
}

export function localAdvice(report: Report) {
  const peak = report.hours[0];
  const dish = report.dishes[0];
  return [
    peak && `Le pic de commandes commence à ${peak.label} h. Préparez le poste de service avant ce créneau.`,
    dish && `Vérifiez le stock de « ${dish.label} » avant le prochain service. Cet article arrive en tête avec ${dish.volume} unités.`,
  ].filter(Boolean).join(" ");
}
