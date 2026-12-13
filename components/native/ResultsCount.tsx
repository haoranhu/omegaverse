"use client";

import { useEffect, useState } from "react";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

// 报价旁的真实证明：把 Worker 上一次真实统计（过去 7 天生成的结果卡数）写出来。
// 数字只来自 /api/stats 的计数；取不到或是 0 时什么都不显示——不拿零当社会证明。
export function ResultsCount({ t }: { t: UiStrings }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/stats", { headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { results7d?: unknown } | null) => {
        const value = data && typeof data.results7d === "number" ? data.results7d : null;
        if (alive && value !== null) setCount(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (count === null || count < 1) return null;
  return <p className="ss-price-note">{formatMessage(t.resultsProof, { n: count })}</p>;
}

export default ResultsCount;
