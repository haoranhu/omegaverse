import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { renderCopy } from "./CopyText";

// 法务与说明页：页头给出这一页的立场（h1 与导语）和一页的目录，
// 小节按 content 里的顺序逐条说，最后回到测验本身。四页共用这套排版。

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

function LongformPage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main" className="ss-main ss-doc">
        <section className="ss-page-head" aria-labelledby="page-title">
          <div className="ss-page-head-inner">
            <h1 id="page-title" className="ss-page-title">
              {content.h1}
            </h1>
            {content.heroText ? <p className="ss-page-lede">{renderCopy(content.heroText)}</p> : null}
            {sections.length ? (
              <nav aria-label={t.docIndexLabel}>
                <ul className="ss-doc-index">
                  {sections.map((section, index) => (
                    <li key={section.id || `section-${index + 1}`}>
                      <a className="ss-doc-index-link" href={`#${section.id || `section-${index + 1}`}`}>
                        {renderCopy(section.title || t.docIndexLabel)}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </div>
        </section>

        <ContentSections sections={sections} />

        {faq.length ? (
          <section id="faq" className="ss-section" aria-labelledby="faq-heading">
            <div className="ss-section-inner">
              <h2 id="faq-heading" className="ss-section-title">
                {t.faqHeading}
              </h2>
              <FaqList items={faq} />
            </div>
          </section>
        ) : null}

        <section className="ss-closing" aria-labelledby="closing-heading">
          <div className="ss-closing-inner">
            <h2 id="closing-heading" className="ss-closing-title">
              {t.closingTitleBack}
            </h2>
            <p className="ss-closing-line">{t.closingLineBack}</p>
            <Link href="/#abo-quiz" className="ss-primary ss-closing-action">
              {t.backToTool}
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function PrivacyPage(props: PageProps) {
  return <LongformPage {...props} />;
}

export function TermsPage(props: PageProps) {
  return <LongformPage {...props} />;
}

export function CookiesPage(props: PageProps) {
  return <LongformPage {...props} />;
}

export function RefundPage(props: PageProps) {
  return <LongformPage {...props} />;
}
