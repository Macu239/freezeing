// One-off: recompute aliases.pinyin with toPinyin (Simplified first, so 車 reads "che").
// Run: npx tsx --env-file=.env.local scripts/backfill-pinyin.mts
import { eq } from "drizzle-orm";
import { db, client } from "../lib/db";
import { aliases } from "../lib/schema";
import { toPinyin } from "../lib/pinyin";

const rows = await db
  .select({
    id: aliases.id,
    alias: aliases.alias,
    normalized: aliases.normalized,
    pinyin: aliases.pinyin,
  })
  .from(aliases);

let changed = 0;
for (const r of rows) {
  const py = toPinyin(r.normalized);
  if (py === r.pinyin) continue; // already correct, skip the write

  await db.update(aliases).set({ pinyin: py }).where(eq(aliases.id, r.id));
  changed++;
  if (changed <= 20) console.log(`${r.alias}: ${r.pinyin} -> ${py}`);
}

console.log(`checked ${rows.length} aliases, updated ${changed}`);
await client.end();
