"use client";
import { useState } from "react";
import type { GuessResponse } from "@/app/api/guess/route";

export default function GuessInput() {
  const [text, setText] = useState("");
  const [msg, Setmsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null); // id accepted -> points screen
  const [tier, setTier] = useState<string | null>(null); // id accepted -> points screen
  const [points, setPoints] = useState<number | null>(null); // id accepted -> points screen

  async function submit(input: string) {
    if (input.trim() === "" || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess: input }),
      });
      if (!res.ok) {
        if (res.status === 429) {
          Setmsg("太快了，休息一下");
        }
        throw new Error(`Request failed: ${res.status}`);
      }
      const data: { ok: true; details: GuessResponse } = await res.json();
      if (data.details.status === "wrong") {
        Setmsg("不在答案中");
        setText("");
      } else if (data.details.status === "confirm") {
        Setmsg(`Do u mean ${data.details.canonical}`);
        setText(`${data.details.canonical}`);
      } else {
        setResult(data.details.canonical);
        setTier(data.details.tier);
        setPoints(data.details.points);
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error(error.message);
      }
      Setmsg("發生錯誤，請再試一次");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    submit(text);
  }
  if (result !== null)
    return (
      <p>
        {result}: {points} 分 ({tier}){" "}
      </p>
    );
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
    </div>
  );
}
