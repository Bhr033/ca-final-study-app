export function Label({ children }) {
  return <label className="block text-xs font-medium text-ink-300 mb-1.5">{children}</label>;
}

export function Input({ className = '', ...props }) {
  return (
    <input
      className={`bg-base-900 border border-base-700 rounded-lg px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 transition-colors ${className}`}
      {...props}
    />
  );
}

export function Select({ className = '', children, ...props }) {
  return (
    <select
      className={`bg-base-900 border border-base-700 rounded-lg px-3 py-2 text-sm text-ink-100 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 transition-colors ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function TextArea({ className = '', ...props }) {
  return (
    <textarea
      className={`bg-base-900 border border-base-700 rounded-lg px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 transition-colors resize-none ${className}`}
      {...props}
    />
  );
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const variants = {
    primary: 'bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/20',
    ghost: 'bg-base-700 hover:bg-base-600 text-ink-100',
    danger: 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30',
    subtle: 'bg-transparent hover:bg-base-700 text-ink-300',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export const COLOR_SWATCHES = [
  '#F43F5E', '#8B5CF6', '#14B8A6', '#F59E0B', '#22C55E', '#EC4899',
  '#3B82F6', '#EAB308', '#06B6D4', '#A855F7', '#EF4444', '#10B981',
];
