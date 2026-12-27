import BillSharesPanel from "@/components/BillSharesPanel";
import KitchenBoard from "@/components/KitchenBoard";
import ServiceControls from "@/components/ServiceControls";
import { orderClosureMessage, orderingRefusal } from "@/lib/access";
import { getSession } from "@/lib/auth";
import { kitchenOrder } from "@/lib/kitchen-order";
import { getRestaurantById, listKitchenOrders } from "@/lib/repo";
import { serviceRefusal } from "@/lib/service-hours";

export const dynamic = "force-dynamic";

export default async function KitchenPage() {
  const session = await getSession();
  if (!session) return null;

  const [orders, restaurant] = await Promise.all([
    listKitchenOrders(session.restaurantId),
    getRestaurantById(session.restaurantId),
  ]);
  return (
    <>
    {session.role === "owner" && (
      <div className="mx-auto w-full max-w-5xl px-5">
        <BillSharesPanel />
      </div>
    )}
    <KitchenBoard
      initialOrders={orders.map((order) => kitchenOrder(order, session.role))}
      initialService={{
        ordersPaused: restaurant?.ordersPaused ?? false,
        openingHours: restaurant?.openingHours ?? null,
      }}
      serviceControls={
        restaurant && (
          <ServiceControls
            compact
            initial={{
              ordersPaused: restaurant.ordersPaused,
              openingHours: restaurant.openingHours,
              closedReason: orderClosureMessage(
                orderingRefusal(restaurant),
                serviceRefusal(restaurant),
              ),
            }}
          />
        )
      }
    />
    </>
  );
}
