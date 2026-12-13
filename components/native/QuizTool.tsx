"use client";

// 二十道情境题，全程在本机计分：选题型 → 一题一屏 → 面板翻成一张纸卡，
// 卡上是等级、三条特征、信息素与七条等级得分条，可以导出 PNG。
// 结果出现之前结果区不存在；每一步的状态都写在面板上，看得见。

import { useCallback, useEffect, useRef, useState } from "react";
import {
  QUESTIONS,
  scoreQuiz,
  TIER_BY_KEY,
  type QuizResult,
  type Tier,
  type TierKey,
} from "../../lib/quiz-data";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

type Props = { t: UiStrings };

type Stage = "arrive" | "asking" | "result";
type Mode = "self" | "character";

const LETTERS = ["A", "B", "C", "D"];
// 固定次序：等级得分条与面板底部的刻度都按这个顺序排。
const BAR_ORDER: TierKey[] = ["enigma", "alpha", "delta", "beta", "gamma", "omega", "sigma"];
const GLYPH: Record<TierKey, string> = {
  alpha: "Α",
  beta: "Β",
  delta: "Δ",
  gamma: "Γ",
  sigma: "Σ",
  omega: "Ω",
  enigma: "Ξ",
};

function leadingTier(answers: Array<number | null>): Tier | null {
  if (!answers.some((a) => a !== null && a !== undefined)) return null;
  return scoreQuiz(answers).tier;
}

/* ---------- 导出：在浏览器里画一张结果卡 ---------- */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const char of Array.from(text)) {
    const next = line + char;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCard(result: QuizResult, t: UiStrings): HTMLCanvasElement {
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");

  const paper = "#F7E9E6";
  const ink = "#2A161C";
  const soft = "#6B4A52";
  const line = "#DFC7C8";
  const accent = "#8C4A5F";

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = soft;
  ctx.font = "500 28px 'Noto Sans SC', system-ui, sans-serif";
  ctx.fillText("OMEGAVERSE · ABO", 80, 120);
  ctx.textAlign = "right";
  ctx.fillText(formatMessage(t.resultRank, { rank: result.tier.rank }), width - 80, 120);
  ctx.textAlign = "left";

  ctx.fillStyle = accent;
  ctx.font = "600 132px 'Noto Serif SC', Georgia, serif";
  ctx.fillText(GLYPH[result.tier.key], 80, 268);

  ctx.fillStyle = ink;
  ctx.font = "600 52px 'Noto Serif SC', Georgia, serif";
  ctx.fillText(`${result.tier.name} · ${result.tier.onesentence}`, 80, 350);

  ctx.fillStyle = soft;
  ctx.font = "400 30px 'Noto Sans SC', system-ui, sans-serif";
  let y = 414;
  for (const textLine of wrapLines(ctx, result.tier.definition, width - 160)) {
    ctx.fillText(textLine, 80, y);
    y += 46;
  }

  y += 24;
  ctx.fillStyle = ink;
  ctx.font = "600 26px 'Noto Sans SC', system-ui, sans-serif";
  ctx.fillText(t.resultTraitsLabel, 80, y);
  y += 44;
  ctx.font = "400 30px 'Noto Sans SC', system-ui, sans-serif";
  for (const trait of result.traits) {
    ctx.fillStyle = soft;
    ctx.fillText(`${trait.label} ${trait.value}`, 96, y);
    y += 44;
  }

  y += 12;
  ctx.fillStyle = ink;
  ctx.font = "600 26px 'Noto Sans SC', system-ui, sans-serif";
  ctx.fillText(`${t.resultScentLabel}　${result.scents.join(" · ")}`, 80, y);
  y += 46;
  ctx.fillText(`${t.resultMatchLabel}　${TIER_BY_KEY[result.tier.match].name}`, 80, y);

  y += 40;
  const barTop = y + 30;
  const barMax = width - 300;
  const top = Math.max(...BAR_ORDER.map((key) => result.scores[key] ?? 0), 1);
  BAR_ORDER.forEach((key, index) => {
    const rowY = barTop + index * 56;
    ctx.fillStyle = soft;
    ctx.font = "500 26px 'Noto Sans SC', system-ui, sans-serif";
    ctx.fillText(TIER_BY_KEY[key].name, 80, rowY + 22);
    ctx.fillStyle = line;
    ctx.fillRect(280, rowY + 4, barMax, 16);
    ctx.fillStyle = key === result.tier.key ? accent : "#B98A9A";
    ctx.fillRect(280, rowY + 4, Math.round((barMax * (result.scores[key] ?? 0)) / top), 16);
    ctx.fillStyle = soft;
    ctx.textAlign = "right";
    ctx.fillText(String(result.scores[key] ?? 0), width - 80, rowY + 22);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = soft;
  ctx.font = "400 24px 'Noto Sans SC', system-ui, sans-serif";
  ctx.fillText(t.resultScoreLine, 80, height - 70);

  return canvas;
}

export default function QuizTool({ t }: Props) {
  const [stage, setStage] = useState<Stage>("arrive");
  // 测谁：自己或角色。默认给自己测，主按钮一进门就能按。
  const [mode, setMode] = useState<Mode>("self");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    new Array(QUESTIONS.length).fill(null),
  );
  const [result, setResult] = useState<QuizResult | null>(null);
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<HTMLDivElement | null>(null);

  const start = useCallback(() => {
    setStatus("");
    setAnswers(new Array(QUESTIONS.length).fill(null));
    setIndex(0);
    setResult(null);
    setStage("asking");
  }, []);

  const pick = useCallback(
    (option: number) => {
      const next = answers.slice();
      next[index] = option;
      setAnswers(next);
      if (index >= QUESTIONS.length - 1) {
        const computed = scoreQuiz(next);
        setResult(computed);
        setStage("result");
      } else {
        setIndex(index + 1);
      }
    },
    [answers, index],
  );

  const back = useCallback(() => {
    setIndex((current) => Math.max(0, current - 1));
  }, []);

  const restart = useCallback(() => {
    setAnswers(new Array(QUESTIONS.length).fill(null));
    setIndex(0);
    setResult(null);
    setStatus("");
    setStage("arrive");
  }, []);

  // 结果卡上看得到每一题选了什么；点题号在原地打开那一题，结果卡留在下面，
  // 改完立刻重算——访客不必离开自己的结果。
  const review = useCallback((questionIndex: number) => {
    setEditing(questionIndex);
    setStatus("");
  }, []);

  const applyAnswer = useCallback(
    (questionIndex: number, option: number) => {
      const next = answers.slice();
      next[questionIndex] = option;
      setAnswers(next);
      setResult(scoreQuiz(next));
      setEditing(null);
      setStatus("");
    },
    [answers],
  );

  const exportPng = useCallback(async () => {
    if (!result || exporting) return;
    setExporting(true);
    setStatus("");
    try {
      const canvas = drawCard(result, t);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("blob_failed");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `omegaverse-${result.tier.key}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatus(t.exportDone);
    } catch {
      setStatus(t.exportFailed);
    } finally {
      setExporting(false);
    }
  }, [result, exporting, t]);

  useEffect(() => {
    if (stage !== "result" || !cardRef.current) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cardRef.current.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
  }, [stage]);

  const question = QUESTIONS[index];
  const lead = stage === "asking" ? leadingTier(answers) : result?.tier ?? null;
  const progress = stage === "result" ? 100 : (index / QUESTIONS.length) * 100;

  return (
    <section
      className="ss-tool"
      id="abo-quiz"
      data-capability="abo-twenty-question-test"
      data-operation="tool-spec"
      data-state={stage === "result" ? "result" : stage === "asking" ? "working" : "idle"}
      aria-label={t.quizToolLabel}
    >
      {stage !== "result" ? (
        <div className="ss-tool-part ss-tool-panel" data-tool-panel="quiz">
          <p className="ss-tool-kicker">{t.quizKicker}</p>

          <div
            className="ss-mode"
            role="radiogroup"
            aria-label={t.quizModeGroupLabel}
            ref={modeRef}
            data-tool-input="mode"
          >
            {(["self", "character"] as const).map((value) => (
              <label
                key={value}
                className="ss-mode-option"
                data-mode={value}
                data-checked={mode === value ? "true" : "false"}
              >
                <input
                  type="radio"
                  name="quiz-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => {
                    setMode(value);
                    setStatus("");
                  }}
                />
                <span>{value === "self" ? t.quizModeSelf : t.quizModeCharacter}</span>
              </label>
            ))}
          </div>

          {stage === "arrive" ? (
            <>
              <button
                type="button"
                className="ss-primary"
                data-primary="true"
                data-jtbd-action="start"
                data-tool-action="start"
                onClick={start}
              >
                {t.quizStart}
              </button>
              <p className="ss-tool-hint">{t.quizHint}</p>
            </>
          ) : (
            <>
              <div className="ss-asking-head">
                <p className="ss-asking-count" data-progress>
                  {formatMessage(t.quizProgress, { current: index + 1, total: QUESTIONS.length })}
                </p>
                <p className="ss-asking-mode">
                  {mode === "character" ? t.quizModeCharacter : t.quizModeSelf}
                </p>
              </div>
              <div
                className="ss-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={QUESTIONS.length}
                aria-valuenow={index}
                aria-label={t.quizProgressLabel}
              >
                <span className="ss-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <h2 className="ss-question-title">{question.prompt}</h2>
              <div className="ss-options" role="group" aria-label={t.quizOptionsLabel}>
                {question.options.map((option, optionIndex) => (
                  <button
                    type="button"
                    className="ss-option"
                    data-option
                    data-option-index={optionIndex}
                    key={optionIndex}
                    onClick={() => pick(optionIndex)}
                  >
                    <span className="ss-option-letter" aria-hidden="true">
                      {LETTERS[optionIndex]}
                    </span>
                    <span className="ss-option-text">{option.label}</span>
                  </button>
                ))}
              </div>
              <div className="ss-asking-foot">
                <button
                  type="button"
                  className="ss-quiet"
                  data-tool-action="back"
                  onClick={back}
                  disabled={index === 0}
                >
                  {t.quizBack}
                </button>
                <p className="ss-asking-note">{t.quizTapNote}</p>
              </div>
            </>
          )}

          {status ? (
            <p className="ss-tool-status" role="status" aria-live="polite">
              {status}
            </p>
          ) : null}

          <div className="ladder" aria-hidden="true" data-tool-ladder>
            {BAR_ORDER.map((key) => (
              <span
                key={key}
                className={
                  lead && lead.key === key ? "ladder-step is-lit" : "ladder-step"
                }
                data-lit={lead && lead.key === key ? "true" : undefined}
              >
                <span className="ladder-tick" />
                <span className="ladder-name">{TIER_BY_KEY[key].name}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {stage === "result" && result ? (
        <div ref={cardRef} data-tool-output="result">
          {editing !== null ? (
            <div className="ss-tool-part ss-editing" data-tool-panel="edit">
              <div className="ss-asking-head">
                <p className="ss-asking-count">
                  {formatMessage(t.quizProgress, { current: editing + 1, total: QUESTIONS.length })}
                </p>
                <p className="ss-asking-mode">
                  {mode === "character" ? t.quizModeCharacter : t.quizModeSelf}
                </p>
              </div>
              <h2 className="ss-question-title">{QUESTIONS[editing].prompt}</h2>
              <div className="ss-options" role="group" aria-label={t.quizOptionsLabel}>
                {QUESTIONS[editing].options.map((option, optionIndex) => (
                  <button
                    type="button"
                    className={answers[editing] === optionIndex ? "ss-option is-chosen" : "ss-option"}
                    data-option
                    data-option-index={optionIndex}
                    key={optionIndex}
                    onClick={() => applyAnswer(editing, optionIndex)}
                  >
                    <span className="ss-option-letter" aria-hidden="true">
                      {LETTERS[optionIndex]}
                    </span>
                    <span className="ss-option-text">{option.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="ss-quiet"
                data-tool-action="result"
                onClick={() => setEditing(null)}
              >
                {t.quizBackToResult}
              </button>
            </div>
          ) : null}
          <div className="result-card">
            <div className="rc-main">
              <div className="rc-head">
                <span className="rc-glyph" aria-hidden="true">
                  {GLYPH[result.tier.key]}
                </span>
                <div className="rc-title">
                  <p className="rc-label">{t.resultCardLabel}</p>
                  <h2 className="rc-name" data-result-tier={result.tier.key}>
                    {result.tier.name} · {result.tier.onesentence}
                  </h2>
                  <p className="result-tier" data-result-rank={result.tier.rank}>
                    {formatMessage(t.resultRank, { rank: result.tier.rank })}
                  </p>
                </div>
              </div>

              <p className="result-def">{result.tier.definition}</p>

              <dl className="rc-meta">
                <div>
                  <dt>{t.resultScentLabel}</dt>
                  <dd>{result.scents.join(" · ")}</dd>
                </div>
                <div>
                  <dt>{t.resultMatchLabel}</dt>
                  <dd>{TIER_BY_KEY[result.tier.match].name}</dd>
                </div>
              </dl>

              <div className="rc-actions">
                <button
                  type="button"
                  className="card-action"
                  data-tool-action="export"
                  onClick={exportPng}
                  aria-busy={exporting}
                >
                  {exporting ? t.exportPngBusy : t.exportPng}
                </button>
                <button type="button" className="card-quiet" data-tool-action="restart" onClick={restart}>
                  {t.restart}
                </button>
              </div>
              {status ? (
                <p className="ss-card-status" role="status" aria-live="polite">
                  {status}
                </p>
              ) : null}

              <p className="rc-fine">{t.resultScoreLine}</p>
            </div>

            <div className="rc-side">
              <div className="rc-block">
                <p className="rc-label">{t.resultTraitsLabel}</p>
                <ul className="rc-traits">
                  {result.traits.map((trait) => (
                    <li key={trait.label}>
                      <span>{trait.label}</span>
                      <span className="rc-trait-value">{trait.value}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rc-bars" role="group" aria-label={t.quizScoresLabel}>
                {BAR_ORDER.map((key) => {
                  const score = result.scores[key] ?? 0;
                  const top = Math.max(...BAR_ORDER.map((k) => result.scores[k] ?? 0), 1);
                  return (
                    <div
                      className={key === result.tier.key ? "rc-bar is-top" : "rc-bar"}
                      key={key}
                      data-score={score}
                    >
                      <span className="rc-bar-label">{TIER_BY_KEY[key].name}</span>
                      <span className="rc-bar-track">
                        <span
                          className="rc-bar-fill"
                          style={{ width: `${Math.round((score / top) * 100)}%` }}
                        />
                      </span>
                      <span className="rc-bar-value">{score}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        
          <div className="rc-review" role="group" aria-label={t.quizReviewLabel}>
            <p className="rc-review-label">{t.quizReviewLabel}</p>
            <div className="rc-review-dots">
              {QUESTIONS.map((question, questionIndex) => {
                const chosen = answers[questionIndex];
                const chosenLabel = chosen == null ? t.quizReviewNone : question.options[chosen].label;
                return (
                  <button
                    key={questionIndex}
                    type="button"
                    className="rc-review-dot"
                    data-option
                    data-option-index={chosen ?? undefined}
                    data-question-index={questionIndex}
                    onClick={() => review(questionIndex)}
                    aria-label={formatMessage(t.quizReviewAria, { n: questionIndex + 1, answer: chosenLabel })}
                  >
                    {formatMessage(t.quizReviewDot, { n: questionIndex + 1 })}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
