import { useEffect, useRef, useState } from 'react';
import { Minimize2, Pause, Play, Check } from 'lucide-react';
import FlipDigit from './shared/FlipDigit';
import { useElapsedMs } from '../utils/stopwatch';
import { useWakeLock } from '../utils/wakeLock';

// Tries to use the real browser Fullscreen API for a true edge-to-edge
// experience, but never depends on it — some mobile browsers (iOS Safari
// in particular) restrict or ignore it, so the overlay itself already
// covers the full viewport regardless of whether this succeeds.
function requestBrowserFullscreen() {
  const el = document.documentElement;
  const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (request) request.call(el).catch(() => {});
}

function exitBrowserFullscreen() {
  const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
  if (document.fullscreenElement && exit) exit.call(document).catch(() => {});
}

const GAP_PX = 6; // gap between every card/colon in the row (7 gaps across 8 slots)
const COLON_WIDTH_FACTOR = 0.32; // a colon-group's width, as a fraction of one digit's width
const MIN_DIGIT_PX = 30;
const MAX_DIGIT_PX = 240;
const SAFE_MARGIN_PX = 44; // breathing room from the screen edge, subtracted explicitly rather
// than via CSS padding — clientWidth includes an element's own padding, so relying on padding
// alone to create margin means the "available space" measurement doesn't actually shrink to
// match, which is exactly what let digits sit flush against (or past) the edge before.
const DIGIT_ASPECT_RATIO = 1.42; // must match FlipDigit's height = width * 1.42
const RESERVED_VERTICAL_PX = 170; // rough space taken by the title block, status text, and
// buttons above/below the digit row (plus their margins) — what's left of the viewport height
// is what the digits actually have to fit in. On a rotated (landscape) phone the screen is
// wide but very short, so sizing digits from width alone can make them tall enough to push
// past the top/bottom of the screen; this keeps the height in the loop too.

// Measures the actual pixel space available and computes an exact digit
// width so the full HH:MM:SS row always fits — deliberately not using CSS
// rem/vw clamp() here, because a device's system font-size/display-size
// setting scales rem units, which can otherwise push the row wider than
// the real screen and cut digits off at the edge. Recomputes on resize,
// on orientation change, and after the browser's fullscreen banner
// (the "to exit full screen…" bar some browsers show) has had a moment
// to settle, since that can briefly change the available height/width.
// The clock is always laid out sideways (landscape). On a phone held upright
// the whole view is turned 90° so you can simply turn the phone; if the phone
// is already sideways (or the browser managed to lock landscape) nothing is
// rotated. `rotated` is true when the screen is taller than wide.
function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const update = () => setVp(read());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const t = setTimeout(update, 300);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);
  return { ...vp, rotated: vp.h > vp.w };
}

function useMeasuredDigitWidth(containerRef, effectiveHeight) {
  const [digitPx, setDigitPx] = useState(56);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const compute = () => {
      const available = el.clientWidth - SAFE_MARGIN_PX;
      if (available <= 0) return;
      // 6 digits + 2 colon-groups = 8 slots, 7 gaps between them.
      const slots = 6 + 2 * COLON_WIDTH_FACTOR;
      const widthBasedPx = (available - 7 * GAP_PX) / slots;

      // Also cap by whatever vertical space is actually left — critical on
      // a landscape phone, where width is generous but height is scarce.
      const availableHeight = effectiveHeight - RESERVED_VERTICAL_PX;
      const heightBasedPx = availableHeight / DIGIT_ASPECT_RATIO;

      const raw = Math.min(widthBasedPx, heightBasedPx);
      setDigitPx(Math.max(MIN_DIGIT_PX, Math.min(raw, MAX_DIGIT_PX)));
    };

    compute();
    // A couple of delayed re-measures catch the browser's fullscreen
    // banner appearing/disappearing and any late layout settling.
    const t1 = setTimeout(compute, 150);
    const t2 = setTimeout(compute, 500);

    const ro = new ResizeObserver(compute);
    ro.observe(el);
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      ro.disconnect();
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
    };
  }, [containerRef, effectiveHeight]);

  return digitPx;
}

export default function FullscreenTimer({ stopwatch, subject, chapter, onClose, onPause, onResume, onComplete }) {
  const elapsedMs = useElapsedMs(stopwatch);
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  const pad2 = (n) => String(n).padStart(2, '0');
  const hDigits = pad2(Math.min(h, 99)).split('');
  const mDigits = pad2(m).split('');
  const sDigits = pad2(s).split('');

  const color = subject?.color || '#F97316';

  const rowRef = useRef(null);
  const vp = useViewport();
  const digitPx = useMeasuredDigitWidth(rowRef, vp.rotated ? vp.w : vp.h);
  const colonWidth = Math.round(digitPx * COLON_WIDTH_FACTOR);

  // Screen stays on for as long as this full-screen view is open —
  // released automatically the moment it closes.
  useWakeLock(true);

  useEffect(() => {
    requestBrowserFullscreen();
    // Where the browser allows it, really lock the screen to landscape.
    try { screen.orientation?.lock?.('landscape')?.catch(() => {}); } catch { /* not supported */ }
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      exitBrowserFullscreen();
      try { screen.orientation?.unlock?.(); } catch { /* not supported */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    exitBrowserFullscreen();
    onClose();
  };

  return (
    <div
      data-fullscreen-timer
      className={`fixed z-[60] bg-base-950 flex flex-col items-center justify-center overflow-hidden ${vp.rotated ? '' : 'inset-0'}`}
      style={
        vp.rotated
          ? { top: 0, left: 0, width: vp.h, height: vp.w, transformOrigin: 'top left', transform: `translateX(${vp.w}px) rotate(90deg)` }
          : undefined
      }
    >
      <button
        onClick={handleClose}
        className="absolute top-3 right-3 sm:top-6 sm:right-6 text-ink-500 hover:text-ink-100 p-2.5 rounded-lg hover:bg-base-800 transition-colors z-10"
        title="Exit full screen"
      >
        <Minimize2 size={20} />
      </button>

      <div className="text-center mb-3 sm:mb-8 px-2 max-w-full">
        <p
          className="text-xs sm:text-sm font-semibold tracking-wide uppercase font-display truncate"
          style={{ color }}
        >
          {subject ? `${subject.shortName}: ${subject.name}` : 'Study Session'}
        </p>
        {chapter && <p className="text-ink-500 text-xs sm:text-sm mt-1 max-w-md mx-auto truncate">{chapter.name}</p>}
      </div>

      {/* This wrapper's measured width is what the digit sizing is based on
          — full viewport width minus a small fixed margin, no rem/vw involved. */}
      <div ref={rowRef} className="w-full" style={{ maxWidth: 900 }}>
        <div className="flex items-center justify-center" style={{ gap: GAP_PX }}>
          <FlipDigit digit={hDigits[0]} color={color} widthPx={digitPx} />
          <FlipDigit digit={hDigits[1]} color={color} widthPx={digitPx} />
          <Colon width={colonWidth} />
          <FlipDigit digit={mDigits[0]} color={color} widthPx={digitPx} />
          <FlipDigit digit={mDigits[1]} color={color} widthPx={digitPx} />
          <Colon width={colonWidth} />
          <FlipDigit digit={sDigits[0]} color={color} widthPx={digitPx} />
          <FlipDigit digit={sDigits[1]} color={color} widthPx={digitPx} />
        </div>
      </div>

      <p className="text-ink-500 text-xs sm:text-sm mt-3 sm:mt-6">{stopwatch.running ? 'Running' : 'Paused'}</p>

      <div className="flex items-center gap-3 mt-4 sm:mt-8">
        {stopwatch.running ? (
          <ActionButton onClick={onPause} icon={Pause} label="Pause" />
        ) : (
          <ActionButton onClick={onResume} icon={Play} label="Resume" />
        )}
        <ActionButton onClick={onComplete} icon={Check} label="Complete" primary color={color} />
      </div>
    </div>
  );
}

function Colon({ width }) {
  return (
    <div className="flex flex-col justify-center items-center shrink-0" style={{ width, gap: Math.max(4, width * 0.3) }}>
      <span className="rounded-full bg-ink-500" style={{ width: width * 0.28, height: width * 0.28 }} />
      <span className="rounded-full bg-ink-500" style={{ width: width * 0.28, height: width * 0.28 }} />
    </div>
  );
}

function ActionButton({ onClick, icon: Icon, label, primary, color }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
        primary ? 'text-white shadow-lg' : 'bg-base-800 text-ink-100 hover:bg-base-700'
      }`}
      style={primary ? { background: color } : undefined}
    >
      <Icon size={16} /> {label}
    </button>
  );
}
