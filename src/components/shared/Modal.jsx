import { X } from 'lucide-react';
import { useEffect } from 'react';

export default function Modal({ open, onClose, title, children, footer, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop is its own fixed layer so it never scrolls away, even if
          the content layer below needs to scroll on a short mobile screen. */}
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain" onClick={onClose}>
        <div className="min-h-full flex items-start sm:items-center justify-center p-3 sm:p-4 py-6 sm:py-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-[86%] sm:w-full ${width} bg-base-850 border border-base-700 rounded-2xl shadow-2xl max-h-[85dvh] overflow-y-auto overflow-x-hidden`}
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-base-700 sticky top-0 bg-base-850 z-10">
              <h3 className="font-display font-semibold text-ink-100 min-w-0 truncate">{title}</h3>
              <button onClick={onClose} className="text-ink-500 hover:text-ink-100 transition-colors p-1 rounded-lg hover:bg-base-700 shrink-0">
                <X size={18} />
              </button>
            </div>
            <div className="px-4 sm:px-5 py-4 min-w-0">{children}</div>
            {footer && (
              <div className="px-4 sm:px-5 py-4 border-t border-base-700 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sticky bottom-0 bg-base-850">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
