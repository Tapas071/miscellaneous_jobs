import { desc, eq, gte, and } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/lib/db";
import { dailyEntries, gymEntries } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth-session";
import { MeditationHeatmap } from "@/components/MeditationHeatmap";
import { DailyActivityModal } from "@/components/DailyActivityModal";
import { GymHeatmap } from "@/components/GymHeatmap";
import { DailyNewsButton } from "@/components/DailyNewsButton";
import { DailyLearningCard } from "@/components/DailyLearningCard";
import { ensureDailyLearning } from "@/lib/daily-learning";

function NavIcon({ name }: { name: "home" | "meditation" | "gym" | "insights" | "history" | "goals" | "settings" }) {
  const paths = {
    home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M9.5 19.5v-6h5v6",
    meditation: "M12 22c4-2 6-5.5 6-9.5S14.5 5 12 2C9.5 5 6 8.5 6 12.5S8 20 12 22ZM12 22c0-4-1-7-4-9M12 22c0-4 1-7 4-9",
    gym: "M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12",
    insights: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
    goals: "M12 22a10 10 0 1 0-10-10 10 10 0 0 0 10 10ZM12 18a6 6 0 1 0-6-6 6 6 0 0 0 6 6ZM12 14a2 2 0 1 0-2-2 2 2 0 0 0 2 2Z",
    settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19 13.2l2-1.2-2-3.4-2 1.2a7 7 0 0 0-1.7-1L15 6.5h-4l-.3 2.3a7 7 0 0 0-1.7 1l-2-1.2L5 12l2 1.2a7 7 0 0 0 0 2l-2 1.2 2 3.4 2-1.2a7 7 0 0 0 1.7 1l.3 2.4h4l.3-2.3a7 7 0 0 0 1.7-1l2 1.2 2-3.4-2-1.2a7 7 0 0 0 0-2Z",
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[18px]">
      <path d={paths[name]} />
    </svg>
  );
}

export default async function DashboardPage() {
  const session = await requireUser();
  const today = new Date().toISOString().slice(0, 10);
  const heatmapStart = new Date(`${today}T00:00:00Z`);
  heatmapStart.setUTCDate(heatmapStart.getUTCDate() - 364);
  const heatmapStartDate = heatmapStart.toISOString().slice(0, 10);
  const dailyLearning = await ensureDailyLearning(session.user.id, today);

  const [entries, meditationEntries, todayEntries, gymEntriesData] = await Promise.all([
    db.select().from(dailyEntries).where(eq(dailyEntries.userId, session.user.id)).orderBy(desc(dailyEntries.entryDate)).limit(14),
    db.select({
      entryDate: dailyEntries.entryDate,
      meditationMinutes: dailyEntries.meditationMinutes,
    }).from(dailyEntries).where(and(
      eq(dailyEntries.userId, session.user.id),
      gte(dailyEntries.entryDate, heatmapStartDate),
    )),
    db.select().from(dailyEntries).where(and(
      eq(dailyEntries.userId, session.user.id),
      eq(dailyEntries.entryDate, today),
    )),
    db.select({ entryDate: gymEntries.entryDate }).from(gymEntries).where(and(
      eq(gymEntries.userId, session.user.id),
      gte(gymEntries.entryDate, heatmapStartDate),
    )),
  ]);

  const meditationMap = new Map(meditationEntries.map((entry) => [entry.entryDate, entry.meditationMinutes]));
  let streak = 0;
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!meditationMap.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while ((meditationMap.get(cursor.toISOString().slice(0, 10)) ?? 0) > 0) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const meditationDays = meditationEntries.filter((entry) => entry.meditationMinutes > 0);
  const totalMeditation = meditationEntries.reduce((sum, entry) => sum + entry.meditationMinutes, 0);
  const averageMeditation = entries.length ? Math.round(entries.reduce((sum, entry) => sum + entry.meditationMinutes, 0) / entries.length) : 0;
  const todayEntry = todayEntries[0];
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const dateKey = date.toISOString().slice(0, 10);
    return {
      date: dateKey,
      label: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date),
      minutes: meditationMap.get(dateKey) ?? 0,
    };
  });
  const weeklyGoal = 7;
  const weeklyMeditationDays = weekDays.filter((day) => day.minutes > 0).length;
  const goalProgress = Math.min(100, Math.round((weeklyMeditationDays / weeklyGoal) * 100));
  const navItems: Array<{ label: string; icon: "home" | "meditation" | "gym" | "insights" | "history" | "goals" | "settings"; href: string }> = [
    { label: "Home", icon: "home", href: "#" },
    { label: "Meditation", icon: "meditation", href: "#meditation" },
    { label: "Gym", icon: "gym", href: "/gym" },
    { label: "Insights", icon: "insights", href: "#progress" },
    { label: "History", icon: "history", href: "#history" },
    { label: "Goals", icon: "goals", href: "#goals" },
    { label: "Settings", icon: "settings", href: "/settings" },
  ];
  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/" className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-slate-900">
          <span className="sidebar-mark" aria-hidden="true" />
          Daymark
        </Link>
        <nav className="mt-12 space-y-1" aria-label="Main navigation">
          {navItems.map((item, index) => (
            <Link key={item.label} href={item.href} className={`sidebar-link ${index === 0 ? "sidebar-link-active" : ""}`}>
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-landscape" aria-hidden="true" />
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-mobile-header">
          <Link href="/" className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <span className="sidebar-mark" aria-hidden="true" />
            Daymark
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/settings" aria-label="Open settings" className="user-avatar">
              {session.user.name.slice(0, 1).toUpperCase()}
            </Link>
            <DailyActivityModal today={today} initialEntry={todayEntry} />
          </div>
        </header>

        <div className="dashboard-content">
          <section className="dashboard-hero">
            <div className="dashboard-hero-copy">
              <p className="eyebrow">YOUR PERSONAL SPACE</p>
              <h1>A little better,<br />every day. <span aria-hidden="true">🌿</span></h1>
              <p>Notice your patterns. Celebrate showing up.</p>
              <p className="daily-motivation">“{dailyLearning.motivation}”</p>
            </div>
            <div className="hero-landscape" aria-hidden="true">
              <span className="hero-sun" />
              <span className="hero-mountain hero-mountain-one" />
              <span className="hero-mountain hero-mountain-two" />
              <span className="hero-meditator">🧘🏻</span>
            </div>
            <div className="hero-activity-action">
              <DailyActivityModal today={today} initialEntry={todayEntry} />
            </div>
            <Link href="/settings" className="hero-profile-link" aria-label="Open settings">
              {session.user.image ? <img src={session.user.image} alt="" /> : <span>{session.user.name.slice(0, 1).toUpperCase()}</span>}
            </Link>
          </section>

          <section className="dashboard-stats">
            <article className="dashboard-stat">
              <span className="dashboard-stat-icon dashboard-stat-icon-orange"><span aria-hidden="true">♨</span></span>
              <div><span className="dashboard-stat-label">Meditation streak</span><strong>{streak} day</strong><small>{streak ? "Keep the rhythm going" : "Start today"}</small></div>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat-icon dashboard-stat-icon-green"><NavIcon name="history" /></span>
              <div><span className="dashboard-stat-label">Meditation days</span><strong>{meditationDays.length} day</strong><small>In the last 365 days</small></div>
            </article>
            <article className="dashboard-stat">
              <span className="dashboard-stat-icon dashboard-stat-icon-blue"><NavIcon name="insights" /></span>
              <div><span className="dashboard-stat-label">Daily meditation average</span><strong>{averageMeditation} min</strong><small>{totalMeditation} total minutes recorded</small></div>
            </article>
          </section>

          <section className="dashboard-middle">
            <div className="dashboard-left-column">
              <section id="meditation" className="dashboard-card heatmap-card">
                <div className="dashboard-card-heading">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-card-icon"><NavIcon name="meditation" /></span>
                    <div><h2>Meditation heatmap</h2><p>Build a visible daily rhythm</p></div>
                  </div>
                  <span className="heatmap-range">Last 365 days⌄</span>
                </div>
                <MeditationHeatmap entries={meditationEntries} today={today} />
              </section>

              <section id="gym" className="dashboard-card heatmap-card">
                <div className="dashboard-card-heading">
                  <div className="flex items-center gap-3">
                    <span className="dashboard-card-icon"><NavIcon name="gym" /></span>
                    <div><h2>Gym activity</h2><p>Did you hit the gym today?</p></div>
                  </div>
                  <Link href="/gym" className="heatmap-range">View details</Link>
                </div>
                <GymHeatmap entries={gymEntriesData} today={today} />
              </section>

              <section className="dashboard-grid">
                <article id="progress" className="dashboard-card">
                  <div className="dashboard-card-heading">
                    <div className="flex items-center gap-3"><span className="dashboard-card-icon"><NavIcon name="insights" /></span><div><h2>Progress</h2><p>Your meditation over time</p></div></div>
                  </div>
                  <div className="weekly-chart">
                    <div className="weekly-chart-scale"><span>15 min</span><span>10 min</span><span>5 min</span><span>0 min</span></div>
                    <div className="weekly-chart-bars">
                      {weekDays.map((day) => (
                        <div key={day.date} className="weekly-bar-column" title={`${day.minutes} minutes on ${day.label}`}>
                          <span className="weekly-bar" style={{ height: `${Math.min(100, (day.minutes / 15) * 100)}%` }} />
                          <small>{day.label.slice(0, 1)}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>

                <article id="goals" className="dashboard-card">
                  <div className="dashboard-card-heading">
                    <div className="flex items-center gap-3"><span className="dashboard-card-icon"><NavIcon name="goals" /></span><div><h2>Goals</h2><p>Stay consistent and build the habit</p></div></div>
                  </div>
                  <div className="goal-row">
                    <span className="goal-ring" style={{ background: `conic-gradient(#22c55e ${goalProgress}%, #e9edf0 ${goalProgress}% 100%)` }}><span /></span>
                    <div><strong>{weeklyMeditationDays} of {weeklyGoal} days this week</strong><small>{goalProgress}% complete</small></div>
                  </div>
                </article>
              </section>
            </div>

            <aside className="dashboard-right-column">
              <DailyLearningCard quizzes={dailyLearning.quizzes.map((quiz) => ({
                id: quiz.id,
                category: quiz.category,
                questions: quiz.questions,
                score: quiz.score,
              }))} />

              <section className="dashboard-card daily-news-card">
                <div className="dashboard-card-heading">
                  <div className="flex items-center gap-3">
                    <span className="daily-news-icon" aria-hidden="true">✦</span>
                    <div><h2>Tech & business briefing</h2><p>Top 10 stories, summarized by Gemini</p></div>
                  </div>
                </div>
                <div className="mt-4"><DailyNewsButton /></div>
              </section>

              <section id="history" className="dashboard-card reflection-card">
                <div className="dashboard-card-heading">
                  <div className="flex items-center gap-3"><span className="dashboard-card-icon"><NavIcon name="history" /></span><div><h2>Daily reflection</h2><p>How was your day?</p></div></div>
                </div>
                <div className="mt-5 flex flex-col items-start gap-3">
                  <p className="text-sm leading-6 text-slate-500">Log meditation, sleep, tasks, water, and notes for today.</p>
                </div>
              </section>

              {entries.length > 0 && (
                <section className="mt-4 space-y-3">
                  {entries.slice(0, 2).map((entry) => (
                    <article key={entry.id} className="dashboard-card history-row">
                      <div><p className="font-semibold">{new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${entry.entryDate}T00:00:00Z`))}</p></div>
                      <div className="history-metrics"><span>🧘 {entry.meditationMinutes} min</span><span>✓ {entry.tasksCompleted} tasks</span></div>
                    </article>
                  ))}
                </section>
              )}
            </aside>
          </section>
        </div>
      </div>

      <nav className="dashboard-mobile-nav" aria-label="Mobile navigation">
        {navItems.slice(0, 4).map((item, index) => (
          <Link key={item.label} href={item.href} className={index === 0 ? "mobile-nav-active" : ""}>
            <NavIcon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </main>
  );
}