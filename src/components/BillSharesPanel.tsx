"use client";

import { useEffect, useState } from "react";
import { shareStatusLabel, shareTitle, type DashboardShareGroup, type PublicShare } from "@/lib/bill-split";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import { LIVE_POLL_MS } from "@/lib/live-poll";

type Response = { groups: DashboardShareGroup[]; history?: DashboardShareGroup[] };

function money(cents: number): string {
  return formatPrice(cents / 100);
}

function badge(status: PublicShare["status"]): string {
  if (status === "paye") return "bg-emerald-100 text-emerald-800";
  if (status === "echec") return "bg-red-100 text-red-700";
  return "bg-amber-100 text-amber-800";
}

function ShareGroups({
  groups,
  canRelease,
  pending,
  onCancel,
}: {
  groups: DashboardShareGroup[];
  canRelease: boolean;
  pending: string | null;
  onCancel: (paymentId: string) => void;
}) {
  return (
    <div className="mt-4 space-y-5">
      {groups.map((group) => (
        <div key={group.key}>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{group.tableName}</p>
          <ul className="mt-2 space-y-2">
            {group.shares.map((share) => (
              <li key={share.id} className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  <span className="font-semibold">{shareTitle(share)}</span>
                  <span className="mt-0.5 block text-sm text-muted">
                    {money(share.amountCents)}
                    {share.tipCents > 0 ? ` · pourboire ${money(share.tipCents)}` : ""}
                  </span>
                </p>
                <span className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${badge(share.status)}`}>
                    {shareStatusLabel(share.status)}
                  </span>
                  {canRelease && share.groupId && share.status !== "paye" && (
                    <button
                      type="button"
                      disabled={pending === share.id}
                      onClick={() => onCancel(share.id)}
                      className="min-h-11 rounded-full px-3 text-sm font-medium text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      Libérer
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Suivi des parts pour la salle. Pendant le partage : payée, en attente, échec.
 * Une table déjà réglée reste dans l'historique du jour.
 */
export default function BillSharesPanel() {
  const [groups, setGroups] = useState<DashboardShareGroup[] | null>(null);
  const [history, setHistory] = useState<DashboardShareGroup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function refresh() {
      try {
        const data = await api<Response>("/api/admin/bill-shares");
        if (!active) return;
        setGroups(data.groups);
        setHistory(data.history ?? []);
        setError(null);
      } catch (cause) {
        if (active) setError((cause as Error).message);
      }
    }

    function arm() {
      if (timer !== undefined) window.clearInterval(timer);
      if (!active || document.visibilityState !== "visible") return;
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
      } else if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  async function cancel(paymentId: string) {
    if (!window.confirm("Libérer cette part ? Le montant redevient payable autrement.")) return;
    setPending(paymentId);
    setError(null);
    try {
      await api("/api/admin/bill-shares", {
        method: "POST",
        body: JSON.stringify({ action: "cancel", paymentId }),
      });
      const data = await api<Response>("/api/admin/bill-shares");
      setGroups(data.groups);
      setHistory(data.history ?? []);
    } catch (cause) {
      setError((cause as Error).message);
    }
    setPending(null);
  }

  const open = groups ?? [];
  if (groups === null) {
    return error ? <p className="mt-8 text-sm text-red-600">{error}</p> : null;
  }
  if (open.length === 0 && history.length === 0) {
    return error ? <p className="mt-8 text-sm text-red-600">{error}</p> : null;
  }

  return (
    <>
      {open.length > 0 && (
        <section className="card-float-sm mt-8 rounded-3xl bg-surface p-5">
          <h2 className="font-bold">Parts de l&apos;addition</h2>
          <p className="mt-1 text-sm text-muted">
            Chaque part a son paiement. La table est réglée seulement lorsque toutes sont payées.
          </p>
          <ShareGroups groups={open} canRelease pending={pending} onCancel={cancel} />
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </section>
      )}
      {history.length > 0 && (
        <section className="card-float-sm mt-8 rounded-3xl bg-surface p-5">
          <h2 className="font-bold">Historique des parts</h2>
          <p className="mt-1 text-sm text-muted">
            Tables réglées aujourd&apos;hui. Le récapitulatif reste visible une fois l&apos;addition close.
          </p>
          <ShareGroups groups={history} canRelease={false} pending={pending} onCancel={cancel} />
          {open.length === 0 && error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </section>
      )}
    </>
  );
}
