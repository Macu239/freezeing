import { Redis } from "@upstash/redis";
export const redis = Redis.fromEnv();   // reads the two env vars above