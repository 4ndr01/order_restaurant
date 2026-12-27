import assert from "node:assert/strict";
import { it } from "node:test";
import sharp from "sharp";
import { BLOG_POSTS } from "./blog";
import { BLOG_IMAGE_VARIANTS, blogArtworkSvg, blogImages, hasBlogArtwork } from "./blog/images";
import { articlePageMetadata } from "./seo";
import { GET, generateStaticParams } from "../app/blog-images/[slug]/[variant]/route";

it("associe chaque article à trois images distinctes, accessibles à des URL publiques stables", () => {
  const covers = new Set<string>();
  for (const post of BLOG_POSTS) {
    assert.ok(hasBlogArtwork(post.slug));
    const images = blogImages(post.slug);
    assert.equal(images.length, 3);
    assert.equal(images[0].width / images[0].height, 16 / 9);
    assert.equal(images[1].width / images[1].height, 4 / 3);
    assert.equal(images[2].width / images[2].height, 1);
    assert.ok(images.every((image) => image.url.startsWith(`/blog-images/${post.slug}/`) && image.alt.length > 10));
    covers.add(blogArtworkSvg(post.slug, BLOG_IMAGE_VARIANTS[0]));
    const metadata = articlePageMetadata({ title: post.title, description: post.description,
      path: post.href, publishedAt: post.publishedAt, updatedAt: post.updatedAt, image: images[0] });
    assert.deepEqual(metadata.openGraph?.images, [images[0]]);
  }
  assert.equal(covers.size, BLOG_POSTS.length);
  assert.equal(generateStaticParams().length, BLOG_POSTS.length * 3);
});

it("sert réellement les PNG aux bonnes dimensions et refuse les chemins inconnus", async () => {
  for (const entry of generateStaticParams()) {
    const response = await GET(new Request("https://wegood.kim"), { params: Promise.resolve(entry) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Type"), "image/png");
    const metadata = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
    const expected = BLOG_IMAGE_VARIANTS.find((variant) => variant.name === entry.variant)!;
    assert.equal(metadata.width, expected.width);
    assert.equal(metadata.height, expected.height);
    assert.equal(metadata.format, "png");
  }
  for (const invalid of [{ slug: "inconnu", variant: "16x9.png" }, { slug: "constructor", variant: "16x9.png" }, { slug: BLOG_POSTS[0].slug, variant: "4x4.png" }]) {
    assert.equal((await GET(new Request("https://wegood.kim"), { params: Promise.resolve(invalid) })).status, 404);
  }
});
