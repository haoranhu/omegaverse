import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { QuizTool } from "./QuizTool";
import { renderCopy } from "./CopyText";

export function HomePage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main" className="ss-main">
        <section className="ss-hero ss-hero-home" aria-labelledby="page-title">
          <div className="ss-hero-inner">
            <h1 id="page-title" className="ss-title">
              {content.h1}
            </h1>
            <QuizTool t={t} />
            {content.heroText ? <p className="ss-lede ss-lede-below">{renderCopy(content.heroText)}</p> : null}
          </div>
        </section>

        <ContentSections sections={sections} />

        {faq.length ? (
          <section id="faq" className="ss-section" aria-labelledby="faq-heading">
            <div className="ss-section-inner">
              <h2 id="faq-heading" className="ss-section-title">
                常见问题
              </h2>
              <FaqList items={faq} />
            </div>
          </section>
        ) : null}

        <section className="ss-closing" aria-labelledby="closing-heading">
          <div className="ss-closing-inner">
            <h2 id="closing-heading" className="ss-closing-title">
              二十道题，一分钟，结果就在这张卡上
            </h2>
            <p className="ss-closing-line">不用登录，不用付款；同一份作答永远是同一个结果。</p>
            <Link href="#tool" className="ss-primary ss-closing-action">
              再做一遍测验
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
