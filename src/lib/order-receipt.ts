import "server-only";
import { sendEmail } from "./email";
import { orderReceiptMessage } from "./order-receipt-text";
import type { Order } from "./types";

/**
 * Récapitulatif envoyé au client qui a laissé son email : reçu de paiement
 * quand il a payé en ligne, simple accusé de réception quand il règle en salle.
 */
export async function sendOrderReceipt(
  order: Order,
  restaurantName: string,
  trackingUrl: string,
): Promise<void> {
  const message = orderReceiptMessage(order, restaurantName, trackingUrl);
  if (!message || !order.customerEmail) return;

  await sendEmail({
    to: order.customerEmail,
    subject: message.subject,
    text: message.text,
  });
}
