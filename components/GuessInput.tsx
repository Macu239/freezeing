"use client";
import { useState, useEffect, useEffectEvent, useRef } from "react";
import type { GuessResponse, Accepted } from "@/app/api/guess/route";

/**
 * Input, countdown and auto-submit for one question.
 * Reports exactly once per question: onAccepted with the answer, or onTimeUp for 0 points.
 * @param slot - Which of the day's questions this input answers.
 * @param deadline - When this question's time runs out (ms timestamp, saved by Game).
 * @param onAccepted - Called with the accepted answer.
 * @param onTimeUp - Called when time runs out with no valid answer.
 */
export default function GuessInput({
  slot,
  deadline,
  onAccepted,
  onTimeUp,
}: {
  slot: number;
  deadline: number;
  onAccepted: (r: Accepted) => void;
  onTimeUp: () => void;
}) {
  const [text, setText] = useState("");
  const [msg, Setmsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const busy = useRef(false); // a request is on its way
  const done = useRef(false); // this question already reported to Game

  /**
   * Reports the final result to Game, at most once.
   * @param r - The accepted answer, or null for 0 points.
   */
  function finish(r: Accepted | null) {
    if (done.current) return;
    done.current = true;
    if (r) onAccepted(r);
    else onTimeUp();
  }

  /**
   * Sends one guess to the server.
   * @param guess - The text to check.
   * @returns The server's verdict, or null if the request failed.
   */
  async function send(guess: string): Promise<GuessResponse | null> {
    try {
      const res = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess, slot }),
      });
      if (res.status === 429) {
        Setmsg("太快了，休息一下");
        return null;
      }
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data: { ok: true; details: GuessResponse } = await res.json();
      return data.details;
    } catch (error) {
      if (error instanceof Error) console.error(error.message);
      Setmsg("發生錯誤，請再試一次");
      return null;
    }
  }

  /**
   * Submits a guess. Once time is up, any answer is final:
   * a 「你是說 X 嗎？」 match is accepted as X, anything else scores 0.
   * @param input - The text in the input box.
   * @param auto - True when the timer submitted it.
   */
  async function submit(input: string, auto = false) {
    if (input.trim() === "" || busy.current || done.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const d = await send(input);
      if (d?.status === "accepted") return finish(d);

      // time ran out while this request was on its way, or the timer sent it
      if (auto || Date.now() >= deadline) {
        if (d?.status === "confirm") {
          const again = await send(d.canonical); // the canonical name is an exact match
          return finish(again?.status === "accepted" ? again : null);
        }
        return finish(null);
      }

      if (d?.status === "wrong") {
        Setmsg("不在答案中");
        setText("");
      } else if (d?.status === "confirm") {
        Setmsg(`你是說 ${d.canonical} 嗎？`);
        setText(d.canonical);
      }
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  // reads the latest text on every tick without restarting the interval
  const onTick = useEffectEvent(() => {
    const t = Date.now();
    setNow(t);
    if (t < deadline || done.current || busy.current) return; // busy: that request finishes the question
    if (text.trim() === "") finish(null);
    else void submit(text, true);
  });

  useEffect(() => {
    const id = setInterval(() => onTick(), 250);
    return () => clearInterval(id);
  }, []);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    submit(text);
  }

  const secondsLeft = Math.max(0, Math.ceil((deadline - now) / 1000));

  return (
    <div>
      <input
        value={text}
        onKeyDown={handleKeyDown}
        onChange={(e) => {
          setText(e.target.value);
        }}
      ></input>
      <button
        onClick={() => submit(text)}
        disabled={loading}
        className="submitBtn"
      >
        submit
      </button>
      <p>{msg}</p>
      <p>剩下 {secondsLeft} 秒</p>
    </div>
  );
}
