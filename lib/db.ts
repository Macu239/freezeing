// lib/db.ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
export const client = postgres(process.env.DATABASE_URL!, { prepare: false }); // required with the transaction pooler
export const db = drizzle(client);
