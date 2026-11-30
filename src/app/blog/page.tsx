import type { Metadata } from "next";
import Link from "next/link";
import Analytics from "@/components/Analytics";
import JsonLd from "@/components/JsonLd";
import {
  MarketingShell,
  RelatedPages,
  TRIAL_CTA,
  TrialBand,
  primaryCta,
} from "@/components/MarketingChrome";
import { publicSiteUrl } from "@/lib/base-url";
import { BLOG_POSTS } from "@/lib/blog";
import { BRAND_NAME } from "@/lib/brand";
import { publicPageMetadata } from "@/lib/seo";

const description = `Guides pour la salle : paiement, QR code, attente, allergènes, pourboire, choix d'une solution. Le fonctionnement de ${BRAND_NAME}, sans chiffre inventé.`;

export const metadata: Metadata = publicPageMetadata({
  title: "Blog",
  description,
  path: "/blog",
});

export default function BlogIndexPage() {
  const origin = publicSiteUrl().origin;
  const organizationId = `${origin}/#organization`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: BRAND_NAME,
        url: origin,
        logo: `${origin}/brand/mark-512.png`,
        areaServed: { "@type": "Country", name: "France" },
      },
      {
        "@type": "Blog",
        name: `Blog ${BRAND_NAME}`,
        description,
        inLanguage: "fr-FR",
        url: new URL("/blog", origin).href,
        publisher: { "@id": organizationId },
        blogPost: BLOG_POSTS.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          url: new URL(post.href, origin).href,
          inLanguage: "fr-FR",
          author: { "@id": organizationId },
          publisher: { "@id": organizationId },
        })),
      },
    ],
  };

  return (
    <>
      <Analytics />
      <JsonLd data={jsonLd} />
      <MarketingShell>
        <main id="contenu">
          <article className="mx-auto w-full max-w-3xl px-5 py-14">
            <p className="inline-flex rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand">
              Blog
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              Des guides pour la salle
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              {`Comment on paie, comment une commande part en cuisine, ce qu'on peut attendre d'un menu digital. Ces articles décrivent ${BRAND_NAME}. Ils ne publient pas de chiffre de clientèle, ni d'avis.`}
            </p>
            <div className="mt-8">
              <Link href="/signup" className={`${primaryCta} inline-flex w-full sm:w-auto`}>
                {TRIAL_CTA}
              </Link>
            </div>

            <ul className="mt-14 space-y-8">
              {BLOG_POSTS.map((post) => (
                <li key={post.slug} className="border-t border-line pt-8">
                  <h2 className="text-2xl font-extrabold tracking-tight text-balance">
                    <Link href={post.href} className="hover:text-brand">
                      {post.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-muted">{post.description}</p>
                  <p className="mt-3">
                    <Link href={post.href} className="font-semibold text-brand hover:underline">
                      Lire l&apos;article
                    </Link>
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-14">
              <RelatedPages current="/blog" />
            </div>
          </article>
          <TrialBand />
        </main>
      </MarketingShell>
    </>
  );
}
