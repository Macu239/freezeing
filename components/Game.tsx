"use client";
import { useState, useEffect } from "react";
import GuessInput from "./GuessInput";
import type { Accepted } from "@/app/api/guess/route";

type Saved = { current: number; results: Accepted[] };

/**
 * Reads today's saved progress from localStorage. Browser only: Game is
 * rendered through GameClient (ssr: false), so this never runs on the server.
 * @param date - The Taipei date, part of the storage key.
 * @returns The saved progress, or null if there is none or it is unreadable.
 */
function loadSaved(date: string): Saved | null {
  const raw = localStorage.getItem(`game:${date}`);
  if (raw === null) return null;

  try {
    return JSON.parse(raw) as Saved;
  } catch {
    return null;
  }
}

export default function Game({
  questions,
  date,
}: {
  questions: { slot: number; text: string }[];
  date: string;
}) {
  const [current, setCurrent] = useState(() => loadSaved(date)?.current ?? 0);
  const [results, setResults] = useState<Accepted[]>(
    () => loadSaved(date)?.results ?? [],
  );
  useEffect(() => {
    localStorage.setItem(`game:${date}`, JSON.stringify({ current, results }));
  }, [date, current, results]);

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
