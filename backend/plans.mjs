// The tiers for sale, exactly as the pricing contract states them
// (.shipsite/plan/pricing.md). The pages print these numbers and the checkout
// charges them, so this file is the one place the site keeps them.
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
      "结果卡直接存成 PNG，也可以调起系统分享发给同好，不加标记、不加水印",
      "本月的云端解读次数为 0 次，想要成文的那段解读需要升级",
    ],
  },
  {
    id: "pack-50",
    name: "50 次云端解读",
    billing_period: "none",
    price_usd: 4.9,
    checkout: "enabled",
    credit_pack: true,
    limits: { metered_units_per_month: 50 },
    entitlements: [
      "50 次云端角色解读，一次买断，不自动续费、不按月扣款",
      "次数永不过期，这个月用 3 次、下个月接着用",
      "每次仍是一份 600–900 字的云端角色解读",
    ],
  },
  {
    id: "pro",
    name: "解读版",
    billing_period: "month",
    price_usd: 9.9,
    checkout: "enabled",
    most_popular: true,
    limits: { metered_units_per_month: 150 },
    entitlements: [
      "结果卡出来后几秒钟，多一份 600–900 字的云端角色解读：你的等级在故事里怎么写、三段关系线、一句给你的写作建议",
      "另附一段以你这次结果写成的 SFW 情景片段，不含露骨内容，可以直接粘进草稿",
      "结果卡和解读一起导出成一张长图，发出去是一整套",
      "每月 150 次云端解读，够把一部连载里的角色都做一遍",
      "随时取消，已买的次数用到月底",
    ],
  },
  {
    id: "pro-annual",
    name: "解读版",
    billing_period: "year",
    annual_of: "pro",
    price_usd: 99,
    checkout: "enabled",
    limits: { metered_units_per_month: 150 },
    entitlements: [
      "结果卡出来后几秒钟，多一份 600–900 字的云端角色解读：你的等级在故事里怎么写、三段关系线、一句给你的写作建议",
      "另附一段以你这次结果写成的 SFW 情景片段，不含露骨内容，可以直接粘进草稿",
      "结果卡和解读一起导出成一张长图，发出去是一整套",
      "每月 150 次云端解读，够把一部连载里的角色都做一遍",
      "按年一次收 $99，相当于每月 $8.25，比按月省 17%",
    ],
  },
  {
    id: "studio",
    name: "作者版",
    billing_period: "month",
    price_usd: 19.9,
    checkout: "enabled",
    limits: { metered_units_per_month: 500 },
    entitlements: [
      "一份 1200–1600 字的云端角色解读，把等级、气味与关系线写成可以直接用的人设稿",
      "一次把同一部文里 5 个角色的设定一起出，不用一个一个重做",
      "可以把自己的世界观设定粘进去，让解读沿用你的设定而不是通用设定",
      "结果卡、解读与人设稿一起导出成长图或文本",
      "每月 500 次云端解读，够一部连载全本的角色与配角",
    ],
  },
  {
    id: "studio-annual",
    name: "作者版",
    billing_period: "year",
    annual_of: "studio",
    price_usd: 199,
    checkout: "enabled",
    limits: { metered_units_per_month: 500 },
    entitlements: [
      "一份 1200–1600 字的云端角色解读，把等级、气味与关系线写成可以直接用的人设稿",
      "一次把同一部文里 5 个角色的设定一起出，不用一个一个重来",
      "可以把自己的世界观设定粘进去，让解读沿用你的设定而不是通用设定",
      "结果卡、解读与人设稿一起导出成长图或文本",
      "每月 500 次云端解读，够一部连载全本的角色与配角",
    ],
  },
];

export function planById(id) {
  return PLANS.find((plan) => plan.id === id) || null;
}
