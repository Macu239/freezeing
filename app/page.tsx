import { Suspense } from "react";
import { connection } from "next/server";
import { GuessInput } from "@/components";
import { redis } from "@/lib/redis";
import { qkeys } from "@/lib/keys";
import { todayTaipei } from "@/lib/date";

async function QuestionText() {
  await connection(); // "this part runs per request", so new Date() is the real today
  const text = await redis.get<string>(qkeys(todayTaipei(), 1).text);
  return <h3>{text ?? "今天沒有題目"}</h3>;
}
export default function Home() {
  return (
    <main>
      <h1>小眾生存指南</h1>
      <Suspense fallback={<h3>載入中...</h3>}>
        <QuestionText />
      </Suspense>
      <GuessInput />
    </main>
  );
}
