import { defineConfig } from "drizzle-kit";
process.loadEnvFile(".env.local"); // built into Node 22; drizzle-kit doesn't read .env.local on its own

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/schema.ts",
  out: "./drizzle", // generated SQL migration files go here
  dbCredentials: { url: process.env.MIGRATION_URL! },
});
