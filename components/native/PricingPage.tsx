import Link from "next/link";
import type { PageContent } from "../../lib/content";
import type { Route, SiteConfig } from "../../lib/site-config";
import { uiStringsFor } from "../../lib/ui-strings";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { ContentSections, FaqList, type LooseSection } from "./PageSections";
import { PlanCards } from "./PlanCards";
import { renderCopy } from "./CopyText";

// 价格页：先给四张卡（免费 + 三档），再按 content 的顺序讲清谁适合、
// 怎么对比、云端解读在做什么。plans 这一节由卡片承担，不再重复一遍文案。

export function PricingPage({ route, content, config }: { route: Route; content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language || "zh-CN");
  const sections = (content.sections ?? []) as unknown as LooseSection[];
  const faq = (content.faq ?? []) as Array<{ question?: string; answer?: string }>;
  const planSection = sections.find((section) => section.id === "plans");
  const rest = sections.filter((section) => section.id !== "plans");
  const beforePlans = rest.filter((section) => sections.indexOf(section) < sections.indexOf(planSection ?? rest[0]));
  const afterPlans = rest.filter((section) => !beforePlans.includes(section));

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
            <p className="ss-page-actions">
              <Link href="/#tool" className="ss-primary">
                免费做一遍完整测验
              </Link>
              <Link href="/refund/" className="ss-quiet-link">
                退款与取消
              </Link>
            </p>
          </div>
        </section>

        <ContentSections sections={beforePlans} />

        <section id="plans" className="ss-section" aria-labelledby="plans-heading">
          <div className="ss-section-inner">
            <h2 id="plans-heading" className="ss-section-title">
              {planSection?.title ?? "付费档"}
            </h2>
            {planSection?.body ? <p className="ss-prose">{planSection.body}</p> : null}
            <PlanCards t={t} />
          </div>
        </section>

        <ContentSections sections={afterPlans} />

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
              先免费跑完二十道题，再决定要不要付费
            </h2>
            <p className="ss-closing-line">本机结果卡不需要登录，也不扣云端次数。</p>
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
