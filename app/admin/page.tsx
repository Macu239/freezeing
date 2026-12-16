// app/admin/page.tsx
import { db } from "@/lib/db";
import { questions, answers } from "@/lib/schema";
import { Suspense } from "react";
import { connection } from "next/server";

async function QuestionList() {
  await connection(); // "this part runs per request", so new Date() is the real today
  const qs = await db.select().from(questions).orderBy(questions.date);
  if (qs.length === 0) return <p>沒有題目</p>;
  return (
    <>
      {qs.map((q) => (
        <section key={q.id}>
          <h2>
            {q.text} | {q.date ?? "unscheduled"} slot {q.slot ?? "-"}
          </h2>
        </section>
      ))}
    </>
  );
}

export default async function AdminPage() {
  return (
    <main>
      <Suspense fallback={<p>載入中…</p>}>
        <QuestionList />
      </Suspense>
    </main>
  );
}
