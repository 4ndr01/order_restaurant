import { requireSession } from "@/lib/auth";
import { kitchenOrder } from "@/lib/kitchen-order";
import { listKitchenOrders, listOrders } from "@/lib/repo";
import type { OrderStatus } from "@/lib/types";
import { ORDER_STATUSES } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // L'écran cuisine de l'équipe s'actualise avec cette route.
  const auth = await requireSession({ allowTeam: true });
  if ("response" in auth) return auth.response;

  const params = new URL(request.url).searchParams;
  const statusParam = params.get("status");
  const status =
    statusParam && ORDER_STATUSES.includes(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : null;

  if (auth.session.role === "team" || params.get("scope") === "kitchen") {
    const orders = await listKitchenOrders(auth.session.restaurantId, status);
    return Response.json({ orders: orders.map((order) => kitchenOrder(order, auth.session.role)) });
  }
  const orders = await listOrders(auth.session.restaurantId, status);
  return Response.json({ orders });
}
