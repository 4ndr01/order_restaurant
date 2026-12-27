import Link from "next/link";
import { notFound } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { getAnalytics, periodFor, periods } from "@/lib/premium-analytics";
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
      <p className="my-4">Les comparaisons de ventes et les classements sont réservés aux restaurants du pilote Premium actif.</p>
      <Link href={base + "/abonnement"} className="font-semibold text-brand underline">Voir mon abonnement</Link>
    </main>
  );
  const { current, previous, dishes, hours } = report;
  const peak = Math.max(1, ...current.series.map(day => day.cents));
  const cards = [
    ["Ventes hors pourboires", money(current.sales), money(previous.sales)],
    ["Commandes", current.count, previous.count],
    ["Panier moyen", money(current.average), money(previous.average)],
    ["Pourboires", money(current.tips), money(previous.tips)],
  ] as const;
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-brand">Premium · {restaurant.name}</p>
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
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([name, value, prior]) => <section key={name} className="rounded-3xl bg-surface p-5">
          <h2 className="text-sm font-semibold text-muted">{name}</h2>
          <p className="my-2 text-2xl font-extrabold tabular-nums">{value}</p>
          <p className="text-sm text-muted">Précédemment {prior}</p>
        </section>)}
      </div>
      {current.count === 0 ? <p className="rounded-3xl bg-surface p-6">Aucune commande éligible sur cette période. Essayez une période plus longue.</p> : <>
        <section className="rounded-3xl bg-surface p-5">
          <h2 className="text-lg font-bold">Ventes par jour</h2>
          <p className="mt-1 text-sm text-muted">Payé en ligne · {money(current.online)} &nbsp; / &nbsp; Service en salle · {money(current.sales - current.online)}</p>
          <div className="mt-6 flex h-36 items-end gap-px sm:gap-1" aria-hidden="true">
            {current.series.map(day => <div key={day.date} title={date(day.date) + " · " + money(day.cents)}
              className="min-w-0 flex-1 rounded-t bg-brand" style={{ height: day.cents ? Math.max(1, day.cents / peak * 100) + "%" : 0 }} />)}
          </div>
          <div className="flex justify-between border-t border-current/10 pt-2 text-xs text-muted">
            <span>{date(current.series[0].date)}</span><span>{date(current.series[days-1].date)}</span>
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-brand">Détail journalier</summary>
            {current.series.map(day => <div key={day.date} className="flex justify-between py-1 tabular-nums">
              <span>{date(day.date)}</span><span>{money(day.cents)}</span>
            </div>)}
          </details>
        </section>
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
      </>}
      <p className="text-sm text-muted">Jours complets à l’heure de Paris, selon la date de commande. Les ventes incluent les commandes payées en ligne et celles servies avec règlement en salle. Pour ces dernières, l’encaissement reste à vérifier en caisse. Les commandes annulées, remboursées ou partiellement réglées en ligne sont exclues.</p>
    </main>
  );
}
