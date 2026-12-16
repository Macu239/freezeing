import Image from "next/image";
import { GuessInput } from "@/components";
import { redis } from "@/lib/redis";
import { qkeys } from "@/lib/keys";
import { todayTaipei } from "@/lib/date";

export default function Home() {
  return (
    <main>
      <h1>小眾生存指南</h1>
      <h3>{redis.get(qkeys(todayTaipei(), 1).text)}</h3>
      <GuessInput />
    </main>
  );
}
