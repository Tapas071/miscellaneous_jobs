type GymEntry = {
  entryDate: string;
};

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function toISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function GymHeatmap({ entries, today }: { entries: GymEntry[]; today: string }) {
  const todayDate = new Date(`${today}T00:00:00Z`);
  const startSunday = addDays(addDays(todayDate, -364), -addDays(todayDate, -364).getUTCDay());
  const activeDates = new Set(entries.map((entry) => entry.entryDate));
  const days: string[] = [];

  for (let date = startSunday; date <= todayDate; date = addDays(date, 1)) {
    days.push(toISODate(date));
  }

  return (
    <div className="heatmap-scroll pb-2">
      <div className="heatmap-canvas">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Gym activity</p>
          <div className="flex items-center gap-2 text-xs text-slate-500"><span>Missed</span><span className="size-3 rounded-[3px] bg-slate-100" /><span className="size-3 rounded-[3px] bg-emerald-600" /><span>Hit gym</span></div>
        </div>
        <div
          className="heatmap-grid grid grid-flow-col grid-rows-7 gap-1.5"
          style={{ gridTemplateColumns: `repeat(${Math.ceil(days.length / 7)}, 12px)` }}
          aria-label="Gym activity heatmap"
        >
          {days.map((date) => {
            const active = activeDates.has(date);
            const label = active ? `Hit gym on ${date}` : `No gym activity on ${date}`;
            return <span key={date} title={label} aria-label={label} className={`size-3 rounded-[3px] ${active ? "bg-emerald-600" : "bg-slate-100"} hover:ring-2 hover:ring-emerald-700/30`} />;
          })}
        </div>
      </div>
    </div>
  );
}
