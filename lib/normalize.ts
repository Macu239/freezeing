import OpenCC from "opencc-js/cn2t";

const converter = OpenCC.Converter({ from: "cn", to: "tw" });

const variantMap: Record<string, string> = { 臺: "台", 裏: "裡" };
/**
 * Normalizes a Mandarin answer so different spellings of the same answer
 * compare equal. Applied to both player input and stored aliases.
 *
 * Pipeline: NFKC -> trim/lowercase -> OpenCC s2tw -> variant map -> strip.
 *
 * @example normalize("臺北１０１") // "台北101"
 * @param raw - The unprocessed string (a player's guess or a stored alias).
 * @returns The normalized string, used as the lookup key.
 */
function normalize(raw: string): string {
  const trimmed = raw.normalize("NFKC").trim().toLowerCase();

  const converted = converter(trimmed);
  let result = "";
  for (const char of converted) {
    if (Object.hasOwn(variantMap, char)) {
      result += variantMap[char];
      continue;
    }
    result += char;
  }

  const stripped = result.replace(/[\p{P}\p{Z}]/gu, "");
  return stripped;
}

export { normalize };
