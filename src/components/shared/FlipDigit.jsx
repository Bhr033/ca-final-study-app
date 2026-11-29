import { useEffect, useRef, useState } from 'react';

// A single split-flap digit card — the classic airport-departure-board
// mechanism. Two static halves always show the CURRENT digit; when the
// digit changes, a hinged "flap" showing the OLD digit's top half rotates
// down and away (like a page turning) to reveal the new digit already
// sitting underneath. The flap is remounted (via `key`) on every digit
// change so its CSS animation reliably restarts each time.
//
// Sizing is driven entirely by an explicit pixel width from the parent
// (which measures real available space at runtime) rather than CSS
// rem/vw units — rem scales with the device's system font-size/display-
// size setting, which on some phones is large enough to push a
// clamp()-based layout wider than the actual screen, cutting content off.
// Plain pixels sidestep that entirely.
export default function FlipDigit({ digit, color, widthPx = 60 }) {
  const prevRef = useRef(digit);
  const [oldDigit, setOldDigit] = useState(digit);
  const [flipKey, setFlipKey] = useState(0);

  useEffect(() => {
    if (digit !== prevRef.current) {
      setOldDigit(prevRef.current);
      prevRef.current = digit;
      setFlipKey((k) => k + 1);
    }
  }, [digit]);

  const width = widthPx;
  const height = Math.round(widthPx * 1.42);
  const fontSize = Math.round(widthPx * 0.8);

  return (
    <div
      className="relative shrink-0 rounded-xl shadow-lg"
      style={{ width, height, perspective: 340 }}
    >
      {/* Static base: always the current (final) digit, full card */}
      <div className="absolute inset-0 rounded-xl flex items-center justify-center overflow-hidden" style={{ background: color }}>
        <span className="font-bold font-display text-white leading-none" style={{ fontSize }}>{digit}</span>
      </div>

      {/* Seam line + glass highlight, drawn above the base so it reads as one card */}
      <div className="absolute left-0 right-0 top-1/2 h-px bg-black/30 z-20 pointer-events-none" />
      <div className="absolute inset-0 rounded-xl ring-1 ring-white/15 pointer-events-none z-20" />

      {/* The flap: shows the OLD digit's top half, hinged at the seam,
          flips down and disappears (backface hidden) to reveal the base. */}
      <div
        key={flipKey}
        className="absolute inset-x-0 top-0 h-1/2 rounded-t-xl overflow-hidden z-10 origin-bottom animate-[splitFlapDown_0.5s_cubic-bezier(0.4,0,0.2,1)_forwards]"
        style={{ background: color, backfaceVisibility: 'hidden' }}
      >
        <div className="absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: height * 2 }}>
          <span className="font-bold font-display text-white leading-none" style={{ fontSize }}>{oldDigit}</span>
        </div>
        {/* Fold shading — darkens as the flap tips away, selling the 3D fold */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/25" />
      </div>
    </div>
  );
}
