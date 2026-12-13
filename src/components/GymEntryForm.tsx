"use client";

import { useActionState } from "react";
import { saveGymEntry } from "@/app/actions/gym-entry";

const initialState: { success?: boolean; error?: string } = {};

export function GymEntryForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(saveGymEntry, initialState);

  return (
    <form action={action} className="gym-entry-form grid gap-4 sm:grid-cols-2">
      <label className="field-label">Date
        <input className="form-input mt-2" type="date" name="entryDate" defaultValue={today} required />
      </label>
      <label className="field-label">Duration (minutes)
        <input className="form-input mt-2" type="number" name="durationMinutes" min="1" max="1440" required placeholder="45" />
      </label>
      <label className="field-label">Workout type
        <select className="form-input mt-2" name="workoutType" defaultValue="Strength" required>
          <option>Strength</option>
          <option>Cardio</option>
          <option>Running</option>
          <option>Cycling</option>
          <option>Swimming</option>
          <option>Yoga</option>
          <option>Mobility</option>
          <option>Sports</option>
          <option>CrossFit</option>
          <option>Other</option>
        </select>
      </label>
      <label className="field-label sm:col-span-2">Workout or exercise
        <input className="form-input mt-2" type="text" name="activity" minLength={2} maxLength={120} required placeholder="Bench press, running, legs..." />
      </label>
      <label className="field-label sm:col-span-2">Notes
        <textarea className="form-input mt-2 min-h-24 resize-y" name="notes" maxLength={1000} placeholder="Sets, weight, pace, or how it felt..." />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-slate-950 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
          {pending ? "Adding…" : "+ Add gym activity"}
        </button>
        {state.error && <p role="alert" className="mt-3 text-sm text-rose-700">{state.error}</p>}
        {state.success && <p role="status" className="mt-3 text-sm text-teal-800">Gym activity added.</p>}
      </div>
    </form>
  );
}
