# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-13 · 全站只保留一条登录入口（站点既有的 Google 登录）与一条结账路径（站点既有的支付入口）；页面与代码里不得出现第二套登录或支付方式。 — why: 上一版构建因在旁边多出 /api/auth/google 这条第二登录路径被确定性门禁拒绝；价格页与首页的付费入口都必须直连既有那一条。 (from run_73d3e162-fbf)
- 2026-12-13 · 本工作区没有绘图 key：asset_plan 里的 AI 图只能写成 ai-generated-original 内联 SVG，或 open-collection（Pexels）图库照片 + 内联 SVG 回退；不要写 ai-image-generated 当作唯一来源。 — why: 图像生成不可用，ai-image-generated 会在构建时退化成图库搜索且不回退，图片栏会空。 (from run_49cd9498-635-design)

## Product decisions
- 2026-12-13 · 答题器不设「下一题」键：选项按下即记录并在 300ms 后自动翻页；到达态两个题型都不预选，主按钮以 aria-disabled 的未就绪态出现、文案「先选测谁」，选定后才是实心「开始答题」。 — why: 竞品（omegaversequiz.com）禁用 Next + 邮箱弹层是第一痛点；而未预选的主按钮是渲染门禁 controls:not-ready 要求的形态，两者同时满足。 (from run_33c9d897-c91-design)

## Open issues
_(none yet)_

## Lessons
- 2026-12-13 · 选项行与题型按钮的边必须是 2px 实色 #A88A96（对深面板 #2F2228 约 3.9:1），悬停时填色与边色同时改变；选中项也要写 :hover/:active，否则被渲染门禁判成「状态没人画过」。 — why: 本轮渲染的 controls:contrast 与 controls:answer 实测：1px #7C5563 边只有 2.4:1，填色从 #3a2a31 到 #45323a 的 ΔE 4.3 被判为发丝级回应。 (from run_33c9d897-c91-design)
- 2026-12-13 · 组合树必须逐个覆盖该路由冻结文案里的每一个小节 id；漏掉一个（本轮 /pricing/ 漏了 who-it-is-for）那段内容就不进版面，页面少一块。 — why: check_design 通过的文档里，价格页树有 plans/compare/how-it-is-works/cloud-rules/trust/warranty 却缺 who-it-is-for，属于静默丢文；写树后应把 frozen_sections 与树的 source 列表对一遍。 (from run_73d3e162-fbf)
- 2026-12-13 · 深色底上的选项按钮，1px 半透明浅边对面板只有 1.4:1，会被判控件边不可见；用 #7C9887 这类实色边（对 #1B4038 约 3.1:1）。文字按钮必须写 :active，否则按下与静止同色被判失败。 — why: 本设计 render 的 controls:contrast 与 controls:states 测量（深绿面板 #1B4038）。 (from run_73d3e162-fbf)
- 2026-12-13 · 结果卡的动作行在手机上必须排在卡内等级名区块之下；排在整张卡之后会让「导出 PNG」落到 860px，首屏外。 — why: run_49cd9498 之后的渲染实测（tool-states:phone-result）：390 宽、result 态，导出按钮起点 860px / 视口 844px。 (from run_73d3e162-fbf)
- 2026-12-13 · 工具卡必须用套件的 .ss-tool-part 承载，给 .ss-tool 直接塞自带宽度的 div 会让卡塌成约 40px 窄条，主按钮被顶到首屏外。 — why: 首屏渲染实测：绕开套件结构后 1440×900 主按钮落在 1529px、390 手机首条选项落在 831px。 (from run_49cd9498-635-design)
