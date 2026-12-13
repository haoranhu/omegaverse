"use client";

import Link from "next/link";
import { useState } from "react";
import type { UiStrings } from "../../lib/ui-strings";

// 价格卡：免费版与三档付费并排。月付与年付两套价格都在页面 HTML 里，
// 切换只决定显示哪一套。
//
// 本站当前不开放结账（销售已暂停、支付账号未接通），因此卡片上不出现任何
// 购卖控件：价格与权益照实写，购买入口由 /api/pay/checkout 接通后再放出。
// 半张结账按钮会让人点进一个还没有的产品，所以这里只留一行说明和联系入口。

function money(value: number): string {
  return `$${value.toFixed(2).replace(/\.00$/, "")}`;
}

export function PlanCards({ t }: { t: UiStrings }) {
  const [period, setPeriod] = useState<"month" | "year">("month");

  return (
    <div className="ss-plans" data-period={period}>
      <div className="ss-period" role="group" aria-label={t.plansLabel}>
        <button type="button" className="ss-period-option" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>
          {t.periodMonth}
        </button>
        <button type="button" className="ss-period-option" aria-pressed={period === "year"} onClick={() => setPeriod("year")}>
          {t.periodYear}
        </button>
      </div>

      <div className="ss-plan-grid">
        <article className="ss-plan">
          <h3 className="ss-plan-name">{t.freePlanName}</h3>
          <p className="ss-plan-price">
            <strong>{t.freePrice}</strong>
          </p>
          <p className="ss-plan-note">本机出结果卡，不扣次数</p>
          <ul className="ss-plan-list">
            <li>20 道情境题与固定计分表</li>
            <li>等级、1–2 种信息素、匹配对象</li>
            <li>导出 PNG、调起系统分享</li>
          </ul>
          <Link href="/#abo-quiz" className="ss-plan-cta ss-plan-cta-secondary">
            免费做一遍
          </Link>
        </article>

        <article className="ss-plan ss-plan-featured">
          <p className="ss-plan-badge">{t.featuredPlan}</p>
          <h3 className="ss-plan-name">解读版</h3>
          <p className="ss-plan-price">
            <strong data-price="month">{money(9.9)}</strong>
            <strong data-price="year">{money(99)}</strong>
            <span data-price="month">{t.perMonth}</span>
            <span data-price="year">{t.perYear}</span>
          </p>
          <p className="ss-plan-note">
            <span data-price="month">150 次云端解读 / 月</span>
            <span data-price="year">折合 {money(8.25)} / 月 · 按年 {money(99)} 计费</span>
          </p>
          <ul className="ss-plan-list">
            <li>每次 600–900 字角色解读 + 一段 SFW 情景片段</li>
            <li>次数每月刷新，够给自己写</li>
            <li>本机结果卡始终免费</li>
          </ul>
          <p className="ss-plan-state" data-plan-state="closed">
            结账暂未开放，开放后在此下单
          </p>
        </article>

        <article className="ss-plan">
          <h3 className="ss-plan-name">作者版</h3>
          <p className="ss-plan-price">
            <strong data-price="month">{money(19.9)}</strong>
            <strong data-price="year">{money(199)}</strong>
            <span data-price="month">{t.perMonth}</span>
            <span data-price="year">{t.perYear}</span>
          </p>
          <p className="ss-plan-note">
            <span data-price="month">500 次云端解读 / 月</span>
            <span data-price="year">折合 {money(16.58)} / 月 · 按年 {money(199)} 计费</span>
          </p>
          <ul className="ss-plan-list">
            <li>每次 1200–1600 字成文</li>
            <li>连载与多角色轮换着写</li>
            <li>次数每月刷新</li>
          </ul>
          <p className="ss-plan-state" data-plan-state="closed">
            结账暂未开放，开放后在此下单
          </p>
        </article>

        <article className="ss-plan">
          <h3 className="ss-plan-name">50 次解读包</h3>
          <p className="ss-plan-price">
            <strong>{money(4.9)}</strong>
            <span>{t.oneTime}</span>
          </p>
          <p className="ss-plan-note">一次性买断，不订阅</p>
          <ul className="ss-plan-list">
            <li>50 次云端解读</li>
            <li>用不完不过期</li>
            <li>每次 600–900 字</li>
          </ul>
          <p className="ss-plan-state" data-plan-state="closed">
            结账暂未开放，开放后在此下单
          </p>
        </article>
      </div>

      <p className="ss-plans-note">
        {t.plansNote}{" "}
        <Link href="/contact/" className="ss-link">
          结账、额度或账单有问题，写一条留言
        </Link>
      </p>
    </div>
  );
}
