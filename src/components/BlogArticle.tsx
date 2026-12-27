import Image from "next/image";
import Link from "next/link";
import Analytics from "@/components/Analytics";
import JsonLd from "@/components/JsonLd";
import {
  ArticleSection,
  MarketingShell,
  RelatedPages,
  TRIAL_CTA,
  TrialBand,
  primaryCta,
} from "@/components/MarketingChrome";
import { publicSiteUrl } from "@/lib/base-url";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog";
import { BRAND_NAME } from "@/lib/brand";
import { blogImages } from "@/lib/blog/images";

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(new Date(iso));
}

export default function BlogArticle({ post }: { post: BlogPost }) {
  const origin = publicSiteUrl().origin;
  const url = new URL(post.href, origin).href;
  const others = BLOG_POSTS.filter((item) => item.slug !== post.slug);
  const organizationId = `${origin}/#organization`;
  const images = blogImages(post.slug);
  const cover = images[0];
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
        "@type": "Article",
        headline: post.title,
        description: post.description,
        inLanguage: "fr-FR",
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        image: images.map((image) => ({
          "@type": "ImageObject",
          url: new URL(image.url, origin).href,
          width: image.width,
          height: image.height,
        })),
        mainEntityOfPage: url,
        author: { "@id": organizationId },
        publisher: { "@id": organizationId },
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
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{post.title}</h1>
            <p className="mt-4 text-sm text-muted">
              Publié le {formatDate(post.publishedAt)} par {BRAND_NAME}
              {post.updatedAt !== post.publishedAt && ` · Mis à jour le ${formatDate(post.updatedAt)}`}
            </p>
            <Image
              src={cover.url}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              unoptimized
              className="mt-6 h-auto w-full rounded-2xl"
            />
            <p className="mt-5 text-lg leading-relaxed text-muted">{post.intro}</p>
            <div className="mt-8">
              <Link href="/signup" className={`${primaryCta} inline-flex w-full sm:w-auto`}>
                {TRIAL_CTA}
              </Link>
            </div>

            <div className="mt-14 space-y-12">
              {post.sections.map((section) => (
                <ArticleSection key={section.id} id={section.id} title={section.title} paragraphs={section.paragraphs}>
                  {section.list && section.list.length > 0 ? (
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-relaxed text-foreground/90">
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                  {section.links && section.links.length > 0 ? (
                    <p className="mt-4 text-base leading-relaxed">
                      {section.links.map((link, index) => (
                        <span key={link.href}>
                          {index > 0 ? " · " : null}
                          <Link href={link.href} className="font-semibold text-brand hover:underline">
                            {link.label}
                          </Link>
                        </span>
                      ))}
                    </p>
                  ) : null}
                </ArticleSection>
              ))}

              <nav aria-label="Autres articles" className="rounded-3xl bg-surface p-6">
                <h2 className="text-lg font-extrabold tracking-tight">Autres articles</h2>
                <ul className="mt-4 space-y-3">
                  {others.map((item) => (
                    <li key={item.slug}>
                      <Link href={item.href} className="font-semibold text-brand hover:underline">
                        {item.title}
                      </Link>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </nav>
              <RelatedPages current={post.href} />
            </div>
          </article>
          <TrialBand />
        </main>
      </MarketingShell>
    </>
  );
}
