"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MAX_EQUAL_PARTS,
  TIP_PERCENTS,
  equalShareCents,
  maxEqualParts,
  resolveTip,
  type PublicBill,
  type TipPercent,
} from "@/lib/bill";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import { LIVE_POLL_MS } from "@/lib/live-poll";

type BillResponse = PublicBill & { otherOpenOrders: number };

type Mode = "full" | "items" | "equal";

function token(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `pay${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function money(cents: number): string {
  return formatPrice(cents / 100);
}

export default function BillPay({
  restaurantSlug,
  scope,
  returningFromPayment,
}: {
  restaurantSlug: string;
  scope: { orderId: string } | { tableId: string };
  returningFromPayment?: boolean;
}) {
  const [bill, setBill] = useState<BillResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("full");
  const [parts, setParts] = useState(2);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [tipChoice, setTipChoice] = useState<TipPercent | "custom">(0);
  const [customTip, setCustomTip] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const clientToken = useRef<string | null>(null);

  const query = "orderId" in scope ? `order=${scope.orderId}` : `table=${scope.tableId}`;

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    let settled = false;

    function clearTimer() {
      if (timer === undefined) return;
      window.clearInterval(timer);
      timer = undefined;
    }

    async function refresh() {
      try {
        const data = await api<BillResponse>(`/api/r/${restaurantSlug}/addition?${query}`);
        if (!active) return;
        setBill(data);
        setError(null);
        if (data.settled && data.pendingCents === 0) {
          settled = true;
          clearTimer();
        }
      } catch (cause) {
        if (active) setError((cause as Error).message);
      }
    }

    function arm() {
      clearTimer();
      if (!active || settled || document.visibilityState !== "visible") return;
      timer = window.setInterval(() => refresh(), LIVE_POLL_MS);
    }

    if (document.visibilityState === "visible") {
      refresh();
      arm();
    }
    function onVisibility() {
      if (document.visibilityState === "visible") {
        refresh();
        arm();
      } else {
        clearTimer();
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [restaurantSlug, query]);

  function changeMode(next: Mode) {
    clientToken.current = null;
    setMode(next);
    setPayError(null);
  }

  if (error) {
    return <p className="mt-6 text-sm text-red-600">{error}</p>;
  }
  if (!bill) {
    return <p className="mt-6 text-muted">Chargement de l&apos;addition…</p>;
  }

  if (bill.settled) {
    return (
      <section className="card-float mt-8 rounded-3xl bg-surface p-5">
        <p className="text-lg font-extrabold tracking-tight">
          {bill.tableId ? "Cette table est réglée" : "Cette commande est réglée"}
        </p>
        <p className="mt-2 text-sm text-muted">
          {money(bill.paidCents)} encaissés
          {bill.tipCents > 0 ? `, dont ${money(bill.tipCents)} de pourboire` : ""}.
        </p>
        <PaidLines bill={bill} />
      </section>
    );
  }

  const partLimit = maxEqualParts(bill.remainingCents, bill.remainingCents + bill.pendingCents);
  const share =
    mode === "equal"
      ? equalShareCents(
          bill.remainingCents,
          bill.remainingCents + bill.pendingCents,
          Math.min(parts, Math.max(partLimit, 2)),
        )
      : null;
  const selected = selectedCents(bill, picked);
  const foodCents =
    mode === "full" ? bill.remainingCents : mode === "items" ? selected : share && "shareCents" in share ? share.shareCents : 0;
  const customCents = parseCustomTip(customTip);
  const tip = resolveTip({
    tipsEnabled: bill.tipsEnabled,
    baseCents: foodCents,
    percent: tipChoice === "custom" ? null : tipChoice,
    customCents: tipChoice === "custom" ? customCents : null,
  });
  const tipCents = "tipCents" in tip ? tip.tipCents : 0;
  const payable = foodCents >= 50 && "tipCents" in tip && !bill.legacyCheckout;

  async function resumeLegacy() {
    if (!("orderId" in scope)) return;
    setPaying(true);
    setPayError(null);
    try {
      const result = await api<{ checkoutUrl?: string }>(
        `/api/r/${restaurantSlug}/orders/${scope.orderId}/checkout`,
        { method: "POST" },
      );
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setPayError("Le paiement n'est plus ouvert. Actualisez la page.");
    } catch (cause) {
      setPayError((cause as Error).message);
    }
    setPaying(false);
  }

  async function pay() {
    if (!bill || !payable || "error" in tip) return;
    const addition = bill;
    setPaying(true);
    setPayError(null);
    if (!clientToken.current) clientToken.current = token();
    const items = mode === "items" ? selectedItems(addition, picked) : undefined;
    try {
      const result = await api<{ checkoutUrl?: string; settled?: boolean }>(
        `/api/r/${restaurantSlug}/addition`,
        {
          method: "POST",
          body: JSON.stringify({
            ...("orderId" in scope ? { orderId: scope.orderId } : { tableId: scope.tableId }),
            mode,
            parts: mode === "equal" ? Math.min(parts, Math.max(partLimit, 2)) : undefined,
            items,
            tipPercent: addition.tipsEnabled && tipChoice !== "custom" ? tipChoice : null,
            tipCents: addition.tipsEnabled && tipChoice === "custom" ? customCents : null,
            clientToken: clientToken.current,
          }),
        },
      );
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      clientToken.current = null;
      const data = await api<BillResponse>(`/api/r/${restaurantSlug}/addition?${query}`);
      setBill(data);
    } catch (cause) {
      clientToken.current = null;
      setPayError((cause as Error).message);
      try {
        const data = await api<BillResponse>(`/api/r/${restaurantSlug}/addition?${query}`);
        setBill(data);
      } catch {
        // Le message d'erreur suffit.
      }
    }
    setPaying(false);
  }

  return (
    <section className="mt-8">
      {returningFromPayment && (
        <p className="mb-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand">
          Confirmation du paiement… le reste à payer se met à jour dans quelques secondes.
        </p>
      )}

      <div className="card-float rounded-3xl bg-surface p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Reste à payer</p>
            <p className="text-3xl font-extrabold tracking-tight text-brand">{money(bill.remainingCents)}</p>
          </div>
          {bill.pendingCents > 0 && (
            <p className="text-right text-sm text-muted">{money(bill.pendingCents)} en cours de paiement</p>
          )}
        </div>
        <OrderLines bill={bill} mode={mode} picked={picked} onPick={(key, quantity) => {
          clientToken.current = null;
          setPicked((current) => ({ ...current, [key]: quantity }));
        }} />
      </div>

      {bill.legacyCheckout && "orderId" in scope ? (
        <button
          type="button"
          onClick={resumeLegacy}
          disabled={paying}
          className="card-float mt-4 min-h-14 w-full rounded-full bg-brand px-5 font-semibold text-white disabled:opacity-50"
        >
          {paying ? "Ouverture du paiement…" : "Reprendre le paiement"}
        </button>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Comment payer">
            {(
              [
                ["full", "Tout"],
                ["items", "Articles"],
                ["equal", "Parts égales"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => changeMode(value)}
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${
                  mode === value ? "bg-brand text-white" : "bg-surface text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "equal" && partLimit >= 2 && (
            <div className="mt-4 flex items-center justify-between rounded-3xl bg-surface px-4 py-3">
              <p className="text-sm">Diviser le reste en {Math.min(parts, partLimit)} parts, j&apos;en paie une</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Moins de parts"
                  onClick={() => {
                    clientToken.current = null;
                    setParts((current) => Math.max(2, current - 1));
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft font-bold text-brand"
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label="Plus de parts"
                  disabled={parts >= Math.min(partLimit, MAX_EQUAL_PARTS)}
                  onClick={() => {
                    clientToken.current = null;
                    setParts((current) => Math.min(partLimit, current + 1));
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft font-bold text-brand disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          )}

          {bill.tipsEnabled && (
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Pourboire</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {TIP_PERCENTS.map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    aria-pressed={tipChoice === percent}
                    onClick={() => {
                      clientToken.current = null;
                      setTipChoice(percent);
                    }}
                    className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                      tipChoice === percent ? "bg-brand text-white" : "bg-surface"
                    }`}
                  >
                    {percent === 0 ? "Sans" : `${percent} %`}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={tipChoice === "custom"}
                  onClick={() => {
                    clientToken.current = null;
                    setTipChoice("custom");
                  }}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                    tipChoice === "custom" ? "bg-brand text-white" : "bg-surface"
                  }`}
                >
                  Montant libre
                </button>
              </div>
              {tipChoice === "custom" && (
                <label className="mt-3 block text-sm">
                  <span className="text-muted">Montant en euros</span>
                  <input
                    inputMode="decimal"
                    value={customTip}
                    onChange={(event) => {
                      clientToken.current = null;
                      setCustomTip(event.target.value);
                    }}
                    placeholder="2,00"
                    className="mt-1.5 w-full rounded-2xl bg-surface px-3.5 py-2.5"
                  />
                </label>
              )}
            </fieldset>
          )}

          <button
            type="button"
            onClick={pay}
            disabled={!payable || paying || bill.remainingCents <= 0}
            className="card-float mt-4 min-h-14 w-full rounded-full bg-brand px-5 font-semibold text-white disabled:opacity-50"
          >
            {paying
              ? "Ouverture du paiement…"
              : foodCents > 0
                ? `Payer · ${money(foodCents + tipCents)}`
                : "Plus rien à payer pour l'instant"}
          </button>
          {bill.tipsEnabled && tipCents > 0 && foodCents > 0 && (
            <p className="mt-2 text-center text-xs text-muted">
              Dont {money(foodCents)} pour l&apos;addition et {money(tipCents)} de pourboire
            </p>
          )}
          {"error" in tip && tipChoice === "custom" && (
            <p className="mt-2 text-sm text-red-600">{tip.error}</p>
          )}
          {share && "error" in share && mode === "equal" && (
            <p className="mt-2 text-sm text-red-600">{share.error}</p>
          )}
        </>
      )}

      {payError && <p className="mt-3 text-sm text-red-600">{payError}</p>}

      {"orderId" in scope && bill.tableId && bill.otherOpenOrders > 0 && (
        <Link
          href={`/r/${restaurantSlug}/table/${bill.tableId}/addition`}
          className="mt-4 inline-block font-semibold text-brand underline"
        >
          Payer avec le reste de la table
        </Link>
      )}
    </section>
  );
}

function selectedCents(bill: PublicBill, picked: Record<string, number>): number {
  let total = 0;
  for (const order of bill.orders) {
    for (const line of order.lines) {
      const quantity = Math.min(picked[`${order.id}:${line.index}`] ?? 0, line.selectableQuantity);
      total += quantity * line.unitPriceCents;
    }
  }
  return total;
}

function selectedItems(bill: PublicBill, picked: Record<string, number>) {
  const items: { orderId: string; lineIndex: number; quantity: number }[] = [];
  for (const order of bill.orders) {
    for (const line of order.lines) {
      const quantity = Math.min(picked[`${order.id}:${line.index}`] ?? 0, line.selectableQuantity);
      if (quantity > 0) items.push({ orderId: order.id, lineIndex: line.index, quantity });
    }
  }
  return items;
}

function parseCustomTip(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return -1;
  return Math.round(Number(cleaned) * 100);
}

function OrderLines({
  bill,
  mode,
  picked,
  onPick,
}: {
  bill: PublicBill;
  mode: Mode;
  picked: Record<string, number>;
  onPick: (key: string, quantity: number) => void;
}) {
  const open = bill.orders.filter((order) => order.paymentStatus === "en_attente");
  return (
    <ul className="mt-4 space-y-3">
      {open.map((order) => (
        <li key={order.id}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Commande n° {order.reference}
            {order.paidCents > 0 ? ` · ${money(order.paidCents)} déjà payés` : ""}
          </p>
          <ul className="mt-1 space-y-2">
            {order.lines.map((line) => {
              const key = `${order.id}:${line.index}`;
              const quantity = Math.min(picked[key] ?? 0, line.selectableQuantity);
              if (line.unitPriceCents <= 0) return null;
              return (
                <li key={key} className="flex items-center justify-between gap-3">
                  <span>
                    <span className="font-medium">
                      {line.quantity} × {line.name}
                    </span>
                    {line.detail && <span className="block text-sm text-muted">{line.detail}</span>}
                    {line.remainingCents < line.unitPriceCents * line.quantity && (
                      <span className="block text-sm text-muted">Reste {money(line.remainingCents)}</span>
                    )}
                  </span>
                  {mode === "items" && line.selectableQuantity > 0 ? (
                    <span className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Retirer un ${line.name}`}
                        onClick={() => onPick(key, Math.max(0, quantity - 1))}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft font-bold text-brand"
                      >
                        −
                      </button>
                      <span className="w-4 text-center text-sm font-semibold">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Ajouter un ${line.name}`}
                        disabled={quantity >= line.selectableQuantity}
                        onClick={() => onPick(key, quantity + 1)}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft font-bold text-brand disabled:opacity-40"
                      >
                        +
                      </button>
                    </span>
                  ) : (
                    <span className="text-sm text-muted">{money(line.unitPriceCents * line.quantity)}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function PaidLines({ bill }: { bill: PublicBill }) {
  const paid = bill.orders.filter((order) => order.paymentStatus === "paye");
  if (paid.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2 text-sm text-muted">
      {paid.map((order) => (
        <li key={order.id}>
          Commande n° {order.reference} · {money(order.totalCents)}
          {order.tipCents > 0 ? ` + ${money(order.tipCents)} de pourboire` : ""}
        </li>
      ))}
    </ul>
  );
}
