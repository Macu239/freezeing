import { tomorrowTaipei } from "@/lib/date";
import { fillEmptySlots } from "@/lib/schedule";
import { seedDay } from "@/lib/seed";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");

  if (!process.env.CRON_SECRET) {
    return Response.json({ error: "cron secret not set" }, { status: 500 });
  }
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "No Access" }, { status: 401 });
  }

  const tmr = tomorrowTaipei();

  const schedule = await fillEmptySlots(tmr);
  const seed = await seedDay(tmr);

  return Response.json({ date: tmr, schedule, seed });
}

 