"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function VerifyEmailForm({ token }: { token: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);

  if (slug) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
        <h1 className="text-3xl font-extrabold tracking-tight">Adresse confirmée</h1>
        <p className="mt-4 rounded-2xl bg-brand-soft px-4 py-3.5 text-sm text-brand">
          Votre email est vérifié. Vous pouvez retourner à votre espace restaurant.
        </p>
        <Link
          href={`/r/${slug}/admin`}
          className="card-float mt-6 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong"
        >
          Ouvrir mon espace
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Confirmer mon email</h1>
      <p className="mt-2 text-muted">
        Ce lien confirme l&apos;adresse utilisée à l&apos;inscription. Votre accès n&apos;attend pas
        cette étape.
      </p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          void api<{ slug: string }>("/api/auth/verify-email", {
            method: "POST",
            body: JSON.stringify({ token }),
          })
            .then((result) => setSlug(result.slug))
            .catch((cause: Error) => {
              setError(cause.message);
              setPending(false);
            });
        }}
        className="card-float mt-8 min-h-14 w-full rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong disabled:opacity-50"
      >
        {pending ? "Confirmation…" : "Confirmer mon adresse email"}
      </button>
    </main>
  );
}
