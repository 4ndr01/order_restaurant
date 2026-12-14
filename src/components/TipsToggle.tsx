"use client";

import { useState } from "react";
import { api } from "@/lib/client";

/** Interrupteur du pourboire, dans les réglages de paiement du restaurant. */
export default function TipsToggle({ enabled }: { enabled: boolean }) {
  const [on, setOn] = useState(enabled);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setPending(true);
    setError(null);
    const next = !on;
    try {
      const result = await api<{ tipsEnabled: boolean }>("/api/admin/tips", {
        method: "PATCH",
        body: JSON.stringify({ enabled: next }),
      });
      setOn(result.tipsEnabled);
    } catch (cause) {
      setError((cause as Error).message);
    }
    setPending(false);
  }

  return (
    <section className="card-float mt-6 rounded-3xl bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-bold">Pourboire</h2>
          <p className="mt-1 text-sm text-muted">
            Désactivé par défaut. Si vous l&apos;activez, le client choisit 5&nbsp;%, 10&nbsp;%
            ou 15&nbsp;% du montant qu&apos;il paie, un montant libre, ou «&nbsp;Sans
            pourboire&nbsp;». Le pourboire est versé sur votre compte Stripe avec le paiement,
            sans commission We Good Kim, et il apparaît à part dans vos récapitulatifs.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          disabled={pending}
          onClick={toggle}
          className={`mt-1 flex h-8 w-14 shrink-0 items-center rounded-full px-1 transition ${
            on ? "bg-brand" : "bg-stone-300"
          } disabled:opacity-50`}
        >
          <span className={`h-6 w-6 rounded-full bg-white transition ${on ? "translate-x-6" : ""}`} />
          <span className="sr-only">{on ? "Désactiver le pourboire" : "Activer le pourboire"}</span>
        </button>
      </div>
      <p className="mt-3 text-sm font-semibold">{on ? "Activé" : "Désactivé"}</p>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
