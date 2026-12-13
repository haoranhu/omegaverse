// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "跳到正文",
  navLabel: "主导航",
  menuLabel: "菜单",
  menuOpen: "打开菜单",
  menuClose: "关闭菜单",
  footerNavLabel: "站内其他页面",
  brandHomeLabel: "Omegaverse测试首页",

  // quiz
  quizLabel: "ABO 等级测验",
  quizProgress: "第 {current} / {total} 题",
  quizElapsed: "{seconds} 秒",
  quizNext: "下一题",
  quizFinish: "查看结果",
  quizBack: "上一题",
  quizRandom: "随机作答",
  quizModeLabel: "作答方式",
  quizModeOneByOne: "逐题选择",
  quizModeDemo: "先给一张示例卡",
  quizDemoGo: "直接看示例卡",
  quizDemoHint: "示例卡用随机答案生成，用来先看看卡片长什么样；自己作答请切回逐题选择。",
  quizNotReady: "先选一个再继续",
  quizPickHint: "先选一个",
  quizWorking: "正在按固定计分表汇总…",
  quizQuestionOf: "第 {current} 题，共 {total} 题",
  quizOptionLabel: "选项 {letter}",

  // result
  resultTitle: "你的结果",
  resultLevelLabel: "等级",
  resultCardMark: "固定计分表 · 同一份作答结果一致",
  resultScentLabel: "信息素气味",
  resultMatchLabel: "匹配对象",
  quizReviewLabel: "想改哪一题？点题号，结果立刻重算",
  quizReviewAria: "回到第 {n} 题修改答案，现在选的是 {answer}",
  quizReviewDot: "{n}",
  quizReviewNone: "没选",
  quizBackToResult: "改完了，回到结果",
  resultTraitsLabel: "特质",
  resultSerialLabel: "本次作答",
  resultRankOf: "第 {rank} / {total} 级",
  resultScoreLine: "同分时取更高一级，分数不公开比较。",
  exportPng: "导出 PNG",
  exportPngBusy: "正在生成图片…",
  exportPngFailed: "这台设备没能生成图片，可以改用截图。",
  share: "分享",
  shareCopied: "结果已复制到剪贴板",
  shareFailed: "没能调起分享，可以手动复制结果。",
  restart: "再做一次",
  restartLabel: "清空作答，从头再做一次",

  // quiz start screen and result card
  quizSubjectLabel: "这一份测的是谁",
  quizModeSelf: "给自己测",
  quizModeCharacter: "给角色测",
  quizStart: "开始答题",
  quizStartMeta: "二十道四选一 · 约四分钟 · 不用登录",
  quizScoringNow: "正在把这二十个答案加总",
  quizScoringHint: "七个等级按同一张计分表加权，同分取靠前的一级。",
  quizQuestionHint: "点一个选项就进入下一题，可以退回来改。",
  resultKickerSelf: "你的结果",
  resultKickerCharacter: "角色的结果",
  resultSecondScent: "次要气味",
  resultMatchPrefix: "最佳拍档",
  resultTraitsTop: "三条行为特征",
  resultBarsTitle: "七级得分",
  resultBarsNote: "同分时取靠前的一级，分数不对外比较。",
  resultTierLabel: "等级",
  exportPngDone: "结果卡已存成 PNG",
  quizRestartAria: "清空作答，回到开头",
  quizLadderLabel: "七级刻度",
  quizToolLabel: "ABO 等级测验",
  quizKicker: "二十道情境题 · 七个等级",
  quizModeGroupLabel: "这一份测的是谁",
  quizStartWaiting: "先选测谁",
  quizHint: "四选一，选完自动进入下一题，答完立刻出结果。",
  quizProgressLabel: "答题进度",
  quizOptionsLabel: "选项",
  quizTapNote: "选中即记录，不用点下一题。",
  quizMissingMode: "先选「给自己测」还是「给角色测」。",
  resultCardLabel: "Omegaverse · 等级卡",
  resultRank: "第 {rank} / 7 级",
  quizScoresLabel: "七级得分",
  exportDone: "结果卡已存成 PNG",
  exportFailed: "这台设备没能生成图片，可以改用截图。",

  // cloud reading
  cloudTitle: "把这段结果写成成段的角色文字",
  cloudBody: "本机只决定等级与气味；云端解读会按你的作答另写一段成文文字。",
  cloudAction: "请云端写一段",
  cloudBusy: "正在写…",
  cloudMissing: "云端解读尚未接通，接通后这个按钮会直接出文字。现在的结果卡不受影响。",
  cloudSignIn: "云端解读需要先登录，登录入口尚未开通。",
  cloudQuota: "这个月的云端解读次数已经用完。",
  cloudFailed: "这次没写成，可以稍后再试；本机结果不受影响。",
  cloudDone: "云端写好的文字",

  // contact form
  fieldName: "称呼",
  fieldEmail: "回信邮箱",
  fieldCategory: "类别",
  fieldMessage: "留言",
  fieldMessageHint: "写清题号、你选的答案和期望的结果，我们能更快定位。",
  submitContact: "提交留言",
  contactSending: "正在发送…",
  contactOk: "留言已收到，我们会按类别处理。",
  contactInvalid: "请填写回信邮箱和留言内容。",
  contactFailed: "没能提交，请稍后再试一次。",
  contactRequired: "必填",
  contactCategoryResult: "结果或气味不对",
  contactCategoryContent: "缺内容或想加题",
  contactCategoryBilling: "付费、账单与隐私",
  contactCategoryOther: "其他",
  plansNote: "价格以结账页扣款为准，随时可取消；年付一次收全年费用。",
  freePrice: "$0",

  // pricing
  plansLabel: "价格档位",
  periodMonth: "按月",
  periodYear: "按年",
  checkoutPending: "线上结账尚未接通",
  checkoutPendingNote: "本站的线上结账还未接通，接通后这一档的按钮会直接进入付款页。",
  freePlanName: "免费版",
  perMonth: "/ 月",
  perYear: "/ 年",
  oneTime: "一次",
  featuredPlan: "最常选",
  planCompare: "三种买法对比",
  tableScrollHint: "表格可在框内左右滑动",

  // pricing (free site)
  noSubscription: "没有订阅，没有按次收费",
  priceCta: "免费做一遍测验",
  priceNote: "二十道题、七种等级、结果卡导出都在这一档里，不需要注册。",
  priceTrustLine: "本站不收费：没有结账，也没有订阅，所以没有需要取消的扣款；万一计费出问题，处理方式见退款说明。",
  priceRefundLink: "退款说明",
  resultsProof: "过去 7 天，这里生成了 {n} 份结果卡",
  priceClosingTitle: "现在去测你的等级",
  priceClosingLine: "不用注册，不用付款，二十道题在这台设备上算完。",
  closingAction: "开始答题",

  // page furniture
  faqHeading: "常见问题",
  contactPanelTitle: "写一条留言",
  docIndexLabel: "本页目录",
  closingTitleBack: "读完了，回测验里用一次",
  closingLineBack: "二十道题在这台设备上算完，答案不出门。",

  // misc
  backToTool: "回到测验",
  lastChecked: "核对日期",
  externalLink: "在新标签打开",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
