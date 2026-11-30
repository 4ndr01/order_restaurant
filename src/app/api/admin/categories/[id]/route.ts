import { requireSession } from "@/lib/auth";
import { deleteCategory, updateCategory } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const result = await updateCategory(auth.session.restaurantId, id, {
    name: typeof body.name === "string" ? body.name : undefined,
    translations:
      body.translations && typeof body.translations === "object" ? body.translations : undefined,
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: 404 });
  }
  return Response.json(result);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSession();
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const result = await deleteCategory(auth.session.restaurantId, id);
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return new Response(null, { status: 204 });
}
