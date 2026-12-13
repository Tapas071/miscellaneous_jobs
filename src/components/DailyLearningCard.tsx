"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { submitDailyQuiz } from "@/app/actions/daily-learning";

export type ClientQuizQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

type QuizEntry = {
  id: string;
  category: string;
  questions: unknown;
  score: number | null;
};

const initialState: { success?: boolean; error?: string; score?: number } = {};

export function DailyLearningCard({ quizzes }: { quizzes: QuizEntry[] }) {
  const [activeCategory, setActiveCategory] = useState<"english" | "backend">("english");
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [state, action, pending] = useActionState(submitDailyQuiz, initialState);

  const active = quizzes.find((quiz) => quiz.category === activeCategory);
  const questions = useMemo(() => (Array.isArray(active?.questions) ? active.questions as ClientQuizQuestion[] : []), [active]);
  const score = useMemo(() => questions.reduce((total, question, index) => total + (answers[index] === question.answer ? 1 : 0), 0), [answers, questions]);

  useEffect(() => {
    setAnswers([]);
    setShowResults(false);
  }, [activeCategory]);

  function switchCategory(category: "english" | "backend") {
    setActiveCategory(category);
  }

  return (
    <section className="dashboard-card daily-learning-card">
      <div className="dashboard-card-heading">
        <div className="flex items-center gap-3">
          <span className="daily-learning-icon" aria-hidden="true">{activeCategory === "english" ? "Aa" : "</>"}</span>
          <div><h2>Daily practice</h2><p>{activeCategory === "english" ? "English communication" : "Backend interview prep"}</p></div>
        </div>
        <div className="daily-learning-tabs">
          <button type="button" onClick={() => switchCategory("english")} className={activeCategory === "english" ? "active" : ""}>English</button>
          <button type="button" onClick={() => switchCategory("backend")} className={activeCategory === "backend" ? "active" : ""}>Backend</button>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="daily-learning-empty">Today&apos;s quiz is being prepared.</p>
      ) : (
        <form action={action} className="daily-learning-form">
          <input type="hidden" name="entryId" value={active?.id ?? ""} />
          {questions.map((question, index) => (
            <fieldset key={`${activeCategory}-${index}`} className="daily-question">
              <legend>{index + 1}. {question.question}</legend>
              <div className="daily-question-options">
                {question.options.map((option, optionIndex) => (
                  <label key={optionIndex} className={showResults && answers[index] === optionIndex ? (optionIndex === question.answer ? "option-correct" : "option-wrong") : ""}>
                    <input type="radio" name={`answer-${index}`} value={optionIndex} checked={answers[index] === optionIndex} onChange={() => setAnswers((current) => {
                      const next = [...current];
                      next[index] = optionIndex;
                      return next;
                    })} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              {showResults && <p className="daily-question-explanation">{question.explanation}</p>}
            </fieldset>
          ))}
          <input type="hidden" name="score" value={score} />
          {state.error && <p role="alert" className="daily-news-error">{state.error}</p>}
          {state.success && <p role="status" className="daily-learning-result">You scored {state.score}/5.</p>}
          <div className="daily-learning-actions">
            <button type="button" onClick={() => setShowResults(true)} disabled={answers.length < 5} className="daily-learning-check">Check answers</button>
            <button type="submit" disabled={pending || answers.length < 5} className="daily-learning-save">{pending ? "Saving…" : "Save result"}</button>
          </div>
        </form>
      )}
    </section>
  );
}
