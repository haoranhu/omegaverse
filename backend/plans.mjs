// The tiers for sale, exactly as the pricing contract states them
// (.shipsite/plan/pricing.md). This site sells nothing: every part of the test
// is free, so the contract has one tier, the free one, and the plan list below
// is what GET /api/pay/plan answers. Prices printed on the pages are read from
// here, so this file is the one place the site keeps them. With no paid tier
// there is no checkout, no provider product and no webhook to register.
export const MONTHLY_RESET = "usage resets on the 1st of each month (UTC)";

export const PLANS = [
  {
    id: "free",
    name: "免费版",
    billing_period: "none",
    price_usd: 0,
    checkout: "disabled",
    limits: { metered_units_per_month: 0 },
    entitlements: [
      "20 道中文情境题加三道气味题都在本机即时算完，不用等、不排队、不用注册",
      "七个等级里属于你的那一个，附一句定义、三条特征、一到两种信息素与匹配对象",
      "七条等级得分条按你的答案实时画出，看得出你离下一个等级差多少",
      "结果卡直接存成 PNG，不加标记、不加水印",
    ],
  },
];

export function planById(id) {
  return PLANS.find((plan) => plan.id === id) || null;
}
