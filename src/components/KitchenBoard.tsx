"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import KitchenTickets from "@/components/KitchenTickets";
import { api } from "@/lib/client";
import { createLiveRequestGate } from "@/lib/live-request";
import { formatPrice, formatTime, minutesSince } from "@/lib/format";
import {
  SERVICE_STATE_EVENT,
  kitchenPollDelayMs,
  kitchenWakeDelayMs,
  type ServiceClock,
} from "@/lib/live-poll";
import type { KitchenOrder } from "@/lib/kitchen-order";
import { STATUS_LABELS, type OrderStatus } from "@/lib/types";

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  recue: { status: "en_preparation", label: "Démarrer la préparation" },
  en_preparation: { status: "prete", label: "Marquer prête" },
  prete: { status: "servie", label: "Marquer servie" },
};

const FRESH_HIGHLIGHT_MS = 2400;

// Choix propre à chaque appareil : seule la tablette reliée à l'imprimante
// l'active. Désactivé par défaut.
const AUTO_PRINT_KEY = "wgk-impression-auto";
const AUTO_PRINT_EVENT = "wgk-impression-auto";

function readAutoPrint(): boolean {
  try {
    return window.localStorage.getItem(AUTO_PRINT_KEY) === "oui";
  } catch {
    // Stockage indisponible (navigation privée stricte) : reste désactivé.
    return false;
  }
}

function subscribeAutoPrint(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(AUTO_PRINT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUTO_PRINT_EVENT, onChange);
  };
}

function saveAutoPrint(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTO_PRINT_KEY, enabled ? "oui" : "non");
  } catch {
    // Sans stockage, le choix ne survit pas au rechargement.
  }
  window.dispatchEvent(new Event(AUTO_PRINT_EVENT));
}

const OPEN_STATUSES: OrderStatus[] = ["recue", "en_preparation", "prete"];

const BADGE_STYLES: Record<OrderStatus, string> = {
  recue: "bg-amber-100 text-amber-800",
  en_preparation: "bg-sky-100 text-sky-800",
  prete: "bg-emerald-100 text-emerald-800",
  servie: "bg-stone-100 text-stone-600",
  annulee: "bg-red-100 text-red-700",
};

/** Carillon de trois notes montantes, assez distinct pour couvrir une cuisine. */
function playChime(context: AudioContext) {
  context.resume().catch(() => {});
  const start = context.currentTime + 0.02;
  [880, 1175, 1568].forEach((frequency, index) => {
    const at = start + index * 0.16;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.5);
  });
}

export default function KitchenBoard({
  initialOrders,
  serviceControls,
  initialService,
}: {
  initialOrders: KitchenOrder[];
  /** Interrupteur des commandes, à portée de main pendant le service. */
  serviceControls?: ReactNode;
  /** Horaires et pause au chargement : hors service, on n'interroge plus la base. */
  initialService: ServiceClock;
}) {
  const [orders, setOrders] = useState<KitchenOrder[]>(initialOrders);
  const [showArchive, setShowArchive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const pendingRef = useRef(new Set<string>());
  const gate = useRef(createLiveRequestGate());
  // Commandes arrivées depuis l'ouverture de l'écran : surlignées quelques
  // secondes pour que la cuisine les repère tout de suite.
  const knownIds = useRef(new Set(initialOrders.map((order) => order.id)));
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  // Le navigateur n'autorise le son qu'après un geste : le carillon s'active
  // d'un toucher sur « Activer le son », en début de service.
  const audio = useRef<AudioContext | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  // Impression des tickets, facultative. Un ticket en cours d'impression n'est
  // jamais relancé : les commandes arrivées entre-temps attendent le suivant.
  const [printing, setPrinting] = useState<KitchenOrder[]>([]);
  const printingRef = useRef<KitchenOrder[]>([]);
  const pendingPrint = useRef<KitchenOrder[]>([]);
  const autoPrint = useSyncExternalStore(subscribeAutoPrint, readAutoPrint, () => false);
  const [service, setService] = useState<ServiceClock>(initialService);
  // Le premier affichage a déjà les commandes. Les changements suivants
  // (réouverture, retour sur l'onglet) rechargent tout de suite.
  const pollMounted = useRef(false);
  const autoPrintRef = useRef(autoPrint);
  useEffect(() => {
    autoPrintRef.current = autoPrint;
  }, [autoPrint]);

  const requestPrint = useCallback((list: KitchenOrder[]) => {
    if (list.length === 0) return;
    if (printingRef.current.length > 0) {
      pendingPrint.current = [...pendingPrint.current, ...list];
      return;
    }
    printingRef.current = list;
    setPrinting(list);
  }, []);

  const printDone = useCallback(() => {
    const next = pendingPrint.current;
    pendingPrint.current = [];
    printingRef.current = next;
    setPrinting(next);
  }, []);

  function toggleAutoPrint() {
    saveAutoPrint(!autoPrint);
  }

  useEffect(() => {
    const context = audio;
    return () => {
      context.current?.close().catch(() => {});
      context.current = null;
    };
  }, []);

  function toggleSound() {
    if (audio.current) {
      audio.current.close().catch(() => {});
      audio.current = null;
      setSoundOn(false);
      return;
    }
    audio.current = new AudioContext();
    setSoundOn(true);
    playChime(audio.current);
  }

  const refresh = useCallback(async () => {
    if (pendingRef.current.size) return;
    const request = gate.current.start();
    if (!request) return;
    try {
      const data = await api<{ orders: KitchenOrder[] }>("/api/admin/orders?scope=kitchen", { signal: request.signal });
      if (!request.isCurrent() || request.signal.aborted) return;
      const arrived = data.orders
        .map((order) => order.id)
        .filter((id) => !knownIds.current.has(id));
      if (arrived.length > 0) {
        if (audio.current) {
          try { playChime(audio.current); } catch { /* Le son ne bloque jamais les commandes. */ }
        }
        if (autoPrintRef.current) {
          // Plus ancienne d'abord, dans l'ordre où la cuisine les traitera.
          requestPrint(
            data.orders
              .filter((order) => arrived.includes(order.id))
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
          );
        }
        arrived.forEach((id) => knownIds.current.add(id));
        setFreshIds((current) => new Set([...current, ...arrived]));
        setTimeout(() => {
          setFreshIds((current) => {
            const next = new Set(current);
            arrived.forEach((id) => next.delete(id));
            return next;
          });
        }, FRESH_HIGHLIGHT_MS);
      }
      setOrders(data.orders);
      setError(null);
      setLastSync(new Date());
    } catch (cause) {
      if (request.isCurrent()) setError((cause as Error).message);
    } finally {
      request.finish();
    }
  }, [requestPrint]);

  useEffect(() => {
    function onService(event: Event) {
      const detail = (event as CustomEvent<ServiceClock>).detail;
      if (!detail || typeof detail.ordersPaused !== "boolean") return;
      setService({
        ordersPaused: detail.ordersPaused,
        openingHours: detail.openingHours ?? null,
      });
    }
    window.addEventListener(SERVICE_STATE_EVENT, onService);
    return () => window.removeEventListener(SERVICE_STATE_EVENT, onService);
  }, []);

  const hasActiveOrders = orders.some((order) => OPEN_STATUSES.includes(order.status));

  // Pas de rafraîchissement au premier affichage : la page apporte déjà
  // les commandes. Ensuite, seulement tant que l'onglet est visible et que
  // le restaurant prend des commandes ou qu’une commande reste active. Hors horaires, un minuteur local
  // attend l'ouverture sans rien demander au serveur.
  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;

    function clearTimer() {
      if (timer === undefined) return;
      window.clearInterval(timer);
      window.clearTimeout(timer);
      timer = undefined;
    }

    function arm(immediate: boolean) {
      clearTimer();
      if (stopped) return;
      const visible = document.visibilityState === "visible";
      const now = new Date();
      const delay = kitchenPollDelayMs(service, visible, now, hasActiveOrders);
      if (delay != null) {
        if (immediate) refresh();
        timer = window.setTimeout(() => arm(true), delay);
        return;
      }
      const wake = kitchenWakeDelayMs(service, visible, now);
      if (wake == null) return;
      timer = window.setTimeout(() => arm(true), wake);
    }

    const immediate = pollMounted.current;
    pollMounted.current = true;
    arm(immediate);
    function onVisibility() {
      if (document.visibilityState !== "visible") gate.current.invalidate();
      arm(document.visibilityState === "visible");
    }
    function onOnline() { if (document.visibilityState === "visible") void refresh(); }
    function onOffline() { setError("Connexion interrompue."); }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibility);
    const requests = gate.current;
    return () => {
      stopped = true;
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      requests.invalidate();
    };
  }, [refresh, service, hasActiveOrders]);

  async function changeStatus(orderId: string, status: OrderStatus) {
    const target = orders.find((order) => order.id === orderId);
    if (!target || pendingRef.current.has(orderId)) return;
    if (
      status === "annulee" &&
      target?.payment?.status === "paye" &&
      !window.confirm(
        `Annuler la commande n° ${target.reference} et rembourser ${formatPrice(target.payment.total + target.payment.tip)} au client ?`,
      )
    ) {
      return;
    }
    pendingRef.current.add(orderId);
    setPendingIds(new Set(pendingRef.current));
    setActionError(null);
    gate.current.invalidate();
    try {
      const confirmed = await api<{ status: OrderStatus }>(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ status, expectedStatus: target.status }),
        signal: AbortSignal.timeout(20_000),
      });
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status: confirmed.status } : order));
    } catch (cause) {
      setActionError((cause as Error).message || "Mise à jour non confirmée. Vérifiez le statut affiché.");
    } finally {
      pendingRef.current.delete(orderId);
      setPendingIds(new Set(pendingRef.current));
      void refresh();
    }
  }

  const visible = orders.filter((order) =>
    showArchive ? !OPEN_STATUSES.includes(order.status) : OPEN_STATUSES.includes(order.status),
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Écran cuisine</h1>
          <p className="mt-1 text-sm text-muted">
            Mise à jour toutes les 5 secondes pendant le service ou tant qu’une commande reste en cours.
            En dehors du service, actualisez manuellement si besoin.
          </p>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            className={`mt-3 min-h-11 rounded-full px-4 text-sm font-semibold ${
              soundOn ? "bg-brand-soft text-brand" : "card-float-sm bg-brand text-white"
            }`}
          >
            {soundOn ? "🔔 Son activé · toucher pour couper" : "🔕 Activer le son des nouvelles commandes"}
          </button>
          <button
            type="button"
            onClick={toggleAutoPrint}
            aria-pressed={autoPrint}
            className={`mt-2 block min-h-11 rounded-full px-4 text-sm font-semibold ${
              autoPrint ? "bg-brand-soft text-brand" : "bg-surface text-foreground/80"
            }`}
          >
            {autoPrint
              ? "🖨️ Tickets automatiques · toucher pour couper"
              : "🖨️ Imprimer les tickets automatiquement"}
          </button>
          {autoPrint && (
            <p className="mt-1 max-w-md text-xs text-muted">
              Sur cet appareil uniquement. Le navigateur peut demander de confirmer chaque ticket ;
              sur ordinateur, Chrome sait imprimer sans confirmation (option « kiosk-printing »).
            </p>
          )}
        </div>
        <div className="flex gap-2 rounded-full bg-surface p-1">
          <button
            type="button"
            onClick={() => setShowArchive(false)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold transition ${
              showArchive ? "text-muted" : "bg-brand text-white"
            }`}
          >
            En cours
          </button>
          <button
            type="button"
            onClick={() => setShowArchive(true)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold transition ${
              showArchive ? "bg-brand text-white" : "text-muted"
            }`}
          >
            Terminées (7 jours)
          </button>
        </div>
      </div>

      {serviceControls && <div className="mt-5">{serviceControls}</div>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" className={error ? "font-semibold text-red-600" : "text-muted"}>
          {error ? "Synchronisation interrompue : les commandes affichées peuvent être anciennes." : lastSync ? `Dernière synchronisation : ${lastSync.toLocaleTimeString("fr-FR")}` : "Commandes chargées"}
        </p>
        <button type="button" onClick={() => void refresh()} disabled={pendingIds.size > 0} className="rounded-full border border-line px-4 py-2 font-semibold text-brand disabled:opacity-50">Actualiser</button>
      </div>
      {actionError && <p role="alert" className="mt-2 text-sm text-red-600">{actionError}</p>}

      {visible.length === 0 ? (
        <p className="py-20 text-center text-muted">
          {showArchive ? "Aucune commande terminée." : "Aucune commande en cours."}
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {visible.map((order) => {
            const next = NEXT_STATUS[order.status];
            return (
              <li
                key={order.id}
                className={`card-float-sm rounded-3xl bg-surface p-5 ${
                  freshIds.has(order.id) ? "animate-new-order" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">
                      {order.tableName} · n° {order.reference}
                    </p>
                    <p className="text-sm text-muted">
                      {formatTime(order.createdAt)} · il y a {minutesSince(order.createdAt)} min
                    </p>
                  </div>
                  <span
                    key={order.status}
                    className={`motion-feedback rounded-full px-3 py-1 text-xs font-bold ${BADGE_STYLES[order.status]}`}
                  >
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>

                <ul className="mt-4 space-y-1.5">
                  {order.lines.map((line, index) => (
                    <li key={`${line.menuItemId}-${index}`} className="flex justify-between gap-4">
                      <span>
                        <span className="font-semibold text-brand">{line.quantity}×</span>{" "}
                        {line.name}
                        {line.options && line.options.length > 0 && (
                          <span className="block text-sm font-semibold text-amber-800">
                            {line.options.map((option) => option.choice).join(", ")}
                          </span>
                        )}
                      </span>
                      {line.unitPrice !== null && (
                        <span className="text-sm text-muted">
                          {formatPrice(line.unitPrice * line.quantity)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>

                {order.note && (
                  <p className="mt-3 rounded-2xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand">
                    {order.note}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  {order.payment && (
                    <span className="flex items-center gap-2 font-bold">
                      {formatPrice(order.payment.total)}
                      {order.payment.tip > 0 && (
                        <span className="text-sm font-medium text-muted">
                          + {formatPrice(order.payment.tip)} de pourboire
                        </span>
                      )}
                      {order.payment.status === "paye" && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          Payée
                        </span>
                      )}
                      {order.payment.status === "rembourse" && (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                          Remboursée
                        </span>
                      )}
                    </span>
                  )}
                  <div className="flex flex-1 flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => requestPrint([order])}
                      className="min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:bg-brand-soft hover:text-brand"
                    >
                      Imprimer
                    </button>
                    {OPEN_STATUSES.includes(order.status) &&
                      order.canCancel && (
                      <button
                        type="button"
                        disabled={pendingIds.has(order.id) || Boolean(error)}
                        onClick={() => changeStatus(order.id, "annulee")}
                        className="min-h-11 rounded-full px-4 text-sm font-medium text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        Annuler
                      </button>
                    )}
                    {next && (
                      <button
                        type="button"
                        disabled={pendingIds.has(order.id) || Boolean(error)}
                        onClick={() => changeStatus(order.id, next.status)}
                        className="min-h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-strong"
                      >
                        {next.label}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <KitchenTickets orders={printing} onDone={printDone} />
    </main>
  );
}
