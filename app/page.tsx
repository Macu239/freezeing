import Image from "next/image";
import { GuessInput } from "@/components";
import question from "@/data/questions/01_presidents.json";

export default function Home() {
  return (
    <main>
      <h1>小眾生存指南</h1>
      <h3>{question.question}</h3>
      <GuessInput />
    </main>
  );
}
