import question from "../data/questions/question-1.json";
import { normalize } from "@/lib/normalize";

const aliasesMap: Map<string, string> = new Map<string, string>();
const canonicalMap = new Map<string, string>();

/**
 * Fills aliasesMap with normalized alias -> answer id for every answer
 * (canonical name included). Warns if one normalized alias maps to two
 * different answers; the later answer wins.
 * @returns Nothing; mutates the module-level aliasesMap.
 */
function buildAliasMap(): void {
  for (const ans of question.answers) {
    for (const alias of [ans.canonical, ...ans.aliases]) {
      const normalized = normalize(alias);
      const exist = aliasesMap.get(normalized);
      if (exist !== undefined && exist !== ans.id) {
        console.warn(
          `collision: "${normalized}" is both ${exist} and ${ans.id}`,
        );
      }
      aliasesMap.set(normalized, ans.id);
    }
    canonicalMap.set(ans.id, ans.canonical);
  }
}

buildAliasMap();
type Match = { id: string; via: "canonical" | "alias" };
/**
 * Checks a player's guess against today's answer bank.
 * @example checkGuess("老蔣") // "01"
 * @param input - The raw guess as typed by the player.
 * @returns The matching answer id, or undefined if the guess is not valid.
 */
function checkGuess(input: string): Match | undefined {
  const normalized = normalize(input);
  const id = aliasesMap.get(normalized);
  if (id) {
    if (normalized === normalize(canonicalMap.get(id) ?? "")) {
      return { id: id, via: "canonical" };
    } else {
      return { id: id, via: "alias" };
    }
  }
  return undefined;
}

//testing line
//console.log(checkGuess("老蔣"), checkGuess("阿 扁！"), checkGuess("台中"));
export { checkGuess, canonicalMap };
