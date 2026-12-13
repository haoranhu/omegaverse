import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContactForm } from "./ContactForm";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { renderCopy } from "./CopyText";

// 联系页：表单就是这一页的主体，落在第一屏；下面按类别写清要带什么信息，
// 再写这一页帮不了的事。

export function ContactPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main" className="ss-main">
        <section className="ss-contact-head" aria-labelledby="page-title">
          <div className="ss-contact-inner">
            <h1 id="page-title" className="ss-page-title">
              {content.h1}
            </h1>
            <div className="ss-contact-intro">
              {content.heroText ? <p className="ss-page-lede">{renderCopy(content.heroText)}</p> : null}
            </div>
            <div className="ss-contact-panel">
              <h2 className="ss-contact-panel-title">{t.contactPanelTitle}</h2>
              <ContactForm t={t} />
            </div>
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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
