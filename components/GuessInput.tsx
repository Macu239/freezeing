"use client";
import { useState } from "react";
import { checkGuess, canonicalMap } from "@/lib/lookup";

export default function GuessInput() {
  const [text, setText] = useState("");
  const [msg, Setmsg] = useState("");
  const [result, setResult] = useState<string | null>(null); // id accepted -> points screen

  function submit(input: string) {
    if (input.trim() === "") return;
    const match = checkGuess(input);

    if (match === undefined) {
      Setmsg("不在答案中");
      setText("");
    } else if (match.via == "canonical") {
      setResult(match.id);
    } else if (match.via == "alias") {
      Setmsg(`Do u mean ${canonicalMap.get(match.id)}`);
      setText(`${canonicalMap.get(match.id)}`);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    submit(text);
  }
  if (result !== null) return <p>{canonicalMap.get(result)}: ? 分</p>;
  return (
    <div>
      <input
        value={text}
        onKeyDown={handleKeyDown}
        onChange={(e) => {
          setText(e.target.value);
        }}
      ></input>
      <button onClick={() => submit(text)} className="submitBtn">
        submit
      </button>
      <p>{msg}</p>
    </div>
  );
}
