import OpenCC from "opencc-js/t2cn";
import { pinyin } from "pinyin-pro";

const toSimplified = OpenCC.Converter({ from: "tw", to: "cn" });

/**
 * Toneless pinyin used for homophone matching.
 * Converts to Simplified first: pinyin-pro misreads some Traditional characters (車 as "ju").
 * @example toPinyin("台北車站") // "taibeichezhan"
 * @param text - A normalized guess or alias.
 * @returns The toneless pinyin with no spaces.
 */
export function toPinyin(text: string): string {
  return pinyin(toSimplified(text), { toneType: "none", type: "array" }).join("");
}