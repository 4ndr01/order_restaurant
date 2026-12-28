import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { Advice, Heatmap, SalesCurve } from "@/components/SalesInsights";
import { localAdvice, variation } from "@/lib/sales-insights";
import { getAnalytics, inAnalyticsTrial, periodFor, periods } from "@/lib/premium-analytics";
import { getRestaurantById } from "@/lib/repo";

const money = (value: number | null) => value === null ? "—" : formatPrice(value / 100);
const date = (iso: string) => iso.split("-").reverse().join("/");
function range(series: { date: string }[]) {
  return date(series[0].date) + " au " + date(series[series.length - 1].date);
}

export default async function AnalyticsPage({ searchParams }: {
  searchParams: Promise<{ jours?: string | string[] }>;
}) {
  const session = await getOwnerSession();
  if (!session) notFound();
  const restaurant = await getRestaurantById(session.restaurantId);
  if (!restaurant) notFound();
  const days = periodFor((await searchParams).jours);
  const report = await getAnalytics(restaurant, days);
  const base = `/r/${restaurant.slug}/admin`;
  if (!report) return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <h1 className="text-2xl font-bold">Analyses Premium</h1>
      <p className="my-4">Après les 14 jours d’essai, choisissez Premium pour accéder aux analyses de ventes.</p>
      <Link href={base + "/abonnement"} className="font-semibold text-brand underline">Voir mon abonnement</Link>
    </main>
  );
  const { current, previous, dishes, hours } = report;
  const trial = inAnalyticsTrial(restaurant);
  const online = current.sales > 0 ? 100 * current.online / current.sales : 0;
  const cards = [
    ["Ventes hors pourboires", current.sales, previous.sales],
    ["Commandes", current.count, previous.count],
    ["Panier moyen", current.average, previous.average],
    ["Pourboires", current.tips, previous.tips],
  ] as const;
  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-brand">{trial ? "Essai Premium" : "Premium"} · {restaurant.name}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Analyse des ventes</h1>
        </div>
        <nav aria-label="Période" className="flex rounded-full bg-surface p-1">
          {periods.map(n => <Link key={n} href={base + "/analyses?jours=" + n}
            aria-current={n === days ? "page" : undefined}
            className={`rounded-full px-3 py-3 text-sm font-bold ${n === days ? "bg-brand text-white" : "text-muted"}`}>
            {n} jours
          </Link>)}
        </nav>
      </header>
      <p className="text-sm text-muted">Du {range(current.series)} · Période précédente du {range(previous.series)}</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([name, value, prior]) => {
          const delta = variation(value, prior);
          const format = (v: number | null) => name === "Commandes" ? v : money(v);
          return <section key={name} className="min-w-0 rounded-3xl border border-line bg-surface p-3 sm:p-5">
            <h2 className="min-h-8 text-xs font-semibold text-muted sm:text-sm">{name}</h2>
            <p className="mb-2 text-[clamp(0.9rem,4vw,1.45rem)] font-extrabold tracking-tight tabular-nums [overflow-wrap:anywhere]">{format(value)}</p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
              {delta !== null && <span className={`rounded-lg px-1.5 py-1 font-bold ${delta > 0 ? "bg-brand-soft text-brand" : delta < 0 ? "bg-red-50 text-red-700" : "bg-background"}`}>
                {delta > 0 ? "+" : ""}{delta.toLocaleString("fr-FR")} %
              </span>}
              <span>Avant · {format(prior)}</span>
            </div>
          </section>;
        })}
      </div>
      {!current.count && <p className="rounded-3xl bg-surface p-6">Aucune commande comptabilisée pour cette période. Les ventes du jour apparaîtront demain, après la clôture de la journée à Paris.</p>}
      {(current.count > 0 || previous.count > 0) && <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <SalesCurve key={days} current={current.series} previous={previous.series} />
        </div>
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold">Répartition des ventes</h2>
          <div className="mx-auto my-6 grid size-40 place-items-center rounded-full" style={{
            background: current.sales ? `conic-gradient(#215640 ${online}%,#d1ae73 0)` : "#eaf2ed",
          }}>
            <div className="grid size-32 place-content-center rounded-full bg-surface text-center">
              <strong className="text-3xl tracking-tight">{current.sales ? Math.round(online) + " %" : "—"}</strong>
              <span className="text-xs text-muted">en ligne</span>
            </div>
          </div>
          {["Payé en ligne", "En salle"].map((label,i) => <p key={label} className="mt-2 flex flex-wrap items-center justify-between gap-1 text-sm">
            <span className="inline-flex items-center gap-2"><span className={`size-2.5 rounded-full ${i ? "bg-accent" : "bg-brand"}`}/>{label}</span>
            <strong>{money(i ? current.sales-current.online : current.online)}</strong>
          </p>)}
        </section>
      </div>}
      {current.count > 0 && <>
        <Heatmap key={days} cells={report.heat} />
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-3xl bg-surface p-5">
            <h2 className="mb-4 text-lg font-bold">Les 5 articles les plus vendus</h2>
            <table className="w-full text-left text-sm">
              <thead className="text-muted"><tr><th>Article</th><th className="text-right">Qté</th><th className="text-right">Ventes</th></tr></thead>
              <tbody>{dishes.map((dish,i) => <tr key={i} className="border-t border-current/10">
                <td className="break-all py-3 pr-2">{dish.label}</td><td className="text-right">{dish.volume}</td>
                <td className="whitespace-nowrap pl-3 text-right font-semibold">{money(dish.cents)}</td>
              </tr>)}</tbody>
            </table>
          </section>
          <section className="rounded-3xl bg-surface p-5">
            <h2 className="mb-4 text-lg font-bold">Heures de pointe</h2>
            {hours.slice(0,5).map(hour => <div key={hour.label} className="mb-3 text-sm">
              <div className="flex justify-between"><span>{hour.label} h – {Number(hour.label)+1} h</span>
                <span>{hour.volume} commande{hour.volume > 1 ? "s" : ""}</span></div>
              <div className="mt-1 h-2 rounded-full bg-brand-soft">
                <div className="h-full rounded-full bg-brand" style={{ width: hour.volume / hours[0].volume * 100 + "%" }} />
              </div>
            </div>)}
          </section>
        </div>
        <Advice key={days} days={days} fallback={localAdvice(report)} enabled={!!process.env.MISTRAL_API_KEY?.trim()} />
      </>}
      <p className="text-sm text-muted">Jours complets à l’heure de Paris, selon la date de commande. Les ventes incluent les commandes payées en ligne et celles servies avec règlement en salle. Pour ces dernières, l’encaissement reste à vérifier en caisse. Les commandes annulées, remboursées ou partiellement réglées en ligne sont exclues.</p>
    </main>
  );
}
