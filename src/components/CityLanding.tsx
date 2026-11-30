import Link from "next/link";
import Analytics from "@/components/Analytics";
import FaqSection from "@/components/FaqSection";
import {
  ArticleSection,
  MarketingShell,
  RelatedPages,
  TRIAL_CTA,
  TrialBand,
  primaryCta,
} from "@/components/MarketingChrome";
import type { CityLandingData } from "@/lib/cities";

export default function CityLanding({ city }: { city: CityLandingData }) {
  return (
    <>
      <Analytics />
      <MarketingShell>
        <main id="contenu">
          <article className="mx-auto w-full max-w-3xl px-5 py-14">
            <p className="inline-flex rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand">
              {city.name}
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{city.h1}</h1>
            <p className="mt-5 text-lg leading-relaxed text-muted">{city.intro}</p>
            <div className="mt-8">
              <Link href="/signup" className={`${primaryCta} inline-flex w-full sm:w-auto`}>
                {TRIAL_CTA}
              </Link>
            </div>

            <div className="mt-14 space-y-12">
              {city.sections.map((section) => (
                <ArticleSection key={section.id} id={section.id} title={section.title} paragraphs={section.paragraphs}>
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
              <FaqSection items={city.faq} />
              <RelatedPages current={city.href} />
            </div>
          </article>
          <TrialBand />
        </main>
      </MarketingShell>
    </>
  );
}
