import { normalize } from "../lib/normalize";
import { redis } from "../lib/redis";
import { todayTaipei } from "../lib/date";
import { qkeys } from "../lib/keys";

type Match = { id: string; via: "canonical" | "alias", canonical: string };
/**
 * Checks a player's guess against today's answer bank.
 * @example checkGuess("老蔣") // "01"
 * @param input - The raw guess as typed by the player.
 * @returns The matching answer id, or undefined if the guess is not valid.
 */
async function checkGuess(input: string): Promise<Match | undefined> {
  const k = qkeys(todayTaipei(), 1);
  const normalized = normalize(input);
  const id = await redis.hget<string>(k.aliases, normalized);
  if (id === null) return undefined;
  const canonical = await redis.hget<string>(k.canonical, id);
  if (canonical === null) return undefined;
  return { id: String(id), via: normalize(canonical) === normalized ? "canonical" : "alias", canonical};
}

//testing line
//console.log(checkGuess("老蔣"), checkGuess("阿 扁！"), checkGuess("台中"));
export { checkGuess };
