"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth-session";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  image: z.string().trim().max(2000).optional(),
});

export async function updateProfile(_previousState: unknown, formData: FormData) {
  const session = await requireUser();
  const input = profileSchema.safeParse({
    name: formData.get("name"),
    image: String(formData.get("image") ?? ""),
  });
  if (!input.success) return { error: "Please enter a valid name and image option." };

  await db.update(users).set({
    name: input.data.name,
    image: input.data.image || null,
    updatedAt: new Date(),
  }).where(eq(users.id, session.user.id));

  revalidatePath("/");
  revalidatePath("/settings");
  return { success: true };
}
