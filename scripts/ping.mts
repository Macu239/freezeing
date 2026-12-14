import { redis } from "../lib/redis";
await redis.set("ping", "pong");
console.log(await redis.get("ping"));   // expect: pong