"use client";

import { useEffect, useState } from "react";
import { DailyEntryForm } from "@/components/DailyEntryForm";

type InitialEntry = {
  entryDate: string;
  meditationMinutes: number;
  wakeUpTime: string | null;
  bedTime: string | null;
  tasksCompleted: number;
  waterGlasses: number;
  notes: string | null;
};

export function DailyActivityModal({
  today,
  initialEntry,
}: {
  today: string;
  initialEntry?: InitialEntry;
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (saved) {
      setOpen(false);
      setSaved(false);
    }
  }, [saved]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-teal-800"
      >
        + Add daily activity
      </button>

      {open && (
        <div className="activity-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <section className="activity-modal" role="dialog" aria-modal="true" aria-labelledby="daily-activity-title">
            <div className="activity-modal-header">
              <div>
                <p className="eyebrow">DAILY REFLECTION</p>
                <h2 id="daily-activity-title" className="mt-1 text-xl font-semibold">Add daily activity</h2>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="activity-modal-close" aria-label="Close daily activity modal">×</button>
            </div>
            <DailyEntryForm
              today={today}
              initialEntry={initialEntry}
              onSaved={() => setSaved(true)}
            />
          </section>
        </div>
      )}
    </>
  );
}
