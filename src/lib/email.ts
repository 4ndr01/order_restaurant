import "server-only";

/**
 * Envoi d'emails via l'API HTTP de Resend (pas de dépendance à installer).
 *
 * Sans RESEND_API_KEY, l'envoi échoue en le signalant dans les logs du
 * serveur : les pages appelantes ne doivent pas exposer cet échec au
 * visiteur, pour ne pas révéler l'état de configuration du service.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  /** Version HTML facultative. Le texte reste toujours envoyé. */
  html?: string;
  /** Adresse de réponse, distincte de l'expéditeur. */
  replyTo?: string;
  /**
   * Envoi différé chez Resend (ISO 8601). Le message survit à un redémarrage
   * du service : c'est Resend qui le tient jusqu'à l'heure dite.
   */
  scheduledAt?: string;
  /**
   * Même clé et même contenu : Resend ne crée pas un second email.
   * Une clé déjà utilisée avec un autre contenu répond 409.
   */
  idempotencyKey?: string;
};

export class EmailRejected extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "EmailRejected";
    this.status = status;
  }
}

export type SendEmailResult = { id: string | null; duplicate: boolean };

export async function sendEmail(message: EmailMessage): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error(
      "RESEND_API_KEY manquant : impossible d'envoyer l'email. Ajoutez la clé dans les " +
        "variables d'environnement du service.",
    );
  }

  const from = process.env.EMAIL_FROM ?? "onboarding@resend.dev";

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(message.idempotencyKey ? { "Idempotency-Key": message.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      ...(message.scheduledAt ? { scheduled_at: message.scheduledAt } : {}),
    }),
  });

  if (response.status === 409 && message.idempotencyKey) {
    return { id: null, duplicate: true };
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new EmailRejected(
      response.status,
      `Envoi d'email refusé par Resend (${response.status}) : ${detail}`,
    );
  }

  const payload = (await response.json().catch(() => null)) as { id?: unknown } | null;
  return { id: typeof payload?.id === "string" ? payload.id : null, duplicate: false };
}
