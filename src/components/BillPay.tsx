"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BillSplit from "@/components/BillSplit";
import GoogleReviewPrompt from "@/components/GoogleReviewPrompt";
import {
  MAX_EQUAL_PARTS,
  TIP_PERCENTS,
  equalShareCents,
  maxEqualParts,
  resolveTip,
  type PublicBill,
  type TipPercent,
} from "@/lib/bill";
import type { PublicShare } from "@/lib/bill-split";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import { LIVE_POLL_MS } from "@/lib/live-poll";
import { MENU_COPY, displayBillError, fill, withMenuLang, type MenuCopy, type MenuLocale } from "@/lib/menu-locale";

type BillResponse = PublicBill & {
  otherOpenOrders: number;
  googleReviewUrl?: string | null;
  shares?: PublicShare[];
};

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
  locale = "fr",
}: {
  restaurantSlug: string;
  scope: { orderId: string } | { tableId: string };
  returningFromPayment?: boolean;
  locale?: MenuLocale;
}) {
  const copy = MENU_COPY[locale];
  const [bill, setBill] = useState<BillResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("full");
  const [parts, setParts] = useState(2);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [tipChoice, setTipChoice] = useState<TipPercent | "custom">(0);
  const [tipExplicit, setTipExplicit] = useState(false);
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
    return <p className="mt-6 text-muted">{copy.loadingBill}</p>;
  }

  if (bill.settled) {
    return (
      <>
      <section className="card-float mt-8 rounded-3xl bg-surface p-5">
        <p className="text-lg font-extrabold tracking-tight">
          {bill.tableId ? copy.tableSettled : copy.orderSettled}
        </p>
        <p className="mt-2 text-sm text-muted">
          {bill.tipCents > 0
            ? fill(copy.collectedWithTip, { amount: money(bill.paidCents), tip: money(bill.tipCents) })
            : fill(copy.collected, { amount: money(bill.paidCents) })}
          .
        </p>
        <PaidLines bill={bill} copy={copy} />
      </section>
      {bill.googleReviewUrl && (
        <GoogleReviewPrompt
          restaurantSlug={restaurantSlug}
          reviewUrl={bill.googleReviewUrl}
          locale={locale}
        />
      )}
      </>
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
      setPayError(copy.paymentClosed);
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
          {copy.paymentConfirming}
        </p>
      )}

      <div className="card-float rounded-3xl bg-surface p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{copy.remainingToPay}</p>
            <p className="text-3xl font-extrabold tracking-tight text-brand">{money(bill.remainingCents)}</p>
          </div>
          {bill.pendingCents > 0 && (
            <p className="text-right text-sm text-muted">
              {fill(copy.paymentPendingAmount, { amount: money(bill.pendingCents) })}
            </p>
          )}
        </div>
        <OrderLines bill={bill} mode={mode} picked={picked} copy={copy} onPick={(key, quantity) => {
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
          {paying ? copy.openingPayment : copy.resumePayment}
        </button>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label={copy.howToPay}>
            {(
              [
                ["full", copy.payAll],
                ["items", copy.payItems],
                ["equal", copy.payEqual],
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
              <p className="text-sm">{fill(copy.splitRest, { parts: Math.min(parts, partLimit) })}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={copy.fewerParts}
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
                  aria-label={copy.moreParts}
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
              <legend className="text-sm font-semibold">{copy.tipLabel}</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TIP_PERCENTS.filter((percent) => percent > 0).map((percent) => {
                  const suggested = resolveTip({
                    tipsEnabled: true,
                    baseCents: Math.max(0, foodCents),
                    percent,
                    customCents: null,
                  });
                  const cents = "tipCents" in suggested ? suggested.tipCents : 0;
                  const selected = tipChoice === percent;
                  return (
                    <button
                      key={percent}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        clientToken.current = null;
                        setTipExplicit(true);
                        setTipChoice(percent);
                      }}
                      className={`min-h-14 rounded-2xl px-2 py-2 text-sm font-semibold ${
                        selected ? "bg-brand text-white" : "bg-surface"
                      }`}
                    >
                      <span className="block">{percent} %</span>
                      <span
                        className={`block text-xs font-medium ${selected ? "text-white/90" : "text-muted"}`}
                      >
                        {money(cents)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={tipChoice === "custom"}
                  onClick={() => {
                    clientToken.current = null;
                    setTipExplicit(true);
                    setTipChoice("custom");
                  }}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                    tipChoice === "custom" ? "bg-brand text-white" : "bg-surface"
                  }`}
                >
                  {copy.customTip}
                </button>
                <button
                  type="button"
                  aria-pressed={tipChoice === 0}
                  onClick={() => {
                    clientToken.current = null;
                    setTipExplicit(true);
                    setTipChoice(0);
                  }}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                    tipChoice === 0 ? "bg-brand text-white" : "bg-surface"
                  }`}
                >
                  {copy.noTip}
                </button>
              </div>
              {tipChoice === "custom" && (
                <label className="mt-3 block text-sm">
                  <span className="text-muted">{copy.amountEuros}</span>
                  <input
                    inputMode="decimal"
                    value={customTip}
                    onChange={(event) => {
                      clientToken.current = null;
                      setTipExplicit(true);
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
              ? copy.openingPayment
              : foodCents > 0
                ? `${copy.pay} · ${money(foodCents + tipCents)}`
                : copy.nothingLeftToPay}
          </button>
          {bill.tipsEnabled && tipCents > 0 && foodCents > 0 && (
            <p className="mt-2 text-center text-xs text-muted">
              {fill(copy.tipBreakdown, { food: money(foodCents), tip: money(tipCents) })}
            </p>
          )}
          {"error" in tip && tipChoice === "custom" && (
            <p className="mt-2 text-sm text-red-600">{displayBillError(tip.error, locale)}</p>
          )}
          {share && "error" in share && mode === "equal" && (
            <p className="mt-2 text-sm text-red-600">{displayBillError(share.error, locale)}</p>
          )}
        </>
      )}

      <BillSplit
        restaurantSlug={restaurantSlug}
        scope={scope}
        locale={locale}
        remainingCents={bill.remainingCents}
        shares={bill.shares ?? []}
        legacyCheckout={bill.legacyCheckout}
        tipsEnabled={bill.tipsEnabled}
        tipPercent={bill.tipsEnabled && tipChoice !== "custom" ? tipChoice : null}
        tipCustomCents={bill.tipsEnabled && tipChoice === "custom" ? customCents : null}
        tipExplicit={tipExplicit}
        onUpdated={setBill}
      />

      {payError && <p className="mt-3 text-sm text-red-600">{displayBillError(payError, locale)}</p>}

      {bill.googleReviewUrl &&
        returningFromPayment &&
        bill.paidCents > 0 &&
        bill.pendingCents === 0 && (
          <GoogleReviewPrompt
            restaurantSlug={restaurantSlug}
            reviewUrl={bill.googleReviewUrl}
            locale={locale}
          />
        )}

      {"orderId" in scope && bill.tableId && bill.otherOpenOrders > 0 && (
        <Link
          href={withMenuLang(`/r/${restaurantSlug}/table/${bill.tableId}/addition`, locale)}
          className="mt-4 inline-block font-semibold text-brand underline"
        >
          {copy.payWithTable}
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
  copy,
  onPick,
}: {
  bill: PublicBill;
  mode: Mode;
  picked: Record<string, number>;
  copy: MenuCopy;
  onPick: (key: string, quantity: number) => void;
}) {
  const open = bill.orders.filter((order) => order.paymentStatus === "en_attente");
  return (
    <ul className="mt-4 space-y-3">
      {open.map((order) => (
        <li key={order.id}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            {fill(copy.orderRef, { reference: order.reference })}
            {order.paidCents > 0 ? ` · ${fill(copy.alreadyPaidOnOrder, { amount: money(order.paidCents) })}` : ""}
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
                      <span className="block text-sm text-muted">
                        {fill(copy.lineRemaining, { amount: money(line.remainingCents) })}
                      </span>
                    )}
                  </span>
                  {mode === "items" && line.selectableQuantity > 0 ? (
                    <span className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={fill(copy.removeNamed, { name: line.name })}
                        onClick={() => onPick(key, Math.max(0, quantity - 1))}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft font-bold text-brand"
                      >
                        −
                      </button>
                      <span className="w-4 text-center text-sm font-semibold">{quantity}</span>
                      <button
                        type="button"
                        aria-label={fill(copy.addNamed, { name: line.name })}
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

function PaidLines({ bill, copy }: { bill: PublicBill; copy: MenuCopy }) {
  const paid = bill.orders.filter((order) => order.paymentStatus === "paye");
  if (paid.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2 text-sm text-muted">
      {paid.map((order) => (
        <li key={order.id}>
          {order.tipCents > 0
            ? fill(copy.paidWithTip, {
                reference: order.reference,
                total: money(order.totalCents),
                tip: money(order.tipCents),
              })
            : fill(copy.paidWithoutTip, { reference: order.reference, total: money(order.totalCents) })}
        </li>
      ))}
    </ul>
  );
}
