import { client } from "../lib/db";
import { todayTaipei } from "../lib/date";
import { seedDay } from "../lib/seed";

const date = process.argv[2] || todayTaipei();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`bad date: ${date}`);

console.log(await seedDay(date));
await client.end();