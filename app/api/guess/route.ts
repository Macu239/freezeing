import { checkGuess } from "@/lib/lookup";

export type GuessResponse =
  | { status: "wrong" }
  | { status: "confirm"; canonical: string }
  | { status: "accepted"; id: string; canonical: string };

/**
 * Checks a player's guess on the server.
 * Expects a JSON body like { "guess": "老蔣" }.
 * @param request - The incoming POST request.
 * @returns 200 with { ok: true, data: GuessResponse }, or 400 on bad input.
 */
export async function POST(request: Request) {
  let body: unknown;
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
    details =
      match.via === "canonical"
        ? { status: "accepted", id: match.id, canonical }
        : { status: "confirm", canonical };
  }

  return Response.json({ ok: true, details });
}
