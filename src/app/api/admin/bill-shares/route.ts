import { requireSession } from "@/lib/auth";
import { listFloorBillShares, type StoredBillPayment } from "@/lib/bill-store";
import { groupSharesForDashboard, type ShareView } from "@/lib/bill-split";
import { resolveBaseUrl } from "@/lib/base-url";
import { cancelBillShare } from "@/lib/payments";
import { getRestaurantById } from "@/lib/repo";

export const dynamic = "force-dynamic";

const ID = /^[A-Za-z0-9_-]{8,40}$/;

/** Parts pour l'écran de la salle : ouvertes pendant le partage, puis l'historique du jour. */
export async function GET() {
  const auth = await requireSession({ allowTeam: true });
  if ("response" in auth) return auth.response;

  const floor = await listFloorBillShares(auth.session.restaurantId);
  return Response.json({
    groups: groupSharesForDashboard(floor.open.flatMap(toShareView)),
    history: groupSharesForDashboard(floor.history.flatMap(toShareView)),
  });
}

function toShareView(payment: StoredBillPayment): ShareView[] {
  if (payment.status === "expire") return [];
  return [
    {
      id: payment.id,
      amountCents: payment.amountCents,
      tipCents: payment.tipCents,
      status: payment.status,
      shareKind: payment.shareKind,
      equalParts: payment.equalParts,
      shareIndex: payment.shareIndex,
      splitGroupId: payment.splitGroupId,
      tableName: payment.tableName,
    },
  ];
}

export async function POST(request: Request) {
  const auth = await requireSession({ allowTeam: true });
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const paymentId = body && typeof body.paymentId === "string" ? body.paymentId : "";
  if (!ID.test(paymentId) || body.action !== "cancel") {
    return Response.json({ error: "Part introuvable." }, { status: 400 });
  }
  const restaurant = await getRestaurantById(auth.session.restaurantId);
  if (!restaurant) return Response.json({ error: "Restaurant introuvable." }, { status: 404 });

  const baseUrl = resolveBaseUrl(request.headers, null, new URL(request.url).origin);
  const result = await cancelBillShare(restaurant, paymentId, baseUrl);
  if ("error" in result) {
    const status = result.error === "Part introuvable." ? 404 : 409;
    return Response.json({ error: result.error }, { status });
  }
  return Response.json({ ok: true });
}
