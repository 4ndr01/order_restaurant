import { ensureSchema, sql } from "@/lib/db";
import { eligible, exportSale, type Sale } from "@/lib/premium-square";
import { getStripe } from "@/lib/stripe";
import { currentStripeMode } from "@/lib/stripe-mode";
import { cronSecretMatches, readCronSecret } from "@/lib/trial-email";

export async function POST(request: Request) {
  if (!cronSecretMatches(readCronSecret(request.headers), process.env.CRON_SECRET))
    return new Response(null, { status: 401 });

  const restaurant = process.env.SQUARE_TEST_RESTAURANT_ID?.trim();
  const token = process.env.SQUARE_SANDBOX_TOKEN?.trim();
  const location = process.env.SQUARE_SANDBOX_LOCATION_ID?.trim();
  const premium = process.env.STRIPE_PREMIUM_PRICE_ID?.trim();
  const standard = process.env.STRIPE_PRICE_ID?.trim();
  const since = process.env.SQUARE_TEST_START_UTC?.trim();
  if (!restaurant || !token || !location || !premium || !standard ||
      !since?.endsWith("Z") || !Number.isFinite(Date.parse(since)) ||
      currentStripeMode() !== "test" ||
      !/^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY?.trim() ?? ""))
    return new Response(null, { status: 503 });

  try {
    await ensureSchema();
    const [account] = await sql`
      SELECT stripe_customer_id, stripe_subscription_id FROM restaurants
      WHERE id = ${restaurant} AND NOT is_demo AND stripe_billing_mode = 'test'
        AND stripe_subscription_status = 'active' AND stripe_account_mode = 'test'
    `;
    if (!account?.stripe_subscription_id || !account.stripe_customer_id)
      return new Response(null, { status: 403 });
    const subscription = await getStripe().subscriptions.retrieve(account.stripe_subscription_id);
    if (!eligible(subscription, account.stripe_customer_id, premium, standard))
      return new Response(null, { status: 403 });

    const sales = await sql<Sale[]>`
      SELECT id, restaurant_id, lines, (total * 100)::int AS cents, (tip * 100)::int AS gratuity
      FROM orders o WHERE restaurant_id = ${restaurant} AND created_at >= ${since}::timestamptz
        AND status = 'servie' AND payment_status = 'paye' AND paid_amount = total
        AND NOT EXISTS (SELECT 1 FROM square_test_exports e
          WHERE e.restaurant_id = o.restaurant_id AND e.order_id = o.id)
      ORDER BY created_at, id LIMIT 2
    `;
    let exported = 0;
    for (const sale of sales) {
      try {
        const ids = await exportSale(sale, restaurant, location, token);
        await sql`
          INSERT INTO square_test_exports (restaurant_id, order_id, square_order, square_payment)
          VALUES (${restaurant}, ${sale.id}, ${ids.order}, ${ids.payment})
          ON CONFLICT (restaurant_id, order_id) DO NOTHING
        `;
        exported++;
      } catch {
        console.error("Échec export Square Sandbox", sale.id);
      }
    }
    const failed = sales.length - exported;
    return Response.json({ exported, failed }, { status: failed ? 502 : 200 });
  } catch {
    return Response.json({ error: "Synchronisation Square indisponible" }, { status: 502 });
  }
}
