export default function Card({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <div className={`bg-base-850 border border-base-700 rounded-2xl shadow-glow min-w-0 max-w-full ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-2">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-ink-100 font-display">{title}</h3>}
            {subtitle && <p className="text-xs text-ink-500 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={`px-5 pb-5 ${title ? 'pt-1' : 'pt-5'} ${bodyClassName}`}>{children}</div>
    </div>
  );
}
