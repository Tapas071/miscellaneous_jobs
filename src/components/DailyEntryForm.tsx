"use client";

import { useActionState, useEffect } from "react";
import { saveDailyEntry } from "@/app/actions/daily-entry";

const initialState: { success?: boolean; error?: string } = {};

type InitialEntry = {
  entryDate: string;
  meditationMinutes: number;
  wakeUpTime: string | null;
  bedTime: string | null;
  tasksCompleted: number;
  waterGlasses: number;
  notes: string | null;
};

export function DailyEntryForm({
  today,
  initialEntry,
  onSaved,
}: {
  today: string;
  initialEntry?: InitialEntry;
  onSaved?: () => void;
}) {
  const [state, action, pending] = useActionState(saveDailyEntry, initialState);
  useEffect(() => {
    if (state.success) onSaved?.();
  }, [state.success, onSaved]);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <label className="field-label">Date<input className="form-input mt-2" name="entryDate" type="date" defaultValue={initialEntry?.entryDate ?? today} required /></label>
      <label className="field-label">Meditation (minutes)<input className="form-input mt-2" name="meditationMinutes" type="number" min="0" max="1440" defaultValue={initialEntry?.meditationMinutes ?? 0} required /></label>
      <label className="field-label">Wake-up time<input className="form-input mt-2" name="wakeUpTime" type="time" defaultValue={initialEntry?.wakeUpTime ?? ""} /></label>
      <label className="field-label">Bedtime<input className="form-input mt-2" name="bedTime" type="time" defaultValue={initialEntry?.bedTime ?? ""} /></label>
      <label className="field-label">Tasks completed<input className="form-input mt-2" name="tasksCompleted" type="number" min="0" max="1000" defaultValue={initialEntry?.tasksCompleted ?? 0} required /></label>
      <label className="field-label">Glasses of water<input className="form-input mt-2" name="waterGlasses" type="number" min="0" max="100" defaultValue={initialEntry?.waterGlasses ?? 0} required /></label>
      <label className="field-label sm:col-span-2">Notes<textarea className="form-input mt-2 min-h-24 resize-y" name="notes" maxLength={2000} defaultValue={initialEntry?.notes ?? ""} placeholder="What went well today?" /></label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-slate-950 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60">{pending ? "Saving…" : "Save daily check-in"}</button>
        {state.error && <p role="alert" className="mt-3 text-sm text-rose-700">{state.error}</p>}
        {state.success && <p role="status" className="mt-3 text-sm text-teal-800">Your daily check-in is saved.</p>}
      </div>
    </form>
  );
}