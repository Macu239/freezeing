"use client";
import { useState } from "react";
import GuessInput from "./GuessInput";
import type { Accepted } from "@/app/api/guess/route";

export default function Game({
  questions,
}: {
  questions: { slot: number; text: string }[];
}) {
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<Accepted[]>([]);

  // finished: checked first, because questions[current] does not exist past the last one
  if (current === questions.length) {
    const total = results.reduce((sum, x) => sum + x.points, 0);
    return <h3>今日總分：{total} 分</h3>;
  }

  const q = questions[current];
  const r = results[current]; // the accepted answer for this question, if any

  if (r) {
    return (
      <div>
        <p>
          {r.canonical}：{r.points} 分（{r.tier}）
        </p>
        <button autoFocus onClick={() => setCurrent((c) => c + 1)}>
          {current + 1 < questions.length ? "下一題" : "看結果"}
        </button>
      </div>
    );
  }

  return (
    <div>
      <p>
        第 {current + 1} / {questions.length} 題
      </p>
      <h3>{q.text}</h3>
      <GuessInput
        key={current}
        slot={q.slot}
        onAccepted={(a) => setResults((prev) => [...prev, a])}
      />
    </div>
  );
}
