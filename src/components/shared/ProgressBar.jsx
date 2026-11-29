export default function ProgressBar({ value = 0, color = '#6d6bf6', height = 8, trackClassName = '', showLabel = false }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="w-full">
      <div
        className={`w-full bg-base-700 rounded-full overflow-hidden ${trackClassName}`}
        style={{ height }}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {showLabel && <div className="text-xs text-ink-500 mt-1 tabular">{pct.toFixed(0)}%</div>}
    </div>
  );
}
