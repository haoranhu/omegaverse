// 20 道四选一情境题、7 个等级与固定计分表。
// 计分只在本机进行：每道题给 1–2 个等级加分，总分最高的等级就是结果，
// 同分按等级顺序（Alpha→Enigma）取靠前者，所以同样的作答永远得到同样的结果。

export type TierKey = "alpha" | "beta" | "delta" | "gamma" | "sigma" | "omega" | "enigma";
export type Scores = Partial<Record<TierKey, number>>;

export type QuizOption = { label: string; scores: Scores; scents?: string[] };
export type QuizQuestion = { id: string; prompt: string; kind?: "scent"; options: QuizOption[] };

export type Tier = {
  key: TierKey;
  name: string;
  rank: number;
  onesentence: string;
  definition: string;
  match: TierKey;
  scents: string[];
  traits: { label: string; value: number }[];
};

export const TIERS: Tier[] = [
  {
    key: "alpha", name: "Alpha", rank: 1, onesentence: "先到场、先决定、再把结果说清楚的人。",
    definition: "你在群体里最先接管的是场面的节奏：谁先说话、事情往哪里走、什么时候结束。你的判断通常比情绪早半步，因此别人容易跟着你走，也容易把难的决定推给你。你对领地敏感，被越线时反应快，但真正让你站稳的不是音量，是你说到做到的那部分。",
    match: "sigma", scents: ["雪松", "黑胡椒", "香根草"],
    traits: [{ label: "守护", value: 84 }, { label: "领地", value: 92 }, { label: "判断", value: 88 }, { label: "忍耐", value: 62 }, { label: "亲近", value: 70 }],
  },
  {
    key: "beta", name: "Beta", rank: 2, onesentence: "让混乱的场面重新有规则的人。",
    definition: "你不太抢第一个开口的位置，却常常是最后把事情定下来的人。你相信可复述的规则胜过一时的气势，所以你会把复杂的局面拆成几条能执行的约定。别人记住的是你稳，其实你的稳来自反复想过后果；你不喜欢被推着走，也不喜欢谁替你决定。",
    match: "delta", scents: ["纸莎草", "鼠尾草", "白茶"],
    traits: [{ label: "守护", value: 74 }, { label: "领地", value: 66 }, { label: "判断", value: 90 }, { label: "忍耐", value: 88 }, { label: "亲近", value: 64 }],
  },
  {
    key: "delta", name: "Delta", rank: 3, onesentence: "不站中间，也不肯站到角落的人。",
    definition: "你在任何固定的秩序里都留着一条自己的通道：需要时进入，不需要时退到边上。别人说你冷淡，其实是你在观察谁值得交出去多少。你的忍耐度高，能把很长的事情做完，但一旦决定不再等，你走得比谁都干净。",
    match: "gamma", scents: ["冷杉", "海盐", "鸢尾"],
    traits: [{ label: "守护", value: 80 }, { label: "领地", value: 70 }, { label: "判断", value: 74 }, { label: "忍耐", value: 90 }, { label: "亲近", value: 62 }],
  },
  {
    key: "gamma", name: "Gamma", rank: 4, onesentence: "把尖锐的话说到能听进去的人。",
    definition: "你擅长在两种立场之间找到能落地的那句台词，既不让场面崩掉，也不替谁圆谎。你看起来随和，其实界线清楚：可以陪你走很远，但不能替你承担你该承担的部分。你最强的时刻，是所有人都以为没得谈的时候，你先问出那个对的问题。",
    match: "beta", scents: ["橙花", "白茶", "广藿香"],
    traits: [{ label: "守护", value: 62 }, { label: "领地", value: 58 }, { label: "判断", value: 82 }, { label: "忍耐", value: 84 }, { label: "亲近", value: 68 }],
  },
  {
    key: "sigma", name: "Sigma", rank: 5, onesentence: "自己就是一套秩序的人。",
    definition: "你不需要挤进任何队形，也不打算另立一个。你走到哪里都能立刻读出这里的空气，然后决定参与多少。你的亲近来得慢，但一旦给出，就是真的把位置留出来。别人会说你难猜，其实你只是不接受被谁定义。",
    match: "alpha", scents: ["黑胡椒", "海盐", "雪松"],
    traits: [{ label: "守护", value: 58 }, { label: "领地", value: 76 }, { label: "判断", value: 70 }, { label: "忍耐", value: 66 }, { label: "亲近", value: 92 }],
  },
  {
    key: "omega", name: "Omega", rank: 6, onesentence: "把一屋子人的情绪都接着的人。",
    definition: "你对气氛的感知比语言早：谁在忍、谁在撑、谁快撑不住了，你先知道。你给出的照顾常常没人要求过，也因此容易被当成理所当然。你的力量不在抵抗，而在恢复——你能把一段关系从坏掉的边缘拉回来，只是要记得先把自己拉回来。",
    match: "enigma", scents: ["鸢尾", "橙花", "羊毛"],
    traits: [{ label: "守护", value: 88 }, { label: "领地", value: 60 }, { label: "判断", value: 66 }, { label: "忍耐", value: 78 }, { label: "亲近", value: 90 }],
  },
  {
    key: "enigma", name: "Enigma", rank: 7, onesentence: "站在规则之外，却让规则照常运转的人。",
    definition: "你身上同时有两套逻辑：该守的守得比谁都牢，该破的时候也不打招呼。你很少解释自己，因为解释本身就是在请求批准。别人对你的判断常常前后矛盾——冷淡、可靠、忽然很近——而你只是按自己的节拍来。",
    match: "omega", scents: ["冷杉", "广藿香", "香根草"],
    traits: [{ label: "守护", value: 70 }, { label: "领地", value: 86 }, { label: "判断", value: 92 }, { label: "忍耐", value: 58 }, { label: "亲近", value: 66 }],
  },
];

export const TIER_BY_KEY: Record<TierKey, Tier> = TIERS.reduce((all, tier) => {
  all[tier.key] = tier;
  return all;
}, {} as Record<TierKey, Tier>);

export const QUESTIONS: QuizQuestion[] = [
  {
    id: "q1", prompt: "包场的聚会里，你会先做哪件事？",
    options: [
      { label: "站到能看清所有入口的位置，谁来谁走心里有数", scores: { alpha: 2, enigma: 1 } },
      { label: "找到熟人最多的角落，把这一晚聊成一个小圈子", scores: { gamma: 2, omega: 1 } },
      { label: "看谁需要搭把手，忙完再回到自己那一摊", scores: { omega: 2, delta: 1 } },
      { label: "在窗边先把全场看一遍，等有人先走过来", scores: { sigma: 2, enigma: 1 } },
    ],
  },
  {
    id: "q2", prompt: "两个人当着你的面吵起来，你先做什么？",
    options: [
      { label: "让他们都停下来，把话按顺序说完", scores: { alpha: 2, beta: 1 } },
      { label: "把起头的那个先拉到一边，问清到底在争什么", scores: { beta: 2, gamma: 1 } },
      { label: "把最容易崩的那个人先带离现场", scores: { omega: 2, sigma: 1 } },
      { label: "不问，等他们吵完再看要不要收拾", scores: { delta: 2, enigma: 1 } },
    ],
  },
  {
    id: "q3", prompt: "手机只剩 3% 电量，还有一件没交代完的事。",
    options: [
      { label: "用最后一点电把结论发出去，剩下的明天再补", scores: { alpha: 2, beta: 1 } },
      { label: "先发一条「在忙，稍后回你」，把对方稳住", scores: { gamma: 2, omega: 1 } },
      { label: "干脆关机，等有电了一次说完", scores: { delta: 2, sigma: 1 } },
      { label: "把要交代的事情记在纸上，电来了再说", scores: { beta: 2, delta: 1 } },
    ],
  },
  {
    id: "q4", prompt: "走进一间坐满陌生人的屋子，你最先注意到什么？",
    options: [
      { label: "哪几个位置是这块场地真正的中心", scores: { alpha: 2, sigma: 1 } },
      { label: "这屋里谁说了算、谁在配合", scores: { beta: 2, enigma: 1 } },
      { label: "有没有人看起来不太自在", scores: { omega: 2, gamma: 1 } },
      { label: "出口在哪，我能不能随时离开", scores: { sigma: 2, delta: 1 } },
    ],
  },
  {
    id: "q5", prompt: "夜里两点，一件重要的事还没定下来。",
    options: [
      { label: "现在就把人叫起来定掉，拖到早上只会更糟", scores: { alpha: 2, omega: 1 } },
      { label: "先写清三种可选方案，早上直接摊开谈", scores: { beta: 2, delta: 1 } },
      { label: "谁最受影响就先问谁，别替别人决定", scores: { gamma: 2, omega: 1 } },
      { label: "睡一觉，明早再看它是不是真的重要", scores: { sigma: 2, delta: 1 } },
    ],
  },
  {
    id: "q6", prompt: "朋友临时取消了约好的事。",
    options: [
      { label: "问清原因，合理的就改期", scores: { gamma: 2, beta: 1 } },
      { label: "嘴上说没事，心里把这件事记下了", scores: { delta: 2, enigma: 1 } },
      { label: "直接说我不太高兴，让他知道", scores: { alpha: 2, sigma: 1 } },
      { label: "先问他是不是出了什么事，需不需要帮忙", scores: { omega: 2, gamma: 1 } },
    ],
  },
  {
    id: "q7", prompt: "你被误会了一件没做过的事。",
    options: [
      { label: "当场把时间线摆清楚，说完就不再解释", scores: { alpha: 2, beta: 1 } },
      { label: "找最信你的那个人先讲一遍", scores: { omega: 2, gamma: 1 } },
      { label: "不解释，该知道的人迟早会知道", scores: { sigma: 2, enigma: 1 } },
      { label: "先把误会可能造成的后果补上，再谈对错", scores: { beta: 2, delta: 1 } },
    ],
  },
  {
    id: "q8", prompt: "刚到一个新环境，第一周你会怎么过？",
    options: [
      { label: "尽快摸清这里的规则和谁定规则", scores: { beta: 2, alpha: 1 } },
      { label: "少说话，先看清楚每个人怎么做事", scores: { delta: 2, enigma: 1 } },
      { label: "先认识一两个能聊得来的人", scores: { gamma: 2, omega: 1 } },
      { label: "按自己的节奏做，合不合群随缘", scores: { sigma: 2, enigma: 1 } },
    ],
  },
  {
    id: "q9", prompt: "有人当着别人的面越过你的界线。",
    options: [
      { label: "当场按住，不给第二次", scores: { alpha: 2, delta: 1 } },
      { label: "先不动声色，事后单独找他把话说明白", scores: { beta: 2, gamma: 1 } },
      { label: "退一步，把位置重新划一次", scores: { sigma: 2, enigma: 1 } },
      { label: "先顺着场面走完，回去再说", scores: { omega: 2, delta: 1 } },
    ],
  },
  {
    id: "q10", prompt: "一个团队最乱的那一刻，你通常在做什么？",
    options: [
      { label: "接下指挥，把顺序定出来", scores: { alpha: 2, beta: 1 } },
      { label: "把散落的信息收集齐，等人来问", scores: { beta: 2, delta: 1 } },
      { label: "去找那个已经快撑不住的人", scores: { omega: 2, gamma: 1 } },
      { label: "先别添乱，等乱得差不多了再出手", scores: { enigma: 2, sigma: 1 } },
    ],
  },
  {
    id: "q11", prompt: "你留给别人的第一印象，最常是哪一种？",
    options: [
      { label: "有主见，不太好说服", scores: { alpha: 2, enigma: 1 } },
      { label: "稳，话不多但靠得住", scores: { beta: 2, delta: 1 } },
      { label: "好说话，什么都能聊", scores: { gamma: 2, omega: 1 } },
      { label: "有距离感，猜不透在想什么", scores: { sigma: 2, enigma: 1 } },
    ],
  },
  {
    id: "q12", prompt: "一段关系里，你最不肯让出的是什么？",
    options: [
      { label: "决定权，最后一句话得由我来说", scores: { alpha: 2, sigma: 1 } },
      { label: "公平，谁付出多少要说得清", scores: { beta: 2, gamma: 1 } },
      { label: "被需要的那部分，我想真的有用", scores: { omega: 2, delta: 1 } },
      { label: "自己的空间，谁都不能一直占着", scores: { sigma: 2, enigma: 1 } },
    ],
  },
  {
    id: "q13", prompt: "朋友把他的秘密交给你保管。",
    options: [
      { label: "收下，之后一句都不提", scores: { beta: 2, delta: 1 } },
      { label: "告诉他我会守住，但也劝他别再告诉第三个人", scores: { alpha: 2, gamma: 1 } },
      { label: "先问他为什么现在想说，看看他真正需要什么", scores: { omega: 2, gamma: 1 } },
      { label: "收下，心里记一笔这个人情", scores: { enigma: 2, sigma: 1 } },
    ],
  },
  {
    id: "q14", prompt: "约好七点，对方迟到了四十分钟。",
    options: [
      { label: "见到面就把话说明白，下次别这样", scores: { alpha: 2, beta: 1 } },
      { label: "先看他是不是路上出了事", scores: { omega: 2, gamma: 1 } },
      { label: "什么都没说，但那顿饭吃得很短", scores: { delta: 2, sigma: 1 } },
      { label: "照原计划吃完，回去再决定还要不要约", scores: { enigma: 2, beta: 1 } },
    ],
  },
  {
    id: "q15", prompt: "有人在你面前哭出来。",
    options: [
      { label: "递纸巾，坐过去，什么都不问", scores: { omega: 2, sigma: 1 } },
      { label: "问一句「发生什么了」，然后听他说完", scores: { gamma: 2, omega: 1 } },
      { label: "告诉他下一步怎么办，先把事情解决", scores: { alpha: 2, beta: 1 } },
      { label: "陪着，但保持一点距离，等他先开口", scores: { delta: 2, enigma: 1 } },
    ],
  },
  {
    id: "q16", prompt: "你被人依赖的时候，心里第一反应是？",
    options: [
      { label: "好，这件事我来负责", scores: { alpha: 2, omega: 1 } },
      { label: "他为什么找我？我得先弄清状况", scores: { beta: 2, enigma: 1 } },
      { label: "别让他失望", scores: { omega: 2, gamma: 1 } },
      { label: "可以，但只能到这一步", scores: { sigma: 2, delta: 1 } },
    ],
  },
  {
    id: "q17", prompt: "站在人多的场合中央，你最想做的动作是？",
    options: [
      { label: "让所有人朝同一个方向看", scores: { alpha: 2, enigma: 1 } },
      { label: "把话说清楚，让每个人知道下一步", scores: { beta: 2, gamma: 1 } },
      { label: "照应到最边上那个没说话的人", scores: { omega: 2, sigma: 1 } },
      { label: "找一个能看到全场又不被注意的位置", scores: { delta: 2, enigma: 1 } },
    ],
  },
  {
    id: "s1", kind: "scent", prompt: "闭眼想起一间旧木屋，你最先闻到的是？",
    options: [
      { label: "雨后冷杉和雪松的味道", scores: { alpha: 1, delta: 1 }, scents: ["冷杉", "雪松"] },
      { label: "旧纸、灰尘和干草的味道", scores: { beta: 1, gamma: 1 }, scents: ["纸莎草", "羊毛"] },
      { label: "有人刚擦过的木头和皂的味道", scores: { omega: 1, gamma: 1 }, scents: ["鸢尾", "白茶"] },
      { label: "火熄之后的烟和树皮味", scores: { sigma: 1, enigma: 1 }, scents: ["香根草", "广藿香"] },
    ],
  },
  {
    id: "s2", kind: "scent", prompt: "别人的衣领上，哪一种余味最让你停一下？",
    options: [
      { label: "冷调的松针和一点胡椒", scores: { alpha: 1, sigma: 1 }, scents: ["雪松", "黑胡椒"] },
      { label: "干净的白茶和刚刚洗过的棉布", scores: { omega: 1, beta: 1 }, scents: ["白茶", "羊毛"] },
      { label: "晒过的橙花，甜里有一点苦", scores: { gamma: 1, omega: 1 }, scents: ["橙花", "鸢尾"] },
      { label: "潮湿的土和深色的叶子", scores: { enigma: 1, delta: 1 }, scents: ["广藿香", "香根草"] },
    ],
  },
  {
    id: "s3", kind: "scent", prompt: "你想送给某个人的气味，会是哪一种？",
    options: [
      { label: "海边的风，盐和晒热的石头", scores: { sigma: 1, delta: 1 }, scents: ["海盐", "雪松"] },
      { label: "刚折断的树枝，清苦", scores: { delta: 1, alpha: 1 }, scents: ["冷杉", "香根草"] },
      { label: "一团晒过的羊毛，暖而钝", scores: { omega: 1, beta: 1 }, scents: ["羊毛", "纸莎草"] },
      { label: "不带名字的木头香，让人安静", scores: { enigma: 1, gamma: 1 }, scents: ["鼠尾草", "广藿香"] },
    ],
  },
];

export type QuizResult = {
  tier: Tier;
  level: string;
  scents: string[];
  serial: string;
  traits: { label: string; value: number }[];
  scores: Record<TierKey, number>;
};

/** 固定的汇总方式：等级取最高分，气味取气味题里出现最多的两个词。 */
export function scoreQuiz(answers: Array<number | null>): QuizResult {
  const scores = TIERS.reduce((all, tier) => {
    all[tier.key] = 0;
    return all;
  }, {} as Record<TierKey, number>);
  const scentCount = new Map<string, number>();
  const scentOrder: string[] = [];

  QUESTIONS.forEach((question, index) => {
    const pick = answers[index];
    if (pick === null || pick === undefined) return;
    const option = question.options[pick];
    if (!option) return;
    for (const [key, value] of Object.entries(option.scores)) {
      scores[key as TierKey] += value ?? 0;
    }
    for (const scent of option.scents ?? []) {
      if (!scentCount.has(scent)) scentOrder.push(scent);
      scentCount.set(scent, (scentCount.get(scent) ?? 0) + 1);
    }
  });

  let best = TIERS[0];
  for (const tier of TIERS) if (scores[tier.key] > scores[best.key]) best = tier;

  let scents = [...scentCount.entries()]
    .sort((a, b) => b[1] - a[1] || scentOrder.indexOf(a[0]) - scentOrder.indexOf(b[0]))
    .map(([scent]) => scent)
    .slice(0, 2);
  if (!scents.length) scents = best.scents.slice(0, 2);
  if (scents.length === 1) {
    const extra = best.scents.find((scent) => scent !== scents[0]);
    if (extra) scents = [scents[0], extra];
  }

  // 特质条：等级的基础读数为底，作答的差异让它这次略有不同，但同一份作答总是同一个数。
  const seed = answers.map((pick) => (pick === null || pick === undefined ? 0 : pick + 1)).join("");
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) % 9973;
  const jitter = (index: number) => ((hash >> (index * 2)) % 7) - 3;
  const traits = best.traits.map((trait, index) => ({
    label: trait.label,
    value: Math.max(20, Math.min(99, trait.value + jitter(index))),
  }));

  return {
    tier: best,
    level: `第 ${best.rank} / ${TIERS.length} 级`,
    scents,
    serial: answers.map((pick) => (pick === null || pick === undefined ? "0" : String(pick + 1))).join(""),
    traits,
    scores,
  };
}
