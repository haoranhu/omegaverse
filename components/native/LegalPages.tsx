import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { renderCopy } from "./CopyText";

// 法务与说明页：一列长文，先给这一页的立场（h1 与导语），再按 content 里的
// 小节顺序逐条说，最后回到测试本身。四页共用同一套排版，各自渲染自己的文案。

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

function LongformPage({ route, content, config }: PageProps) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main" className="ss-main">
        <section className="ss-page-head" aria-labelledby="page-title">
          <div className="ss-page-head-inner">
            <h1 id="page-title" className="ss-page-title">
              {content.h1}
            </h1>
            {content.heroText ? <p className="ss-page-lede">{renderCopy(content.heroText)}</p> : null}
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
              读完了，回测验里用一次
            </h2>
            <p className="ss-closing-line">二十道题在这台设备上算完，答案不出门。</p>
            <Link href="/#tool" className="ss-primary ss-closing-action">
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
