import { notFound } from "next/navigation";
import Analytics from "@/components/Analytics";
import MenuViewBeacon from "@/components/MenuViewBeacon";
import OrderBoard from "@/components/OrderBoard";
import OrdersUnavailable from "@/components/OrdersUnavailable";
import { orderingRefusal } from "@/lib/access";
import { loadGuestRestaurant } from "@/lib/demo-seed";
import { guestMenuLocale } from "@/lib/guest-locale";
import { getPublicMenu } from "@/lib/repo";
import { describeServiceClosure } from "@/lib/service-hours";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function TablePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const locale = await guestMenuLocale(query.lang);
  const restaurant = await loadGuestRestaurant(slug);
  if (!restaurant) {
    notFound();
  }
  if (orderingRefusal(restaurant)) {
    return (
      <>
        <Analytics />
        <OrdersUnavailable restaurantName={restaurant.name} />
      </>
    );
  }
  const menu = await getPublicMenu(restaurant.id);
  return (
    <>
      <Analytics />
      {/* Arrivée par le QR code d'une table. */}
      <MenuViewBeacon restaurantSlug={restaurant.slug} source="qr" />
      <OrderBoard
        restaurantSlug={restaurant.slug}
        restaurantName={restaurant.name}
        tableId={id}
        menu={menu}
        onlinePayment={!restaurant.isDemo && restaurant.onlinePayment && isStripeConfigured()}
        tipsEnabled={restaurant.tipsEnabled}
        closure={restaurant.isDemo ? { kind: "open" } : describeServiceClosure(restaurant)}
        isDemo={restaurant.isDemo}
        locale={locale}
      />
    </>
  );
}
