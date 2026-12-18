import { checkGuess } from "../lib/lookup";
import { todayTaipei } from "../lib/date";

// Smoke test: run sample guesses against today's seeded data in Redis.
// Usage: npx tsx --env-file=.env.local scripts/check.mts [slot]   (default slot 1)
const slot = Number(process.argv[2] ?? 1);
const date = todayTaipei();
const guesses = ["小英", "蔡英文", "台中", "臺北１０１"];

for (const g of guesses) {
  console.log(`${date} q${slot}`, g, "->", await checkGuess(g, date, slot));
}
