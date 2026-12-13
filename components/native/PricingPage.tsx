import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { renderCopy } from "./CopyText";
import { ResultsCount } from "./ResultsCount";

// 价格页：访客只想知道“要花多少钱”。回答放在第一屏：h1、一句导语，然后一张
// 写着 $0 的票据——本站只有一档，就是免费，所以没有档位对照、没有结账按钮。
// 下面按 content 的顺序说清免费范围、不卖什么、为什么免费和账单口径。

export function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main" className="ss-main ss-pricing">
        <section className="ss-page-head ss-price-head" aria-labelledby="page-title">
          <div className="ss-page-head-inner ss-price-head-inner">
            <div className="ss-price-intro">
              <h1 id="page-title" className="ss-page-title">
                {content.h1}
              </h1>
              {content.heroText ? <p className="ss-page-lede">{renderCopy(content.heroText)}</p> : null}
            </div>
            <div className="ss-price-ticket">
              <p className="ss-price-amount" data-price="free">
                {t.freePrice}
              </p>
              <p className="ss-price-period">{t.noSubscription}</p>
              <Link href="/#abo-quiz" className="ss-primary ss-price-cta">
                {t.priceCta}
              </Link>
              <p className="ss-price-note">{t.priceNote}</p>
              <p className="ss-price-note">
                {t.priceTrustLine} <Link href="/refund/">{t.priceRefundLink}</Link>
              </p>
              <ResultsCount t={t} />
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

        <section className="ss-closing" aria-labelledby="closing-heading">
          <div className="ss-closing-inner">
            <h2 id="closing-heading" className="ss-closing-title">
              {t.priceClosingTitle}
            </h2>
            <p className="ss-closing-line">{t.priceClosingLine}</p>
            <Link href="/#abo-quiz" className="ss-primary ss-closing-action">
              {t.closingAction}
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export default PricingPage;
