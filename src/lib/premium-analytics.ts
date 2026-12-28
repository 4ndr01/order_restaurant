import "server-only";
import { sql } from "./db";
import { parisDay } from "./format";
import { PREMIUM_PLAN } from "./plans";
import { premiumAvailable } from "./premium";
import type { Restaurant } from "./types";

type AnalyticsAccount = Pick<Restaurant, "id" | "plan" | "isDemo" |
  "stripeSubscriptionId" | "stripeSubscriptionStatus" | "priceCents" | "trialStartedAt" | "trialEndsAt">;

export function inAnalyticsTrial(r: AnalyticsAccount, now = new Date()) {
  return !r.isDemo && !!r.trialStartedAt && !!r.trialEndsAt &&
    Date.parse(r.trialStartedAt) <= now.getTime() && now.getTime() < Date.parse(r.trialEndsAt) &&
    !["active", "past_due", "unpaid", "paused"].includes(r.stripeSubscriptionStatus ?? "");
}

export function analyticsAllowed(r: AnalyticsAccount, now = new Date()) {
  if (inAnalyticsTrial(r, now)) return true;
  return !r.isDemo && r.plan === PREMIUM_PLAN.id && r.priceCents === PREMIUM_PLAN.priceCents &&
    !!r.stripeSubscriptionId && ["active", "trialing"].includes(r.stripeSubscriptionStatus ?? "") && premiumAvailable(r.id);
}

export const periods = [7, 30, 90] as const;
type Period = typeof periods[number];
export function periodFor(value?: string | string[]): Period {
  return periods.find(days => String(days) === value) ?? 30;
}

// On décale des dates civiles, sans soustraire 24 h à un instant parisien.
export function calendar(days: Period, now = new Date()) {
  const end = Date.parse(parisDay(now) + "T00:00:00Z");
  return Array.from({ length: 2 * days }, (_, i) =>
    new Date(end - (2 * days - i) * 86400000).toISOString().slice(0, 10));
}

type Row = { kind: string; label: string; volume: number; cents: number; online: number; tips: number };
export function summarize(rows: Row[], dates: string[]) {
  const daily = new Map(rows.filter(r => r.kind === "day").map(r => [r.label, r]));
  function metrics(range: string[]) {
    let count = 0, sales = 0, tips = 0, online = 0;
    const series = range.map(date => {
      const row = daily.get(date);
      count += row?.volume ?? 0;
      sales += row?.cents ?? 0;
      tips += row?.tips ?? 0;
      online += row?.online ?? 0;
      return { date, cents: row?.cents ?? 0 };
    });
    return { count, sales, tips, online, average: count ? Math.round(sales / count) : null, series };
  }
  return {
    previous: metrics(dates.slice(0, dates.length / 2)),
    current: metrics(dates.slice(dates.length / 2)),
    heat: rows.filter(r => r.kind === "heat").map(r => ({
      day: Number(r.label.split("-")[0]) - 1, hour: Number(r.label.split("-")[1]), count: r.volume,
    })),
    dishes: rows.filter(r => r.kind === "dish").sort((a,b) => b.volume - a.volume || b.cents - a.cents),
    hours: rows.filter(r => r.kind === "hour").sort((a,b) => b.volume - a.volume || Number(a.label) - Number(b.label)),
  };
}

export async function getAnalytics(r: Restaurant, days: Period) {
  if (!analyticsAllowed(r)) return null;
  const now = new Date();
  const dates = calendar(days, now);
  const rows = await sql<Row[]>`
    WITH sales AS (
      SELECT created_at AT TIME ZONE 'Europe/Paris' AS local_time, lines, total, tip, payment_status
      FROM orders
      WHERE restaurant_id = ${r.id}
        AND created_at >= (${dates[0]}::date::timestamp AT TIME ZONE 'Europe/Paris')
        AND created_at < (${parisDay(now)}::date::timestamp AT TIME ZONE 'Europe/Paris')
        AND status <> 'annulee'
        AND (payment_status = 'paye' OR (payment_status = 'non_requis' AND status = 'servie'))
    ), recent AS (
      SELECT * FROM sales WHERE local_time >= ${dates[days]}::date
    ), dishes AS (
      SELECT (array_agg(item->>'name' ORDER BY local_time DESC))[1] AS label,
        SUM((item->>'quantity')::int)::int AS volume,
        SUM((item->>'quantity')::int * (item->>'unitPrice')::numeric * 100)::float8 AS cents
      FROM recent CROSS JOIN LATERAL jsonb_array_elements(lines) AS item
      GROUP BY COALESCE(item->>'menuItemId', item->>'name')
      ORDER BY volume DESC, cents DESC, label LIMIT 5
    )
    SELECT 'day' AS kind, to_char(local_time,'YYYY-MM-DD') AS label, count(*)::int AS volume,
      SUM(total * 100)::float8 AS cents,
      COALESCE(SUM(total * 100) FILTER (WHERE payment_status = 'paye'), 0)::float8 AS online,
      SUM(tip * 100)::float8 AS tips
    FROM sales GROUP BY 2
    UNION ALL SELECT 'hour', to_char(local_time,'HH24'), count(*)::int, 0, 0, 0 FROM recent GROUP BY 2
    UNION ALL SELECT 'heat', to_char(local_time,'ID-HH24'), count(*)::int, 0, 0, 0 FROM recent GROUP BY 2
    UNION ALL SELECT 'dish', label, volume, cents, 0, 0 FROM dishes
  `;
  return summarize(rows, dates);
}
