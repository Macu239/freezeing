// app/admin/page.tsx
import { db } from "@/lib/db";
import { questions, answers } from "@/lib/schema";
import { Suspense } from "react";
import { connection } from "next/server";
import { toggleApproved } from "./action";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";

async function QuestionList() {
  if (!isAdmin((await headers()).get("authorization"))) notFound();
  await connection(); // "this part runs per request", so new Date() is the real today
  const qs = await db.select().from(questions).orderBy(questions.date);
  const allAnswers = await db.select().from(answers).orderBy(answers.id);
  const byQuestion = new Map<number, (typeof allAnswers)[number][]>(); // explaine the syntax of this line
  for (const a of allAnswers) {
    const list = byQuestion.get(a.qid) ?? [];
    list.push(a);
    byQuestion.set(a.qid, list);
  }

  if (qs.length === 0) return <p>沒有題目</p>;
  return (
    <>
      {qs.map((q) => (
        <section key={q.id}>
          <h2>
            {q.text} | {q.date ?? "unscheduled"} slot {q.slot ?? "-"}
          </h2>
          <ul>
            {(byQuestion.get(q.id) ?? []).map((a) => (
              <li key={a.id}>
                {a.canonical} | prior {a.prior} | count {a.count}
                <form action={toggleApproved}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit">
                    {a.approved ? "✓ approved" : "approve"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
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
