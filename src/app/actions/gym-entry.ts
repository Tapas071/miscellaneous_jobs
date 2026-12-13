"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { gymEntries } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth-session";

const gymSchema = z.object({
  entryDate: z.iso.date(),
  workoutType: z.enum(["Strength", "Cardio", "Running", "Cycling", "Swimming", "Yoga", "Mobility", "Sports", "CrossFit", "Other"]),
  activity: z.string().trim().min(2).max(120),
  durationMinutes: z.coerce.number().int().min(1).max(1440),
  notes: z.string().trim().max(1000),
});

export async function saveGymEntry(_previousState: unknown, formData: FormData) {
  const session = await requireUser();
  const input = gymSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!input.success) return { error: "Enter an activity and duration between 1 and 1440 minutes." };

  await db.insert(gymEntries).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    entryDate: input.data.entryDate,
    workoutType: input.data.workoutType,
    activity: input.data.activity,
    durationMinutes: input.data.durationMinutes,
    notes: input.data.notes || null,
  });

  revalidatePath("/gym");
  revalidatePath("/");
  return { success: true };
}

export async function deleteGymEntry(formData: FormData) {
  const session = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  await db.delete(gymEntries).where(and(
    eq(gymEntries.id, id.data),
    eq(gymEntries.userId, session.user.id),
  ));

  revalidatePath("/gym");
  revalidatePath("/");
}
