import Link from "next/link";
import { notFound } from "next/navigation";
import BillPay from "@/components/BillPay";
import { guestOnlinePayment } from "@/lib/bill";
import { DEMO_COUNTER_MESSAGE } from "@/lib/demo";
import { loadGuestRestaurant } from "@/lib/demo-seed";
import { getTable } from "@/lib/repo";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function TableBillPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ paiement?: string }>;
}) {
  const { slug, id } = await params;
  const { paiement } = await searchParams;
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant) notFound();
  const table = await getTable(restaurant.id, id);
  if (!table) notFound();

  if (!guestOnlinePayment(restaurant) || !isStripeConfigured()) {
    return (
      <main className="mx-auto w-full max-w-lg px-5 py-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{table.name}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Addition</h1>
        <p className="mt-3 text-muted">
          {restaurant.isDemo ? DEMO_COUNTER_MESSAGE : "Le règlement de cette table se fait en salle."}
        </p>
        <Link
          href={`/r/${restaurant.slug}/table/${table.id}`}
          className="mt-6 inline-block font-semibold text-brand underline"
        >
          Retour à la carte
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{restaurant.name}</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Addition · {table.name}</h1>
      <p className="mt-2 text-muted">
        Chacun peut payer ses articles, ou une part égale du reste. Le montant se met à jour tout seul.
      </p>
      <BillPay
        restaurantSlug={restaurant.slug}
        scope={{ tableId: table.id }}
        returningFromPayment={paiement === "ok"}
      />
      <Link
        href={`/r/${restaurant.slug}/table/${table.id}`}
        className="mt-6 inline-block rounded-full bg-surface px-5 py-3 font-semibold"
      >
        Commander autre chose
      </Link>
    </main>
  );
}
