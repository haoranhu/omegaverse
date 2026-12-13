import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { renderCopy } from "./CopyText";

// 设定说明页：页头给出这一页要回答的问题（h1、导语与一页目录），
// 小节按 content 里的顺序逐条说，最后把读者交回测验和相邻页面。

type PageProps = { route: Route; content: PageContent; config: SiteConfig };
type Cta = { label?: string; href?: string; primary?: boolean };

export function GuidePage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;
  const ctas = ((content as unknown as { ctas?: Cta[] }).ctas ?? []).filter((cta) => cta.label && cta.href);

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
            <Link href={ctas[0]?.href || "/#abo-quiz"} className="ss-primary ss-closing-action">
              {ctas[0]?.label || t.backToTool}
            </Link>
            <nav aria-label={t.docIndexLabel} className="ss-related">
              <ul className="ss-doc-index">
                <li>
                  <Link className="ss-doc-index-link" href="/#abo-quiz">
                    {t.backToTool}
                  </Link>
                </li>
                <li>
                  <Link className="ss-doc-index-link" href="/pricing/">
                    定价
                  </Link>
                </li>
                <li>
                  <Link className="ss-doc-index-link" href="/contact/">
                    联系我们
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
