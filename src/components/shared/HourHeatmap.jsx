// Same color language as the Monthly Dashboard's calendar heatmap, just
// scaled to minutes-within-an-hour instead of hours-within-a-day.
export function hourHeatColor(minutes) {
  if (!minutes) return '#141925';
  if (minutes < 15) return '#1e3a3a';
  if (minutes < 30) return '#14635f';
  if (minutes < 45) return '#0f9b8e';
  return '#22d3b8';
}

const GRID_COLS = 'grid-cols-[repeat(24,minmax(0,1fr))]';

export function HourHeatmapRow({ minutesByHour, cellClassName = 'aspect-square' }) {
  return (
    <div className={`grid ${GRID_COLS} gap-1`}>
      {Array.from({ length: 24 }, (_, h) => {
        const minutes = minutesByHour[h] || 0;
        return (
          <div
            key={h}
            title={`${h.toString().padStart(2, '0')}:00 — ${minutes.toFixed(0)} min`}
            className={`rounded ${cellClassName}`}
            style={{ background: hourHeatColor(minutes) }}
          />
        );
      })}
    </div>
  );
}

export function HourHeatmapLabels() {
  const marks = [0, 3, 6, 9, 12, 15, 18, 21];
  const labelFor = (h) => (h === 0 ? '12a' : h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`);
  return (
    <div className={`grid ${GRID_COLS} gap-1 mt-1`}>
      {Array.from({ length: 24 }, (_, h) => (
        <span key={h} className="text-[9px] text-ink-500 text-center">
          {marks.includes(h) ? labelFor(h) : ''}
        </span>
      ))}
    </div>
  );
}
