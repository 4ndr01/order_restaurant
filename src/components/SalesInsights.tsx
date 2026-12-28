"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { api } from "@/lib/client";

type Point = { date: string; cents: number };
const short = (day: Point) => day.date.slice(5).split("-").reverse().join("/");
const money = (day: Point) => formatPrice(day.cents / 100);
const panel = "min-w-0 rounded-3xl border border-line bg-surface p-4 sm:p-6";

export function SalesCurve({ current, previous }: { current: Point[]; previous: Point[] }) {
  const end = current.length - 1;
  const [index, select] = useState(end);
  const [compare, toggle] = useState(true);
  const max = Math.max(1, ...current.map(p => p.cents), ...(compare ? previous.map(p => p.cents) : []));
  const x = (n: number) => 1000 * n / end;
  const y = (p: Point) => 190 - p.cents / max * 175;
  const line = (series: Point[]) => series.map((p,i) => (i ? "L" : "M") + x(i) + " " + y(p)).join(" ");
  const path = line(current);
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Ventes par jour</h2>
        <button type="button" aria-pressed={compare} onClick={() => toggle(!compare)}
          className="rounded-full bg-brand-soft px-3 py-2 text-xs font-bold text-brand">
          {compare ? "✓ Comparer" : "Comparer"}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums" aria-live="polite">
        <strong className="text-brand">{short(current[index])} · {money(current[index])}</strong>
        {compare && <span className="text-muted">Avant · {short(previous[index])} · {money(previous[index])}</span>}
      </div>
      <div className="relative mt-2 h-48 touch-pan-y rounded-lg focus-within:ring-2 focus-within:ring-brand">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
          <defs><linearGradient id="salesFill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#32825c" stopOpacity=".23"/><stop offset="1" stopColor="#32825c" stopOpacity="0"/>
          </linearGradient></defs>
          {[15,73,131,190].map(h => <path key={h} d={`M0 ${h} H1000`} stroke="#e1e9e3"/>)}
          <path d={path + " L1000 190 H0 Z"} fill="url(#salesFill)" />
          {compare && <path d={line(previous)} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" stroke="#85978a" fill="none" strokeWidth="2"/>}
          <path d={path} vectorEffect="non-scaling-stroke" stroke="#215640" fill="none" strokeWidth="3" strokeLinejoin="round"/>
          <path d={`M${x(index)} 0 V190`} stroke="#638779" strokeDasharray="4 4" vectorEffect="non-scaling-stroke"/>
        </svg>
        <span className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow"
          style={{ left: x(index)/10 + "%", top: y(current[index])/2 + "%" }} />
        <input type="range" min={0} max={end} value={index} aria-label="Jour à consulter"
          aria-valuetext={short(current[index]) + " " + money(current[index])}
          className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
          onChange={event => select(Number(event.target.value))}
          onPointerMove={event => {
            if (event.pointerType !== "mouse" || event.buttons) return;
            const box = event.currentTarget.getBoundingClientRect();
            select(Math.min(end, Math.max(0, Math.round((event.clientX - box.left) * end / box.width))));
          }}/>
      </div>
      <div className="flex justify-between text-xs text-muted">
        {[0,1,2,3].map(n => <span key={n}>{short(current[Math.round(n*end/3)])}</span>)}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-brand">Détail journalier</summary>
        {current.map(day => <div key={day.date} className="flex justify-between py-1 tabular-nums">
          <span>{day.date.split("-").reverse().join("/")}</span><span>{money(day)}</span>
        </div>)}
      </details>
    </section>
  );
}

const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
type Cell = { day: number; hour: number; count: number };
export function Heatmap({ cells }: { cells: Cell[] }) {
  const [selected, set] = useState<Cell | undefined>();
  const peak = cells.reduce((a,b) => a.count >= b.count ? a : b, { day: 0, hour: 0, count: 0 });
  const point = selected ?? peak;
  const active = [...new Set(cells.map(c => c.hour))].sort((a,b) => a-b);
  const lookup = new Map(cells.map(c => [c.day * 24 + c.hour, c.count]));
  const label = (c: Cell) => `${weekdays[c.day]} · ${c.hour} h – ${c.hour+1} h · ${c.count} commande${c.count === 1 ? "" : "s"}`;
  return (
    <section className={panel}>
      <h2 className="text-lg font-bold">Affluence par créneau</h2>
      <p className="my-3 text-sm font-semibold text-brand" aria-live="polite">{label(point)}</p>
      <div className="overflow-x-auto pb-2">
        <div className="grid gap-1 text-xs text-muted" style={{ gridTemplateColumns: `34px repeat(${active.length}, minmax(24px, 1fr))` }}>
          <span/>{active.map(h => <span className="text-center text-[11px]" key={h}>{h}h</span>)}
          {weekdays.map((name,day) => <div key={name} className="contents">
            <span className="self-center">{name}</span>
            {active.map(hour => {
              const count = lookup.get(day*24+hour) ?? 0;
              const cell = { day, hour, count };
              return <button type="button" key={hour} aria-label={label(cell)} title={label(cell)} disabled={!count}
                onClick={() => set(cell)} onFocus={() => set(cell)} onMouseEnter={() => count && set(cell)}
                style={{ backgroundColor: count ? `rgba(20,88,60,${.16+.84*count/peak.count})` : "#f0f3ef" }}
                className={`h-7 rounded-md ${point.day===day && point.hour===hour ? "ring-2 ring-amber-600" : ""}`}/>;
            })}
          </div>)}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">Seules les heures avec des commandes sont affichées. Plus la case est foncée, plus il y a de commandes. Touchez une case pour voir le total.</p>
    </section>
  );
}

export function Advice({ days, fallback, enabled }: { days: number; fallback: string; enabled: boolean }) {
  const [text, show] = useState("");
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  async function generate() {
    wait(true);
    fail("");
    try {
      const result = await api<{ advice: string }>("/api/admin/analyses/conseils?jours=" + days,
        { method: "POST", headers: { "x-wgk-action": "analyse" } });
      show(result.advice);
    } catch (e) { fail((e as Error).message); } finally { wait(false); }
  }
  return <section className="rounded-3xl bg-brand p-6 text-white">
    <h2 className="text-lg font-bold">{text ? "Suggestions de l’IA" : "Pour le prochain service"}</h2>
    <p aria-live="polite" className="mt-2 whitespace-pre-line text-sm leading-relaxed">{text || fallback}</p>
    {enabled && !text && <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-brand" disabled={busy} onClick={generate}>
        {busy ? "Analyse en cours…" : "Obtenir des conseils IA"}
      </button>
      <p className="max-w-md text-xs leading-relaxed text-white/85">Ce bouton envoie à Mistral des statistiques agrégées, sans nom, montant de vente ni donnée client.</p>
    </div>}
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
  </section>;
}
