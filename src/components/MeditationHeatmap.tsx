type MeditationEntry = {
  entryDate: string;
  meditationMinutes: number;
};

function toISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function intensity(minutes: number) {
  if (minutes <= 0) return 0;
  if (minutes < 15) return 1;
  if (minutes < 30) return 2;
  if (minutes < 45) return 3;
  return 4;
}

export function MeditationHeatmap({
  entries,
  today,
}: {
  entries: MeditationEntry[];
  today: string;
}) {
  const todayDate = new Date(`${today}T00:00:00Z`);
  const startDate = addDays(todayDate, -364);
  const startSunday = addDays(startDate, -startDate.getUTCDay());
  const values = new Map(entries.map((entry) => [entry.entryDate, entry.meditationMinutes]));
  const days: Array<{ date: string; minutes: number }> = [];

  for (let date = startSunday; date <= todayDate; date = addDays(date, 1)) {
    const isoDate = toISODate(date);
    days.push({ date: isoDate, minutes: values.get(isoDate) ?? 0 });
  }

  const levelClasses = [
    "bg-slate-100",
    "bg-teal-100",
    "bg-teal-300",
    "bg-teal-500",
    "bg-teal-800",
  ];

  return (
    <div className="heatmap-scroll pb-2">
      <div className="heatmap-canvas">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Last 365 days</p>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Less</span>
            {levelClasses.map((className, level) => (
              <span
                key={level}
                className={`size-3 rounded-[3px] ${className}`}
                aria-label={`Meditation intensity level ${level}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
        <div
          className="heatmap-grid grid grid-flow-col grid-rows-7 gap-1.5"
          style={{ gridTemplateColumns: `repeat(${Math.ceil(days.length / 7)}, 12px)` }}
          aria-label="Meditation activity heatmap"
        >
          {days.map((day) => {
            const level = intensity(day.minutes);
            const label = day.minutes
              ? `${day.minutes} meditation minutes on ${day.date}`
              : `No meditation logged on ${day.date}`;
            return (
              <span
                key={day.date}
                title={label}
                aria-label={label}
                className={`size-3 rounded-[3px] ${levelClasses[level]} transition hover:ring-2 hover:ring-teal-700/30`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
