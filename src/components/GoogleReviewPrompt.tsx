"use client";

import { MENU_COPY, type MenuLocale } from "@/lib/menu-locale";

/** Demande d'avis après une commande ou un paiement. N'interrompt pas le parcours. */
export default function GoogleReviewPrompt({
  restaurantSlug,
  reviewUrl,
  locale = "fr",
}: {
  restaurantSlug: string;
  reviewUrl: string;
  locale?: MenuLocale;
}) {
  const copy = MENU_COPY[locale];

  function track() {
    const url = `/api/r/${restaurantSlug}/avis`;
    try {
      if (navigator.sendBeacon?.(url, new Blob(["{}"], { type: "application/json" }))) return;
    } catch {
      // Le clic ouvre quand même l'avis.
    }
    void fetch(url, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  }

  return (
    <aside className="card-float-sm mt-6 rounded-3xl bg-surface p-5">
      <p className="font-bold">{copy.reviewPromptTitle}</p>
      <p className="mt-1 text-sm text-muted">{copy.reviewPromptText}</p>
      <a
        href={reviewUrl}
        target="_blank"
        rel="noreferrer"
        onClick={track}
        className="mt-4 inline-flex min-h-12 items-center rounded-full bg-brand px-5 font-semibold text-white"
      >
        {copy.reviewPromptAction}
      </a>
    </aside>
  );
}
