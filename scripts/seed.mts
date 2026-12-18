import { db, client } from "../lib/db";
import { redis } from "../lib/redis";
import { and, eq } from "drizzle-orm";
import { questions, answers, aliases } from "../lib/schema";
import { todayTaipei } from "../lib/date";
import { qkeys, TTL, SLOTS } from "../lib/keys";

const date = process.argv[2] || todayTaipei();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`bad date: ${date}`);

async function seedSlot(slot: number) {
  const aliasObj: Record<string, string> = {};
  const pinyinObj: Record<string, string> = {};
  const canonicalObj: Record<string, string> = {};
  const priorObj: Record<string, number> = {};
  const k = qkeys(date, slot);

  const [q] = await db
    .select()
    .from(questions)
    .where(and(eq(questions.date, date), eq(questions.slot, slot))); // get the question for the given date and slot
  if (!q) {
    console.warn(`no question for ${date} slot ${slot}`);

    await redis.del(
      k.text,
      k.aliases,
      k.canonical,
      k.prior,
      k.pinyin,
      k.count,
      k.total,
    );
    return;
  }

  const ans = await db
    .select()
    .from(answers)
    .where(and(eq(answers.qid, q.id), eq(answers.approved, true))); //get the approved answers for that question list of objs[{},{}]

  const als = await db.select().from(aliases).where(eq(aliases.qid, q.id)); //get the aliases for that question list of objs[{},{}]

  const EPS = 1e-9;
  const sum = ans.reduce((s, a) => s + a.prior, 0);

  for (const a of ans) {
    if (sum > 1 + EPS) {
      console.warn(`Question ${q.id} has answers with total prior > 1`);
      continue;
    } // in case the answers were edited through the admin panel

    canonicalObj[a.id] = a.canonical;
    priorObj[a.id] = a.prior;
  }

  // highest prior first, so a shared pinyin goes to the more common answer
  als.sort((x, y) => (priorObj[y.aid] ?? 0) - (priorObj[x.aid] ?? 0));
  for (const al of als) {
    if (!(String(al.aid) in canonicalObj)) continue; // skip aliases of unapproved answers
    aliasObj[al.normalized] = String(al.aid);
    if (al.pinyin && !(al.pinyin in pinyinObj)) {
      pinyinObj[al.pinyin] = String(al.aid);
    }
  }
  if (Object.keys(aliasObj).length === 0) {
    console.warn(`no approved answers for question ${q.id}`);
    await redis.del(k.text, k.aliases, k.canonical, k.prior, k.pinyin, k.count, k.total);
    await redis.del(k.text, k.aliases, k.canonical, k.prior, k.pinyin, k.count, k.total);
    return;
  } // skip this slot; the loop goes on to the next one

  // seed redis with the question and its answers for the given date and slot
  const tx = redis.multi();
  tx.del(k.text, k.aliases, k.canonical, k.prior, k.pinyin);
  tx.set(k.text, q.text);
  tx.hset(k.aliases, aliasObj); //plural, multiple aliases can map to the same answer id
  tx.hset(k.canonical, canonicalObj); //singular, only one canonical name per answer id
  tx.hset(k.prior, priorObj); //singular, only one prior per answer id
  tx.hset(k.pinyin, pinyinObj); //one answer id per pinyin; highest prior wins
  // expire in 3 days
  tx.expire(k.text, TTL);
  tx.expire(k.aliases, TTL);
  tx.expire(k.canonical, TTL);
  tx.expire(k.prior, TTL);
  tx.expire(k.pinyin, TTL);
  await tx.exec();

  console.log(`seeded ${k.aliases}: ${Object.keys(aliasObj).length} aliases`);
}

for (let slot = 1; slot <= SLOTS; slot++) await seedSlot(slot);
await client.end();
