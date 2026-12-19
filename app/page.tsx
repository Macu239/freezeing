import { Suspense } from "react";
import { connection } from "next/server";
import { GameClient } from "@/components";
import { redis } from "@/lib/redis";
import { qkeys, SLOTS } from "@/lib/keys";
import { todayTaipei } from "@/lib/date";

async function TodayGame() {
  await connection(); // "this part runs per request", so new Date() is the real today
  const date = todayTaipei();
  const keys = Array.from({ length: SLOTS }, (_, i) => qkeys(date, i + 1).text);
  const texts = await redis.mget<(string | null)[]>(...keys);
  const qs = texts
    .map((text, i) => ({ slot: i + 1, text }))
    .filter((q): q is { slot: number; text: string } => q.text !== null);
  if (qs.length === 0) return <h3>今天沒有題目</h3>;
  return <GameClient questions={qs} date={date} />;
}

export default function Home() {
  return (
    <main>
      <h1>小眾生存指南</h1>
      <Suspense fallback={<h3>載入中...</h3>}>
        <TodayGame />
      </Suspense>
    </main>
  );
}
