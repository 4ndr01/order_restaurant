import sharp from "sharp";
import { BLOG_POSTS } from "@/lib/blog";
import { BLOG_IMAGE_VARIANTS, blogArtworkSvg, hasBlogArtwork } from "@/lib/blog/images";

// Les 18 PNG sont générés au build : les robots n’ont pas à attendre une
// génération dynamique et la route publique ne dépend ni de Neon ni de Stripe.
export const dynamic = "force-static";
export const dynamicParams = false;
export const runtime = "nodejs";

export function generateStaticParams() {
  return BLOG_POSTS.flatMap((post) =>
    BLOG_IMAGE_VARIANTS.map((variant) => ({ slug: post.slug, variant: variant.name })),
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; variant: string }> }) {
  const { slug, variant: name } = await params;
  const variant = BLOG_IMAGE_VARIANTS.find((item) => item.name === name);
  if (!variant || !hasBlogArtwork(slug)) return new Response(null, { status: 404 });
  const png = await sharp(Buffer.from(blogArtworkSvg(slug, variant))).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" },
  });
}
