import { checkGuess } from "../lib/lookup";

// Smoke test: run sample guesses against today's seeded data in Redis.
const guesses = ["老蔣", "蔣中正", "台中", "臺北１０１"];

for (const g of guesses) {
  console.log(g, "->", await checkGuess(g));
}
