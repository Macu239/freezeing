"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, not } from "drizzle-orm";
import { db } from "@/lib/db";
import { answers } from "@/lib/schema";
import { isAdmin } from "@/lib/admin-auth";

/**
 * Flips an answer's approved flag.
 * @param formData - Form data with a hidden "id" field (answer id).
 */
export async function toggleApproved(formData: FormData) {
  if (!isAdmin((await headers()).get("authorization")))
    throw new Error("Unauthorized");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) throw new Error("bad id");
  await db
    .update(answers)
    .set({ approved: not(answers.approved) })
    .where(eq(answers.id, id));
  revalidatePath("/admin"); // re-render the admin page with fresh data
}
