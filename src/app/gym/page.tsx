import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { gymEntries } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth-session";
import { GymEntryForm } from "@/components/GymEntryForm";
import { GymHeatmap } from "@/components/GymHeatmap";
import { deleteGymEntry } from "@/app/actions/gym-entry";

export default async function GymPage() {
  const session = await requireUser();
  const today = new Date().toISOString().slice(0, 10);
  const entries = await db.select().from(gymEntries)
    .where(eq(gymEntries.userId, session.user.id))
    .orderBy(desc(gymEntries.entryDate), desc(gymEntries.createdAt));
  const gymDates = new Set(entries.map((entry) => entry.entryDate));
  const todayEntries = entries.filter((entry) => entry.entryDate === today);
  const totalMinutes = entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
  const workoutTypeCounts = new Map<string, { count: number; minutes: number }>();
  entries.forEach((entry) => {
    const type = entry.workoutType || "Other";
    const current = workoutTypeCounts.get(type) ?? { count: 0, minutes: 0 };
    workoutTypeCounts.set(type, { count: current.count + 1, minutes: current.minutes + entry.durationMinutes });
  });
  const commonWorkoutTypes = Array.from(workoutTypeCounts.entries())
    .map(([type, stats]) => ({ type, ...stats }))
    .sort((a, b) => b.count - a.count || b.minutes - a.minutes)
    .slice(0, 6);
  const maxWorkoutCount = commonWorkoutTypes[0]?.count ?? 1;

  return (
    <main className="settings-page">
      <aside className="settings-sidebar">
        <Link href="/" className="settings-brand"><span className="sidebar-mark" aria-hidden="true" />Daymark</Link>
        <nav className="settings-nav" aria-label="Gym navigation">
          <Link href="/" className="settings-nav-link">← Dashboard</Link>
          <Link href="/gym" className="settings-nav-link settings-nav-link-active">Gym details</Link>
        </nav>
      </aside>
      <div className="settings-main">
        <header className="settings-header">
          <div><p className="eyebrow">STRENGTH AND MOVEMENT</p><h1>Gym</h1></div>
          <Link href="/" className="settings-back-button">Back to dashboard</Link>
        </header>

        <div className="gym-details-grid">
          <section className="settings-card">
            <div className="settings-card-heading"><h2>Add gym activity</h2><p>Record what you did and for how long.</p></div>
            <div className="mt-5"><GymEntryForm today={today} /></div>
          </section>

          <div className="settings-stack">
            <section className="settings-card">
              <div className="settings-card-heading"><h2>Gym consistency</h2><p>{gymDates.size} active gym days</p></div>
              <div className="gym-consistency-card">
                <div className="gym-consistency-ring">
                  <span>{gymDates.size}</span>
                  <small>active days</small>
                </div>
                <div className="gym-consistency-summary">
                  <div><span>Today</span><strong>{todayEntries.length} activity</strong></div>
                  <div><span>Total time</span><strong>{totalMinutes} min</strong></div>
                  <div><span>Latest</span><strong>{entries[0]?.entryDate ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${entries[0].entryDate}T00:00:00Z`)) : "None"}</strong></div>
                </div>
              </div>
            </section>
            <section className="settings-card">
              <GymHeatmap entries={entries.map((entry) => ({ entryDate: entry.entryDate }))} today={today} />
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><h2>Common workout types</h2><p>Based on all your recorded sessions.</p></div>
              {commonWorkoutTypes.length === 0 ? (
                <p className="gym-empty">Your workout patterns will appear here.</p>
              ) : (
                <div className="workout-type-list">
                  {commonWorkoutTypes.map((item) => (
                    <div key={item.type} className="workout-type-row">
                      <div className="workout-type-label"><strong>{item.type}</strong><span>{item.count} session{item.count === 1 ? "" : "s"} · {item.minutes} min</span></div>
                      <div className="workout-type-bar"><span style={{ width: `${Math.max(8, (item.count / maxWorkoutCount) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        <section className="settings-card gym-history">
          <div className="settings-card-heading"><h2>Gym history</h2><p>Your latest workouts.</p></div>
          {entries.length === 0 ? (
            <p className="gym-empty">No gym activities logged yet.</p>
          ) : (
            <div className="gym-history-list">
              {entries.map((entry) => (
                <article key={entry.id} className="gym-history-row">
                  <div className="gym-history-date">
                    <strong>{new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${entry.entryDate}T00:00:00Z`))}</strong>
                    <span>{entry.entryDate}</span>
                  </div>
                  <div className="gym-history-details">
                    <strong>{entry.activity}</strong>
                    <span className="gym-workout-type">{entry.workoutType}</span>
                    {entry.notes && <p>{entry.notes}</p>}
                  </div>
                  <span className="gym-duration">{entry.durationMinutes} min</span>
                  <form action={deleteGymEntry}>
                    <input type="hidden" name="id" value={entry.id} />
                    <button type="submit" className="gym-delete" aria-label={`Delete ${entry.activity}`}>×</button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
