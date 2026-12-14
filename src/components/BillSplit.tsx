"use client";

import { useRef, useState } from "react";
import { MAX_EQUAL_PARTS, resolveTip, type PublicBill } from "@/lib/bill";
import { splitCustomAmounts, splitEqualAmounts, type PublicShare } from "@/lib/bill-split";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import { MENU_COPY, displayBillError, type MenuLocale } from "@/lib/menu-locale";

type BillPayload = PublicBill & {
  otherOpenOrders: number;
  googleReviewUrl?: string | null;
  shares?: PublicShare[];
};

const COPY = {
  fr: {
    title: "Répartir l'addition",
    intro: "Tout le monde voit ce qu'il doit. Chacun paie sa part, avec son propre pourboire.",
    equal: "Parts égales",
    amounts: "Montants",
    people: "Personnes",
    fewer: "Moins de personnes",
    more: "Plus de personnes",
    person: "Personne {n}",
    rest: "Le reste",
    recap: "Chacun doit",
    create: "Créer les parts",
    creating: "Création…",
    pay: "Payer",
    retry: "Réessayer",
    cancel: "Annuler le partage",
    cancelling: "Annulation…",
    paid: "Payée",
    pending: "En attente",
    failed: "Échouée",
    part: "Part {n}/{total}",
    amount: "Montant en euros",
    invalid: "Montant invalide.",
  },
  en: {
    title: "Split the bill",
    intro: "Everyone sees what they owe. Each person pays their share, with their own tip.",
    equal: "Equal shares",
    amounts: "Amounts",
    people: "People",
    fewer: "Fewer people",
    more: "More people",
    person: "Person {n}",
    rest: "The rest",
    recap: "Each person owes",
    create: "Create the shares",
    creating: "Creating…",
    pay: "Pay",
    retry: "Try again",
    cancel: "Cancel the split",
    cancelling: "Cancelling…",
    paid: "Paid",
    pending: "Pending",
    failed: "Failed",
    part: "Share {n}/{total}",
    amount: "Amount in euros",
    invalid: "Invalid amount.",
  },
  es: {
    title: "Dividir la cuenta",
    intro: "Cada uno ve lo que debe. Cada persona paga su parte, con su propia propina.",
    equal: "Partes iguales",
    amounts: "Importes",
    people: "Personas",
    fewer: "Menos personas",
    more: "Más personas",
    person: "Persona {n}",
    rest: "El resto",
    recap: "Cada uno debe",
    create: "Crear las partes",
    creating: "Creando…",
    pay: "Pagar",
    retry: "Reintentar",
    cancel: "Anular el reparto",
    cancelling: "Anulando…",
    paid: "Pagada",
    pending: "Pendiente",
    failed: "Fallida",
    part: "Parte {n}/{total}",
    amount: "Importe en euros",
    invalid: "Importe no válido.",
  },
  de: {
    title: "Rechnung teilen",
    intro: "Jede Person sieht, was sie schuldet. Jede zahlt ihren Teil, mit eigenem Trinkgeld.",
    equal: "Gleiche Teile",
    amounts: "Beträge",
    people: "Personen",
    fewer: "Weniger Personen",
    more: "Mehr Personen",
    person: "Person {n}",
    rest: "Der Rest",
    recap: "Jede Person zahlt",
    create: "Teile anlegen",
    creating: "Wird angelegt…",
    pay: "Zahlen",
    retry: "Erneut versuchen",
    cancel: "Teilung abbrechen",
    cancelling: "Wird abgebrochen…",
    paid: "Bezahlt",
    pending: "Offen",
    failed: "Fehlgeschlagen",
    part: "Teil {n}/{total}",
    amount: "Betrag in Euro",
    invalid: "Ungültiger Betrag.",
  },
} as const;

function money(cents: number): string {
  return formatPrice(cents / 100);
}

function parseEuroCents(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

function token(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `split${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function statusLabel(status: PublicShare["status"], copy: (typeof COPY)[MenuLocale]): string {
  if (status === "paye") return copy.paid;
  if (status === "echec") return copy.failed;
  return copy.pending;
}

export default function BillSplit({
  restaurantSlug,
  scope,
  locale,
  remainingCents,
  shares,
  legacyCheckout,
  tipsEnabled,
  tipPercent,
  tipCustomCents,
  onUpdated,
}: {
  restaurantSlug: string;
  scope: { orderId: string } | { tableId: string };
  locale: MenuLocale;
  remainingCents: number;
  shares: PublicShare[];
  legacyCheckout: boolean;
  tipsEnabled: boolean;
  tipPercent: number | null;
  tipCustomCents: number | null;
  onUpdated: (bill: BillPayload) => void;
}) {
  const copy = COPY[locale];
  const [mode, setMode] = useState<"equal" | "amounts">("equal");
  const [parts, setParts] = useState(2);
  const [heads, setHeads] = useState<string[]>([""]);
  const [busy, setBusy] = useState<"create" | "pay" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const clientToken = useRef<string | null>(null);
  const query = "orderId" in scope ? `order=${scope.orderId}` : `table=${scope.tableId}`;
  const scopeBody = "orderId" in scope ? { orderId: scope.orderId } : { tableId: scope.tableId };

  const open = shares.some((share) => share.status !== "paye");
  const groups = new Map<string, PublicShare[]>();
  for (const share of shares) {
    const key = share.groupId ?? share.id;
    const list = groups.get(key) ?? [];
    list.push(share);
    groups.set(key, list);
  }

  const equal = splitEqualAmounts(remainingCents, Math.min(parts, MAX_EQUAL_PARTS));
  const headCents = heads.map(parseEuroCents);
  const custom =
    headCents.every((amount): amount is number => amount != null)
      ? splitCustomAmounts(remainingCents, headCents)
      : null;
  const preview = mode === "equal" ? equal : custom;
  const maxPeople = Math.min(MAX_EQUAL_PARTS, Math.floor(remainingCents / 50));

  async function reload() {
    const data = await api<BillPayload>(`/api/r/${restaurantSlug}/addition?${query}`);
    onUpdated(data);
  }

  async function createPlan() {
    if (!preview || "error" in preview) return;
    setBusy("create");
    setError(null);
    if (!clientToken.current) clientToken.current = token();
    try {
      await api(`/api/r/${restaurantSlug}/addition/partage`, {
        method: "POST",
        body: JSON.stringify({
          ...scopeBody,
          mode,
          parts: mode === "equal" ? Math.min(parts, MAX_EQUAL_PARTS) : undefined,
          amountsCents: mode === "amounts" ? headCents : undefined,
          clientToken: clientToken.current,
        }),
      });
      clientToken.current = null;
      await reload();
    } catch (cause) {
      clientToken.current = null;
      setError((cause as Error).message);
      try {
        await reload();
      } catch {
        // Le message suffit.
      }
    }
    setBusy(null);
  }

  async function payShare(share: PublicShare) {
    setBusy("pay");
    setError(null);
    try {
      const result = await api<{ checkoutUrl?: string }>(`/api/r/${restaurantSlug}/addition/part`, {
        method: "POST",
        body: JSON.stringify({
          paymentId: share.id,
          tipPercent: tipsEnabled ? tipPercent : null,
          tipCents: tipsEnabled ? tipCustomCents : null,
        }),
      });
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      await reload();
    } catch (cause) {
      setError((cause as Error).message);
      try {
        await reload();
      } catch {
        // Le message suffit.
      }
    }
    setBusy(null);
  }

  async function cancelGroup(groupId: string) {
    setBusy("cancel");
    setError(null);
    try {
      await api(`/api/r/${restaurantSlug}/addition/part`, {
        method: "POST",
        body: JSON.stringify({ action: "cancel", groupId }),
      });
      await reload();
    } catch (cause) {
      setError((cause as Error).message);
    }
    setBusy(null);
  }

  if (shares.length === 0 && (legacyCheckout || remainingCents < 100)) return null;

  const tipBlocked = tipCustomCents != null && tipCustomCents < 0;

  return (
    <section className="card-float mt-4 rounded-3xl bg-surface p-5">
      <h2 className="font-bold">{copy.title}</h2>
      <p className="mt-1 text-sm text-muted">{copy.intro}</p>

      {[...groups.values()].map((group) => {
        const groupId = group[0]?.groupId;
        const owed = group.reduce((sum, share) => sum + share.amountCents, 0);
        return (
          <div key={groupId ?? group[0]?.id} className="mt-4">
            <p className="text-sm text-muted">
              {copy.recap} · {money(owed)}
            </p>
            <ul className="mt-2 space-y-2">
              {group.map((share) => {
                const tip = resolveTip({
                  tipsEnabled,
                  baseCents: share.amountCents,
                  percent: tipPercent,
                  customCents: tipCustomCents,
                });
                const extra = "tipCents" in tip ? tip.tipCents : 0;
                const n = (share.index ?? 0) + 1;
                const total = share.parts ?? group.length;
                return (
                  <li key={share.id} className="flex items-center justify-between gap-3">
                    <span>
                      <span className="font-medium">
                        {copy.part.replace("{n}", String(n)).replace("{total}", String(total))}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted">
                        {money(share.amountCents)}
                        {share.tipCents > 0 ? ` · ${money(share.tipCents)}` : ""}
                        {" · "}
                        {statusLabel(share.status, copy)}
                      </span>
                    </span>
                    {share.status !== "paye" && (
                      <button
                        type="button"
                        disabled={busy !== null || tipBlocked}
                        onClick={() => payShare(share)}
                        className="min-h-11 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {busy === "pay"
                          ? MENU_COPY[locale].openingPayment
                          : share.status === "echec"
                            ? copy.retry
                            : extra > 0
                              ? `${copy.pay} · ${money(share.amountCents + extra)}`
                              : copy.pay}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {groupId && open && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => cancelGroup(groupId)}
                className="mt-3 min-h-11 text-sm font-medium text-muted underline disabled:opacity-50"
              >
                {busy === "cancel" ? copy.cancelling : copy.cancel}
              </button>
            )}
          </div>
        );
      })}

      {!open && !legacyCheckout && remainingCents >= 100 && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label={copy.title}>
            {(
              [
                ["equal", copy.equal],
                ["amounts", copy.amounts],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  clientToken.current = null;
                  setMode(value);
                  setError(null);
                }}
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${
                  mode === value ? "bg-brand text-white" : "bg-background"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "equal" ? (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm">
                {copy.people} · {Math.min(parts, Math.max(maxPeople, 2))}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={copy.fewer}
                  onClick={() => setParts((current) => Math.max(2, current - 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft font-bold text-brand"
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={copy.more}
                  disabled={parts >= Math.min(maxPeople, MAX_EQUAL_PARTS)}
                  onClick={() => setParts((current) => Math.min(maxPeople, current + 1))}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft font-bold text-brand disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {heads.map((value, index) => (
                <li key={index}>
                  <label className="block text-sm">
                    <span className="text-muted">{copy.person.replace("{n}", String(index + 1))}</span>
                    <input
                      inputMode="decimal"
                      value={value}
                      onChange={(event) => {
                        clientToken.current = null;
                        const next = event.target.value;
                        setHeads((current) => current.map((item, i) => (i === index ? next : item)));
                      }}
                      placeholder="10,00"
                      className="mt-1.5 w-full rounded-2xl bg-background px-3.5 py-2.5"
                    />
                  </label>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {copy.person.replace("{n}", String(heads.length + 1))} · {copy.rest}
                </span>
                <span className="font-semibold">
                  {custom && !("error" in custom) ? money(custom.amounts.at(-1) ?? 0) : "—"}
                </span>
              </li>
              <li className="flex gap-2">
                <button
                  type="button"
                  aria-label={copy.fewer}
                  disabled={heads.length <= 1}
                  onClick={() => {
                    clientToken.current = null;
                    setHeads((current) => current.slice(0, -1));
                  }}
                  className="min-h-11 rounded-full bg-brand-soft px-4 text-sm font-semibold text-brand disabled:opacity-40"
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label={copy.more}
                  disabled={heads.length + 1 >= maxPeople}
                  onClick={() => {
                    clientToken.current = null;
                    setHeads((current) => [...current, ""]);
                  }}
                  className="min-h-11 rounded-full bg-brand-soft px-4 text-sm font-semibold text-brand disabled:opacity-40"
                >
                  +
                </button>
              </li>
            </ul>
          )}

          {preview && !("error" in preview) && (
            <ul className="mt-4 space-y-1 text-sm">
              {preview.amounts.map((amount, index) => (
                <li key={index} className="flex justify-between gap-3">
                  <span>{copy.person.replace("{n}", String(index + 1))}</span>
                  <span className="font-semibold">{money(amount)}</span>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={createPlan}
            disabled={busy !== null || !preview || "error" in preview || (mode === "amounts" && custom == null)}
            className="mt-4 min-h-12 w-full rounded-full bg-brand px-5 font-semibold text-white disabled:opacity-50"
          >
            {busy === "create" ? copy.creating : copy.create}
          </button>
          {mode === "amounts" && heads.some((value) => value.trim() !== "" && parseEuroCents(value) == null) && (
            <p className="mt-2 text-sm text-red-600">{copy.invalid}</p>
          )}
          {preview && "error" in preview && (mode === "equal" || custom) && (
            <p className="mt-2 text-sm text-red-600">{displayBillError(preview.error, locale)}</p>
          )}
        </>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{displayBillError(error, locale)}</p>}
    </section>
  );
}
