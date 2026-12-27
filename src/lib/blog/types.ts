import { BRAND_NAME } from "@/lib/brand";
import { ANNOUNCED_PLAN, TRIAL_PERIOD_DAYS, formatPublicPrice } from "@/lib/plans";

export const PRICE = formatPublicPrice(ANNOUNCED_PLAN.priceCents);
export const TRIAL_DAYS = TRIAL_PERIOD_DAYS;
export { BRAND_NAME };

export type BlogLink = { href: string; label: string };

export type BlogSection = {
  id: string;
  title: string;
  paragraphs: readonly string[];
  list?: readonly string[];
  links?: readonly BlogLink[];
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  intro: string;
  sections: readonly BlogSection[];
  href: string;
};

export const BLOG_PUBLISHED_AT = "2026-11-30T00:00:00.000Z";
// Ajout des couvertures et du balisage Article de tous les guides.
export const BLOG_IMAGES_UPDATED_AT = "2026-12-27T00:00:00.000Z";

export function definePost(data: Omit<BlogPost, "href" | "publishedAt" | "updatedAt">): BlogPost {
  return {
    ...data,
    publishedAt: BLOG_PUBLISHED_AT,
    updatedAt: BLOG_IMAGES_UPDATED_AT,
    href: `/blog/${data.slug}`,
  };
}

/** Texte visible de l'article, pour vérifier qu'il reste assez long. */
export function blogPostWordCount(post: BlogPost): number {
  const parts = [post.title, post.intro, ...post.sections.flatMap((section) => [section.title, ...section.paragraphs, ...(section.list ?? [])])];
  return parts.join(" ").split(/\s+/).filter(Boolean).length;
}
