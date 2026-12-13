import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { dailyLearning, dailyMotivations } from "@/lib/db/schema";

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

const fallbackQuizzes: Record<"english" | "backend", QuizQuestion[]> = {
  english: [
    { question: "Choose the sentence with the correct word.", options: ["She has less experience than me.", "She has fewer experience than me.", "She have less experience.", "She has few experience."], answer: 0, explanation: "\"Less\" is used for uncountable qualities; \"experience\" here is uncountable." },
    { question: "Which sentence uses \"whom\" correctly?", options: ["Whom is calling?", "The engineer whom we hired is excellent.", "I saw whom yesterday.", "Whom did you meet she?"], answer: 1, explanation: "\"Whom\" is the object form and fits this relative clause." },
    { question: "Choose the correct preposition.", options: ["I am good in mathematics.", "I am good at mathematics.", "I am good on mathematics.", "I am good for mathematics."], answer: 1, explanation: "\"Good at\" is the standard construction." },
    { question: "Which is the clearest passive sentence?", options: ["The system was designed by the team.", "By the team was designed the system.", "The team designing was by system.", "System was team designed."], answer: 0, explanation: "The subject, verb, and agent are in a clear conventional order." },
    { question: "Choose the correct contraction.", options: ["Its a difficult problem.", "It's a difficult problem.", "Its' a difficult problem.", "It is' a difficult problem."], answer: 1, explanation: "\"It's\" means \"it is\"; \"its\" is possessive." },
  ],
  backend: [
    { question: "Which approach usually gives the strongest consistency for money transfers?", options: ["Two independent updates", "A database transaction", "Fire-and-forget events", "Client-side retries only"], answer: 1, explanation: "A transaction ensures atomicity across related writes." },
    { question: "What is the best cache invalidation strategy for frequently changing data?", options: ["Never invalidate", "Use TTL plus explicit invalidation", "Cache forever", "Cache only in the browser"], answer: 1, explanation: "TTL limits stale reads while explicit invalidation removes known changes promptly." },
    { question: "Which HTTP status indicates an expired or invalid authentication credential?", options: ["400", "401", "403", "409"], answer: 1, explanation: "401 means authentication failed or is missing; 403 means authenticated but forbidden." },
    { question: "Why are database indexes valuable?", options: ["They improve every write", "They reduce some read lookup costs", "They prevent all deadlocks", "They replace query planning"], answer: 1, explanation: "Indexes can accelerate reads but add storage and write overhead." },
    { question: "What is an idempotency key used for?", options: ["Encrypting passwords", "Preventing duplicate retries", "Balancing CPU usage", "Generating database indexes"], answer: 1, explanation: "Idempotency keys allow repeated requests to produce the same single effect." },
  ],
};

const fallbackMotivations = [
  "Small daily progress becomes exceptional engineering depth.",
  "Master the fundamentals, then make difficult systems feel simple.",
  "Your next interview answer is built from today's focused practice.",
  "Consistency is a career multiplier.",
];

async function generateDailyContent() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Create exactly two quizzes for a Google L4 backend candidate.
Each quiz must contain exactly 5 multiple-choice questions.
Category "english" should improve professional English, vocabulary, grammar, and communication.
Category "backend" should cover distributed systems, databases, APIs, concurrency, caching, observability, and system design.
Use this JSON shape:
{"english":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"..."}],"backend":[...],"motivation":"one short encouraging sentence"}
Make the "answer" index 0 to 3. Do not include markdown.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        generationConfig: { temperature: 0.6, responseMimeType: "application/json" },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
      cache: "no-store",
    },
  );
  if (!response.ok) return null;

  const result = await response.json();
  const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  const parsed = JSON.parse(text.replace(/^```json\s*/i, "").replace(/\s*```$/, ""));
  if (!Array.isArray(parsed.english) || !Array.isArray(parsed.backend) || parsed.english.length !== 5 || parsed.backend.length !== 5) return null;
  return parsed as { english: QuizQuestion[]; backend: QuizQuestion[]; motivation: string };
}

export async function ensureDailyLearning(userId: string, entryDate: string) {
  const existing = await db.select().from(dailyLearning).where(and(
    eq(dailyLearning.userId, userId),
    eq(dailyLearning.entryDate, entryDate),
  ));
  if (existing.length === 2) {
    const motivation = await db.select().from(dailyMotivations).where(and(
      eq(dailyMotivations.userId, userId),
      eq(dailyMotivations.entryDate, entryDate),
    ));
    return {
      quizzes: existing,
      motivation: motivation[0]?.message ?? fallbackMotivations[0],
    };
  }

  const generated = await generateDailyContent();
  const categories: Array<"english" | "backend"> = ["english", "backend"];
  const content = generated ?? {
    english: fallbackQuizzes.english,
    backend: fallbackQuizzes.backend,
    motivation: fallbackMotivations[Math.abs(entryDate.split("-").join("").split("").reduce((sum, char) => sum + Number(char), 0)) % fallbackMotivations.length],
  };

  for (const category of categories) {
    const found = existing.find((row) => row.category === category);
    if (!found) {
      await db.insert(dailyLearning).values({
        id: crypto.randomUUID(),
        userId,
        entryDate,
        category,
        questions: content[category].slice(0, 5),
      }).onConflictDoNothing();
    }
  }

  await db.insert(dailyMotivations).values({
    id: crypto.randomUUID(),
    userId,
    entryDate,
    message: content.motivation,
  }).onConflictDoNothing();

  const quizzes = await db.select().from(dailyLearning).where(and(
    eq(dailyLearning.userId, userId),
    eq(dailyLearning.entryDate, entryDate),
  ));
  const motivation = await db.select().from(dailyMotivations).where(and(
    eq(dailyMotivations.userId, userId),
    eq(dailyMotivations.entryDate, entryDate),
  ));
  return { quizzes, motivation: motivation[0]?.message ?? content.motivation };
}
