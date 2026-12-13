"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { dailyLearning } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth-session";

const resultSchema = z.object({
  entryId: z.uuid(),
  score: z.coerce.number().int().min(0).max(5),
  answers: z.array(z.number().int()).length(5),
});

export async function submitDailyQuiz(_previousState: unknown, formData: FormData) {
  const session = await requireUser();
  const answers = [0, 1, 2, 3, 4].map((index) => z.coerce.number().int().safeParse(formData.get(`answer-${index}`)));
  if (answers.some((answer) => !answer.success)) return { error: "Please answer all five questions." };

  const input = resultSchema.safeParse({
    entryId: formData.get("entryId"),
    score: formData.get("score"),
    answers: answers.map((answer) => answer.data),
  });
  if (!input.success) return { error: "Invalid quiz response." };

  await db.update(dailyLearning).set({
    score: input.data.score,
    answers: input.data.answers,
    completedAt: new Date(),
  }).where(and(
    eq(dailyLearning.id, input.data.entryId),
    eq(dailyLearning.userId, session.user.id),
  ));

  revalidatePath("/");
  return { success: true, score: input.data.score };
}
