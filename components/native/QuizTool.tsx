"use client";

// 20 道四选一情境题，本机计分，结果是一张可以导出、可以分享的卡。
// 不作答不占位：结果区在算出结果之前不存在。

import { useCallback, useEffect, useRef, useState } from "react";
import { QUESTIONS, scoreQuiz, type QuizResult, type Tier, TIER_BY_KEY } from "../../lib/quiz-data";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { SiteEvents } from "../../components/SiteEvents";

type Props = { t: UiStrings };

const LETTERS = ["A", "B", "C", "D"];

function drawCard(result: QuizResult, t: UiStrings): HTMLCanvasElement {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");

  const bg = "#12302a";
  const panel = "#1b4038";
  const text = "#eff2e8";
  const soft = "#c6cbbd";
  const accent = "#e7b24c";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = panel;
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  ctx.fillStyle = soft;
  ctx.font = "500 30px system-ui, sans-serif";
  ctx.fillText(`OMEGAVERSE · ABO ${result.level}`, 80, 118);

  ctx.fillStyle = accent;
  ctx.fillRect(80, 150, 88, 6);

  ctx.fillStyle = text;
  ctx.font = "600 128px system-ui, sans-serif";
  ctx.fillText(result.tier.name.toUpperCase(), 80, 320);

  ctx.fillStyle = soft;
  ctx.font = "400 34px system-ui, sans-serif";
  ctx.fillText(result.level, 80, 378);

  ctx.fillStyle = text;
  ctx.font = "400 32px system-ui, sans-serif";
  const chars = [...result.tier.definition];
  let line = "";
  let y = 452;
  for (const char of chars) {
    line += char;
    if ([...line].length >= 29 || char === "\n") {
      ctx.fillText(line, 80, y);
      y += 50;
      line = "";
      if (y > 780) break;
    }
  }
  if (line) ctx.fillText(line, 80, y);

  ctx.fillStyle = accent;
  ctx.font = "500 28px system-ui, sans-serif";
  ctx.fillText(`${t.resultScentLabel}`, 80, 900);
  ctx.fillStyle = text;
  ctx.font = "600 52px system-ui, sans-serif";
  ctx.fillText(result.scents.join(" · "), 80, 962);

  ctx.font = "400 26px system-ui, sans-serif";
  result.traits.forEach((trait, index) => {
    const top = 1030 + index * 46;
    ctx.fillStyle = soft;
    ctx.fillText(trait.label, 80, top + 8);
    ctx.fillStyle = panel;
    ctx.fillRect(200, top - 12, 640, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(200, top - 12, (640 * trait.value) / 100, 18);
    ctx.fillStyle = text;
    ctx.fillText(String(trait.value), 860, top + 8);
  });

  ctx.fillStyle = soft;
  ctx.font = "400 26px system-ui, sans-serif";
  ctx.fillText(`${t.resultMatchLabel} · ${TIER_BY_KEY[result.tier.match].name}`, 80, 1290);
  ctx.fillText(`${t.resultSerialLabel} · ${result.serial}`, 560, 1290);

  return canvas;
}

export function QuizTool({ t }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(() => QUESTIONS.map(() => null));
  const [state, setState] = useState<"answering" | "result">("answering");
  const [result, setResult] = useState<QuizResult | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [status, setStatus] = useState("");
  const [warn, setWarn] = useState(false);
  const [mode, setMode] = useState<"one-by-one" | "demo">("one-by-one");
  const [exporting, setExporting] = useState(false);
  const [cloud, setCloud] = useState<{ state: "idle" | "busy" | "text" | "missing" | "error"; text?: string }>({
    state: "idle",
  });
  const rootRef = useRef<HTMLElement | null>(null);

  const question = QUESTIONS[index];
  const total = QUESTIONS.length;
  const pick = answers[index];

  useEffect(() => {
    if (state === "result") return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [state]);

  const choose = (option: number) => {
    setAnswers((current) => current.map((value, position) => (position === index ? option : value)));
    setStatus("");
    setWarn(false);
  };

  const finish = useCallback((finalAnswers: Array<number | null>) => {
    setResult(scoreQuiz(finalAnswers));
    setState("result");
    window.setTimeout(() => {
      const node = rootRef.current;
      if (!node) return;
      const top = node.getBoundingClientRect().top + window.scrollY - 12;
      window.scrollTo({ top, behavior: "auto" });
    }, 0);
  }, []);

  const next = () => {
    if (mode === "demo") {
      randomize();
      return;
    }
    if (pick === null) {
      setWarn(true);
      return;
    }
    if (index < total - 1) {
      setIndex(index + 1);
      return;
    }
    finish(answers);
  };

  const back = () => {
    if (index > 0) setIndex(index - 1);
  };

  const randomize = () => {
    const picked = QUESTIONS.map(() => Math.floor(Math.random() * 4));
    setAnswers(picked);
    setWarn(false);
    finish(picked);
  };

  const changeMode = (value: string) => {
    setMode(value === "demo" ? "demo" : "one-by-one");
    setAnswers(QUESTIONS.map(() => null));
    setIndex(0);
    setSeconds(0);
    setResult(null);
    setState("answering");
    setStatus("");
    setWarn(false);
  };

  const restart = () => {
    setAnswers(QUESTIONS.map(() => null));
    setIndex(0);
    setSeconds(0);
    setResult(null);
    setState("answering");
    setStatus("");
    setWarn(false);
    setCloud({ state: "idle" });
  };

  const exportPng = async () => {
    if (!result) return;
    setExporting(true);
    setStatus("");
    try {
      const canvas = drawCard(result, t);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((value) => resolve(value), "image/png"));
      if (!blob) throw new Error("to_blob_failed");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `omegaverse-${result.tier.key}-${result.serial}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setStatus(t.exportPngFailed);
    } finally {
      setExporting(false);
    }
  };

  const share = async () => {
    if (!result) return;
    const text = `${result.tier.name} · ${result.level} · ${t.resultScentLabel} ${result.scents.join(" · ")}`;
    const url = window.location.origin + "/";
    try {
      if (navigator.share) {
        await navigator.share({ title: "Omegaverse测试", text, url });
        setStatus(t.shareCopied);
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setStatus(t.shareCopied);
    } catch {
      setStatus(t.shareFailed);
    }
  };

  const askCloud = async () => {
    if (!result) return;
    setCloud({ state: "busy" });
    try {
      const response = await fetch("/api/readings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers, tier: result.tier.key, level: result.level }),
      });
      const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
      if (response.ok && data.text) {
        setCloud({ state: "text", text: data.text });
        return;
      }
      if (data.error === "api_key_missing" || response.status === 503) {
        setCloud({ state: "missing" });
        return;
      }
      setCloud({ state: "error" });
    } catch {
      setCloud({ state: "error" });
    }
  };

  const progress = Math.round(((index + (pick === null ? 0 : 1)) / total) * 100);

  return (
    <section
      className="ss-tool"
      id="tool"
      ref={rootRef}
      data-capability="abo-quiz"
      data-operation="score-quiz"
      data-state={warn ? "error" : state === "result" ? "success" : "idle"}
      aria-label={t.quizLabel}
    >
      <SiteEvents />

      {state === "answering" ? (
        <div className="ss-quiz">
          <div className="ss-quiz-head">
            <div
              className="ss-progress"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-label={formatMessage(t.quizProgress, { current: index + 1, total })}
            >
              <span className="ss-progress-fill" style={{ width: `${Math.max(5, progress)}%` }} />
            </div>
            <p className="ss-quiz-count" data-progress="">
              {formatMessage(t.quizProgress, { current: index + 1, total })}
            </p>
            <p className="ss-quiz-time">{formatMessage(t.quizElapsed, { seconds })}</p>
            <label className="ss-quiz-mode">
              <span className="ss-quiz-mode-label">{t.quizModeLabel}</span>
              <select
                id="answers"
                name="answers"
                data-tool-input="answers"
                data-input="answers"
                className="ss-select"
                value={mode}
                onChange={(event) => changeMode(event.target.value)}
              >
                <option value="one-by-one">{t.quizModeOneByOne}</option>
                <option value="demo">{t.quizModeDemo}</option>
              </select>
            </label>
          </div>

          <div className="ss-question" key={question.id}>
            <h2 className="ss-question-title" id="question-title">
              {question.prompt}
            </h2>
            <div className="ss-options" role="group" aria-labelledby="question-title">
              {question.options.map((option, optionIndex) => (
                <button
                  key={option.label}
                  type="button"
                  className="ss-option"
                  data-option=""
                  aria-pressed={pick === optionIndex}
                  data-selected={pick === optionIndex ? "" : undefined}
                  onClick={() => choose(optionIndex)}
                >
                  <span className="ss-option-letter" aria-hidden="true">
                    {LETTERS[optionIndex]}
                  </span>
                  <span className="ss-option-label">{option.label}</span>
                </button>
              ))}
            </div>
            {mode === "demo" ? <p className="ss-quiz-demo-line">{t.quizDemoHint}</p> : null}
          </div>

          <div className="ss-quiz-foot">
            <button
              type="button"
              className="ss-primary ss-quiz-next"
              data-primary=""
              data-tool-primary=""
              data-tool-action="primary"
              data-ready={mode === "demo" || pick !== null ? "true" : "false"}
              onClick={next}
            >
              {mode === "demo"
                ? t.quizDemoGo
                : pick === null
                  ? t.quizPickHint
                  : index === total - 1
                    ? t.quizFinish
                    : t.quizNext}
            </button>
            <button type="button" className="ss-quiet" data-tool-action="back" onClick={back} disabled={index === 0}>
              {t.quizBack}
            </button>
            <button type="button" className="ss-quiet" data-tool-action="random" onClick={randomize}>
              {t.quizRandom}
            </button>
            {pick === null ? (
              <p
                className="ss-hint"
                id="quiz-hint"
                data-tool-hint=""
                data-tool-output={warn || pick === null ? t.quizNotReady : undefined}
                data-tool-error={warn ? "" : undefined}
                role={warn ? "alert" : "status"}
              >
                {t.quizNotReady}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {state === "result" && result ? (
        <div className="ss-result-wrap">
          <div
            className="ss-result-card"
            data-result=""
            data-tool-output={`${result.tier.name} · ${result.level} · ${result.scents.join(" / ")}`}
            tabIndex={-1}
          >
            <div className="ss-card-top">
              <span className="ss-card-mark">{t.resultTitle}</span>
              <span className="ss-card-note">{t.resultCardMark}</span>
            </div>
            <div className="ss-card-head">
              <div>
                <h2 className="ss-card-name">{result.tier.name}</h2>
                <p className="ss-card-level">{formatMessage(t.resultRankOf, { rank: result.tier.rank, total: 7 })}</p>
              </div>
              <div className="ss-card-scents">
                <p className="ss-card-label">{t.resultScentLabel}</p>
                <p className="ss-card-scent">{result.scents.join(" · ")}</p>
              </div>
            </div>

            <div className="ss-card-actions">
              <button
                type="button"
                className="ss-primary"
                data-tool-action="export"
                onClick={exportPng}
                aria-busy={exporting}
              >
                {exporting ? t.exportPngBusy : t.exportPng}
              </button>
              <button type="button" className="ss-secondary" data-tool-action="share" onClick={share}>
                {t.share}
              </button>
              <button type="button" className="ss-quiet" data-tool-action="restart" onClick={restart} aria-label={t.restartLabel}>
                {t.restart}
              </button>
            </div>
            {status ? (
              <p className="ss-status" role="status" aria-live="polite">
                {status}
              </p>
            ) : null}

            <p className="ss-card-def">{result.tier.definition}</p>

            <div className="ss-bars" role="group" aria-label={t.resultTraitsLabel}>
              {result.traits.map((trait) => (
                <div className="ss-bar-row" key={trait.label} data-trait-bar={trait.value}>
                  <span className="ss-bar-label">{trait.label}</span>
                  <span className="ss-bar-track">
                    <span className="ss-bar-fill" style={{ width: `${trait.value}%` }} />
                  </span>
                  <span className="ss-bar-value">{trait.value}</span>
                </div>
              ))}
            </div>

            <div className="ss-card-foot">
              <p>
                <span className="ss-card-label">{t.resultMatchLabel}</span> {TIER_BY_KEY[result.tier.match].name}
              </p>
              <p>
                <span className="ss-card-label">{t.resultSerialLabel}</span> {result.serial}
              </p>
            </div>
            <p className="ss-card-fine">{t.resultScoreLine}</p>
          </div>

          <div className="ss-cloud">
            <div>
              <h3 className="ss-cloud-title">{t.cloudTitle}</h3>
              <p className="ss-cloud-body">{t.cloudBody}</p>
            </div>
            <button
              type="button"
              className="ss-secondary"
              onClick={askCloud}
              disabled={cloud.state === "busy"}
              aria-busy={cloud.state === "busy"}
            >
              {cloud.state === "busy" ? t.cloudBusy : t.cloudAction}
            </button>
            {cloud.state === "missing" ? <p className="ss-cloud-note">{t.cloudMissing}</p> : null}
            {cloud.state === "error" ? <p className="ss-cloud-note">{cloud.state === "error" ? t.cloudFailed : ""}</p> : null}
            {cloud.state === "text" && cloud.text ? (
              <div className="ss-cloud-text">
                <p className="ss-card-label">{t.cloudDone}</p>
                <p>{cloud.text}</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
