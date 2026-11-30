import OrderTracker from "@/components/OrderTracker";
import { guestMenuLocale } from "@/lib/guest-locale";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ paiement?: string; lang?: string | string[] }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const locale = await guestMenuLocale(query.lang);
  return (
    <OrderTracker
      restaurantSlug={slug}
      orderId={id}
      returningFromPayment={query.paiement === "ok"}
      locale={locale}
    />
  );
}
