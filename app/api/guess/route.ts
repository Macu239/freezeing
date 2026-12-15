import { checkGuess } from "@/lib/lookup";
import { redis } from "@/lib/redis";
import { todayTaipei } from "@/lib/date";
import { qkeys, TTL } from "@/lib/keys";
import { rarity, getTierFor } from "@/lib/score";
import { guessLimit } from "@/lib/ratelimit";

export type GuessResponse =
  | { status: "wrong" }
  | { status: "confirm"; canonical: string }
  | {
      status: "accepted";
      id: string;
      canonical: string;
      tier: string;
      points: number;
    };

/**
 * Checks a player's guess on the server.
 * Expects a JSON body like { "guess": "老蔣" }.
 * @param request - The incoming POST request.
 * @returns 200 with { ok: true, data: GuessResponse }, or 400 on bad input.
 */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const { success } = await guessLimit.limit(ip);
  let body: unknown;

  if (!success) {
    return Response.json({ error: "too many requests" }, { status: 429 });
  }

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("guess" in body) ||
    typeof body.guess !== "string"
  ) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }

  const match = await checkGuess(body.guess);

  let details: GuessResponse;
  if (!match) {
    details = { status: "wrong" };
  } else {
    const canonical = match.canonical;
    if (match.via === "canonical") {
      const k = qkeys(todayTaipei(), 1);
      const tx = redis.multi();
      tx.hincrby(k.count, match.id, 1);
      tx.incr(k.total);
      tx.hget(k.prior, match.id);
      tx.expire(k.count, TTL);
      tx.expire(k.total, TTL);
      const [c, n, prior] =
        await tx.exec<[number, number, number | null, number, number]>();
      if (prior === null) throw new Error(`prior not found for ${match.id}`);
      const p = rarity(c - 1, n - 1, Number(prior));
      const tier = getTierFor(p);
      details = {
        status: "accepted",
        id: match.id,
        canonical,
        tier: tier.name,
        points: tier.points,
      };
    } else {
      details = { status: "confirm", canonical };
    }
  }

  return Response.json({ ok: true, details });
}
