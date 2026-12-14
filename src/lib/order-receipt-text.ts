import { eurosToCents } from "./bill";
import { BRAND_NAME } from "./brand";
import { formatPrice, formatTime } from "./format";
import { optionsLabel } from "./menu-options";
import type { Order } from "./types";

/**
 * Texte du reçu client. Le montant « payé en ligne » est celui encaissé
 * par Stripe (plats + pourboire). Le pourboire reste une ligne à part.
 */
export function orderReceiptMessage(
  order: Order,
  restaurantName: string,
  trackingUrl: string,
): { subject: string; text: string } | null {
  if (!order.customerEmail) return null;

  const lines = order.lines
    .map((line) => {
      const options = optionsLabel(line.options);
      return (
        `  ${line.quantity} × ${line.name} — ${formatPrice(line.unitPrice * line.quantity)}` +
        (options ? `\n      ${options}` : "")
      );
    })
    .join("\n");

  const note = order.note ? `\nVotre précision : ${order.note}\n` : "";

  return {
    subject: `Votre commande n° ${order.reference} — ${restaurantName}`,
    text:
      `Bonjour,\n\n` +
      `${restaurantName} a bien reçu votre commande n° ${order.reference}, ` +
      `passée à ${formatTime(order.createdAt)} (${order.tableName}).\n\n` +
      `${lines}\n\n` +
      `${receiptTotals(order)}\n` +
      `${note}\n` +
      `Suivez la préparation en direct ici :\n${trackingUrl}\n\n` +
      `Bon appétit !\n\n— ${BRAND_NAME}`,
  };
}

function receiptTotals(order: Order): string {
  if (order.paymentStatus === "paye" && order.tip > 0) {
    const charged = (eurosToCents(order.total) + eurosToCents(order.tip)) / 100;
    return `Payé en ligne : ${formatPrice(charged)}\nDont pourboire : ${formatPrice(order.tip)}`;
  }
  const head = `${order.paymentStatus === "paye" ? "Payé en ligne" : "Total"} : ${formatPrice(order.total)}`;
  if (order.tip > 0) return `${head}\nPourboire : ${formatPrice(order.tip)}`;
  return head;
}
