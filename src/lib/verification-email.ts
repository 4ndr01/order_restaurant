/** Texte du lien de confirmation. Sans accès à la base : testable tel quel. */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function verificationMessage(input: { brand: string; link: string }): {
  subject: string;
  text: string;
  html: string;
} {
  const { brand, link } = input;
  const subject = `Confirmez votre adresse email — ${brand}`;
  const text =
    `Bonjour,\n\n` +
    `Confirmez votre adresse email pour votre espace restaurant ${brand}.\n\n` +
    `${link}\n\n` +
    `Ce lien est valable 72 heures. Votre accès et votre essai restent ouverts ` +
    `même sans cette confirmation.\n\n` +
    `Si vous n'avez pas créé de compte, ignorez cet email.\n\n` +
    `— L'équipe ${brand}`;
  const safeBrand = escapeHtml(brand);
  const safeLink = escapeHtml(link);
  const html =
    `<p>Bonjour,</p>` +
    `<p>Confirmez votre adresse email pour votre espace restaurant ${safeBrand}.</p>` +
    `<p><a href="${safeLink}">Confirmer mon adresse email</a></p>` +
    `<p>Ce lien est valable 72 heures. Votre accès et votre essai restent ouverts ` +
    `même sans cette confirmation.</p>` +
    `<p>Si vous n'avez pas créé de compte, ignorez cet email.</p>` +
    `<p>— L'équipe ${safeBrand}</p>`;
  return { subject, text, html };
}
