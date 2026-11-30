"use client";

import { useState } from "react";
import { api } from "@/lib/client";

export default function EmailVerificationBanner() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="print-hidden border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3">
        <p className="text-sm font-semibold text-amber-950">
          Votre adresse email n&apos;est pas encore confirmée. Le lien est dans votre boîte de
          réception. L&apos;espace et l&apos;essai restent ouverts.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setPending(true);
            setMessage(null);
            void api("/api/auth/verify-email/resend", { method: "POST" })
              .then(() => setMessage("Un nouveau lien vient d'être envoyé."))
              .catch((cause: Error) => setMessage(cause.message))
              .finally(() => setPending(false));
          }}
          className="inline-flex min-h-11 items-center rounded-full bg-amber-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Envoi…" : "Renvoyer le lien"}
        </button>
      </div>
      {message && (
        <p className="mx-auto w-full max-w-5xl px-5 pb-3 text-sm text-amber-950">{message}</p>
      )}
    </div>
  );
}
