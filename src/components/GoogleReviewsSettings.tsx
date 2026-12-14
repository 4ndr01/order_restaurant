"use client";

import { useState } from "react";
import { api } from "@/lib/client";

export type GoogleReviewsState = {
  enabled: boolean;
  link: string;
  city: string;
  clicks: number;
  lookupAvailable: boolean;
  isDemo: boolean;
};

/** Lien d'avis Google, dans le tableau de bord du restaurant. */
export default function GoogleReviewsSettings({ initial }: { initial: GoogleReviewsState }) {
  const [state, setState] = useState(initial);
  const [link, setLink] = useState(initial.link);
  const [city, setCity] = useState(initial.city);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const linkMissing = state.enabled && !state.link;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const next = await api<GoogleReviewsState>("/api/admin/google-reviews", {
        method: "PATCH",
        body: JSON.stringify({ enabled: state.enabled, link, city }),
      });
      setState(next);
      setLink(next.link);
      setCity(next.city);
      setSaved(true);
    } catch (cause) {
      setError((cause as Error).message);
    }
    setPending(false);
  }

  return (
    <section className="card-float mt-8 rounded-3xl bg-surface p-6">
      <form onSubmit={save}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-bold">Avis Google</h2>
            <p className="mt-1 text-sm text-muted">
              Après une commande, et surtout après un paiement, le client peut laisser un avis.
              {state.isDemo
                ? " Sur la démonstration, le bouton s'affiche seulement si un lien est enregistré. L'email d'invitation n'est pas envoyé."
                : " S'il a indiqué son email, une invitation part environ deux minutes après un paiement confirmé."}{" "}
              Le parcours de commande n&apos;est jamais bloqué.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.enabled}
            onClick={() => {
              setState((current) => ({ ...current, enabled: !current.enabled }));
              setSaved(false);
            }}
            className={`mt-1 flex h-8 w-14 shrink-0 items-center rounded-full px-1 transition ${
              state.enabled ? "bg-brand" : "bg-stone-300"
            }`}
          >
            <span
              className={`h-6 w-6 rounded-full bg-white transition ${state.enabled ? "translate-x-6" : ""}`}
            />
            <span className="sr-only">
              {state.enabled ? "Désactiver les avis Google" : "Activer les avis Google"}
            </span>
          </button>
        </div>

        <p className="mt-3 text-sm font-semibold">{state.enabled ? "Activé" : "Désactivé"}</p>
        <p className="mt-1 text-sm text-muted">
          {state.clicks} {state.clicks === 1 ? "clic" : "clics"} sur le bouton d&apos;avis.
        </p>

        <label className="mt-4 block text-sm">
          <span className="font-medium text-muted">Lien d&apos;avis ou identifiant du lieu</span>
          <input
            value={link}
            onChange={(event) => {
              setLink(event.target.value);
              setSaved(false);
            }}
            placeholder="https://g.page/r/…/review"
            autoComplete="off"
            spellCheck={false}
            className="mt-1.5 w-full rounded-2xl bg-brand-soft px-3.5 py-2.5"
          />
        </label>
        <p className="mt-2 text-sm text-muted">
          Dans Google Business Profile, ouvrez «&nbsp;Demander des avis&nbsp;» et copiez le lien.
          Vous pouvez coller ce lien (https://g.page/r/…/review ou
          https://search.google.com/local/writereview?placeid=…) ou seulement le Place ID : il
          sera transformé en lien d&apos;avis.
        </p>

        <label className="mt-4 block text-sm">
          <span className="font-medium text-muted">Ville</span>
          <input
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              setSaved(false);
            }}
            placeholder="Lyon"
            autoComplete="address-level2"
            maxLength={80}
            className="mt-1.5 w-full rounded-2xl bg-brand-soft px-3.5 py-2.5"
          />
        </label>
        <p className="mt-2 text-sm text-muted">
          Sert seulement si le lien manque
          {state.lookupAvailable
            ? " : au prochain paiement, le lieu peut être retrouvé à partir du nom du restaurant et de la ville."
            : ". La recherche automatique n'est pas configurée sur le serveur : sans lien collé, l'email d'invitation ne part pas."}
        </p>

        {linkMissing && (
          <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Le lien d&apos;avis manque. Le bouton client et l&apos;email d&apos;invitation restent
            inactifs tant qu&apos;il n&apos;est pas enregistré.
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-12 items-center rounded-full bg-brand px-6 font-semibold text-white disabled:opacity-50"
          >
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
          {saved && <p className="text-sm font-semibold text-brand">Enregistré</p>}
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </form>
    </section>
  );
}
