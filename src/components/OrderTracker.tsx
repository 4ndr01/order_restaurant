"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BillPay from "@/components/BillPay";
import GoogleReviewPrompt from "@/components/GoogleReviewPrompt";
import { api, ApiError } from "@/lib/client";
import { createLiveRequestGate } from "@/lib/live-request";
import { formatPrice, formatTime } from "@/lib/format";
import { LIVE_POLL_MS, orderNeedsLiveUpdates } from "@/lib/live-poll";
import { MENU_COPY, fill, withMenuLang, type MenuLocale } from "@/lib/menu-locale";
import { optionsLabel } from "@/lib/menu-options";
import { STATUS_LABELS, type Order, type OrderStatus } from "@/lib/types";

type TrackedOrder = Order & { googleReviewUrl?: string | null };

const TIMELINE: OrderStatus[] = ["recue", "en_preparation", "prete", "servie"];

const STATUS_HINTS: Record<OrderStatus, string> = {
  recue: "La cuisine a bien reçu votre commande.",
  en_preparation: "Vos plats sont en cours de préparation.",
  prete: "C'est prêt, le service arrive.",
  servie: "Bon appétit !",
  annulee: "Cette commande a été annulée. Rapprochez-vous du service.",
};

export default function OrderTracker({
  restaurantSlug,
  orderId,
  returningFromPayment,
  locale = "fr",
}: {
  restaurantSlug: string;
  orderId: string;
  /** Le client revient de la page de paiement Stripe après avoir payé. */
  returningFromPayment: boolean;
  locale?: MenuLocale;
}) {
  const copy = MENU_COPY[locale];
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    const gate = createLiveRequestGate();
    let timer: number | undefined;
    // Une commande terminée ne doit plus réveiller la base, même si l'onglet
    // revient au premier plan.
    let finished = false;

    function clearTimer() {
      if (timer === undefined) return;
      window.clearInterval(timer);
      timer = undefined;
    }

    async function refresh() {
      if (!active || finished) return;
      const request = gate.start();
      if (!request) return;
      try {
        const data = await api<TrackedOrder>(`/api/r/${restaurantSlug}/orders/${orderId}`, { signal: request.signal });
        if (!active || !request.isCurrent() || request.signal.aborted) return;
        setOrder(data);
        setError(null);
        setMissing(false);
        if (!orderNeedsLiveUpdates(data)) {
          finished = true;
          clearTimer();
        }
      } catch (cause) {
        if (active && request.isCurrent()) {
          if (cause instanceof ApiError && cause.status === 404) {
            setMissing(true);
            setOrder(null);
            finished = true;
            clearTimer();
          }
          setError((cause as Error).message);
        }
      } finally {
        request.finish();
      }
    }

    function arm() {
      clearTimer();
      if (!active || finished || document.visibilityState !== "visible") return;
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
        gate.invalidate();
      }
    }
    function onOnline() { if (document.visibilityState === "visible") void refresh(); }
    function onOffline() { if (!finished) setError("Connexion interrompue."); }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      clearTimer();
      gate.invalidate();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [restaurantSlug, orderId]);

  if (missing) {
    return (
      <main className="mx-auto w-full max-w-md px-5 py-16 text-center">
        <p className="text-lg font-medium">Commande introuvable</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link href={withMenuLang(`/r/${restaurantSlug}/menu`, locale)} className="mt-6 inline-block text-brand underline">
          Retour au menu
        </Link>
      </main>
    );
  }

  if (!order) {
    return <main role="status" className="px-5 py-16 text-center text-muted">{error ? copy.trackingReconnecting : "Chargement…"}</main>;
  }
  const syncWarning = error ? <p role="status" className="mb-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">{copy.trackingStale}</p> : null;

  const menuHref = withMenuLang(
    order.tableId ? `/r/${restaurantSlug}/table/${order.tableId}` : `/r/${restaurantSlug}/menu`,
    locale,
  );

  if (order.paymentStatus === "en_attente" || order.paymentStatus === "expire") {
    const expired = order.paymentStatus === "expire";
    return (
      <main lang={locale} className="mx-auto w-full max-w-lg px-5 py-10">
        {syncWarning}
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
          {fill(copy.orderTotalLine, { reference: order.reference, total: formatPrice(order.total) })}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
          {expired ? copy.paymentNotDone : returningFromPayment ? copy.paymentConfirmTitle : copy.paymentWaiting}
        </h1>
        <p className="mt-2 text-muted">
          {expired ? copy.paymentNotSent : returningFromPayment ? copy.paymentSendingSoon : copy.paymentWillSend}
        </p>

        {!expired && !error && (
          <BillPay
            restaurantSlug={restaurantSlug}
            scope={{ orderId }}
            returningFromPayment={returningFromPayment}
            locale={locale}
          />
        )}

        <Link
          href={menuHref}
          className="mt-4 inline-block rounded-full bg-surface px-5 py-3 font-semibold transition hover:bg-brand-soft hover:text-brand"
        >
          {expired ? copy.restartOrder : copy.editOrder}
        </Link>
      </main>
    );
  }

  const currentStep = TIMELINE.indexOf(order.status);
  const hint =
    order.paymentStatus === "rembourse"
      ? "Cette commande a été annulée et vous avez été intégralement remboursé. Le montant réapparaît sur votre compte sous quelques jours."
      : STATUS_HINTS[order.status];

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-10">
      {syncWarning}
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
        Commande n° {order.reference} · {formatTime(order.createdAt)}
      </p>
      <h1 key={order.status} className="mt-2 motion-enter text-3xl font-extrabold tracking-tight">
        {STATUS_LABELS[order.status]}
      </h1>
      <p className="mt-2 text-muted">{hint}</p>

      {order.status !== "annulee" && (
        <ol className="card-float-sm mt-8 space-y-3 rounded-3xl bg-surface p-5">
          {TIMELINE.map((step, index) => {
            const done = index <= currentStep;
            // Quelques pulsations à l’arrivée au statut prêt, puis l’état reste lisible.
            const ready = done && index === currentStep && order.status === "prete";
            return (
              <li key={step} className="flex items-center gap-3">
                <span
                  // La clé change quand l'étape s'allume : l'animation se joue
                  // à ce moment-là, en cascade au premier affichage.
                  key={done ? "fait" : "a-venir"}
                  style={done ? { animationDelay: `${index * 70}ms` } : undefined}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    done
                      ? `${ready ? "animate-ready-ring" : "animate-step-in"} bg-brand text-white`
                      : "bg-brand-soft text-muted"
                  }`}
                >
                  {index + 1}
                </span>
                <span className={done ? "font-semibold" : "text-muted"}>{STATUS_LABELS[step]}</span>
              </li>
            );
          })}
        </ol>
      )}

      <section className="card-float-sm mt-8 rounded-3xl bg-surface p-5">
        <div className="flex items-center justify-between text-sm text-muted">
          <span className="font-semibold text-foreground">{order.tableName}</span>
          <span>Mise à jour {formatTime(order.updatedAt)}</span>
        </div>
        <ul className="mt-4 space-y-2">
          {order.lines.map((line, index) => (
            <li key={`${line.menuItemId}-${index}`} className="flex justify-between gap-4">
              <span>
                {line.quantity} × {line.name}
                {line.options && line.options.length > 0 && (
                  <span className="block text-sm text-muted">{optionsLabel(line.options)}</span>
                )}
              </span>
              <span className="text-muted">{formatPrice(line.unitPrice * line.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.note && (
          <p className="mt-4 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand">
            {order.note}
          </p>
        )}
        <div className="mt-4 flex justify-between rounded-2xl bg-brand-soft px-3.5 py-3 font-bold text-brand">
          <span>{order.paymentStatus === "paye" ? copy.paidOnline : copy.total}</span>
          <span>{formatPrice(order.total)}</span>
        </div>
        {order.tip > 0 && (
          <div className="mt-2 flex justify-between px-1 text-sm text-muted">
            <span>{copy.tipLabel}</span>
            <span>{formatPrice(order.tip)}</span>
          </div>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={menuHref}
          className="inline-block rounded-full bg-surface px-5 py-3 font-semibold transition hover:bg-brand-soft hover:text-brand"
        >
          {copy.orderSomethingElse}
        </Link>
        {order.tableId && order.paymentStatus === "paye" && (
          <Link
            href={withMenuLang(`/r/${restaurantSlug}/table/${order.tableId}/addition`, locale)}
            className="inline-block rounded-full bg-surface px-5 py-3 font-semibold transition hover:bg-brand-soft hover:text-brand"
          >
            {copy.tableBill}
          </Link>
        )}
      </div>

      {order.googleReviewUrl && order.status !== "annulee" && order.paymentStatus !== "rembourse" && (
        <GoogleReviewPrompt
          restaurantSlug={restaurantSlug}
          reviewUrl={order.googleReviewUrl}
          locale={locale}
        />
      )}
    </main>
  );
}
