import React from 'react';

export default function EvalBar({ evalScore = 0, flipped = false, heightClass = 'h-full' }) {
  const safeScore = Number.isFinite(Number(evalScore)) ? Number(evalScore) : 0;
  // Clamp evalScore to [-10, +10] for visual bar percentage
  const clamped = Math.max(-10, Math.min(10, safeScore));
  // 50% at 0.0, 95% at +10, 5% at -10
  const whitePercent = Math.round(50 + (clamped / 10) * 45);
  const blackPercent = 100 - whitePercent;

  const isMate = Math.abs(safeScore) >= 90;
  const label = isMate
    ? safeScore > 0
      ? 'M+'
      : 'M-'
    : safeScore > 0
    ? `+${safeScore.toFixed(1)}`
    : safeScore.toFixed(1);

  return (
    <div
      className={`w-6 sm:w-7 ${heightClass} rounded-lg overflow-hidden border border-white/10 bg-[#18202C] flex flex-col relative select-none shrink-0`}
      title={`Evaluation: ${label}`}
    >
      {flipped ? (
        <>
          <div
            className="w-full bg-[#F3F4F6] transition-all duration-300 ease-out"
            style={{ height: `${whitePercent}%` }}
          />
          <div
            className="w-full bg-[#1E293B] transition-all duration-300 ease-out"
            style={{ height: `${blackPercent}%` }}
          />
        </>
      ) : (
        <>
          <div
            className="w-full bg-[#1E293B] transition-all duration-300 ease-out"
            style={{ height: `${blackPercent}%` }}
          />
          <div
            className="w-full bg-[#F3F4F6] transition-all duration-300 ease-out"
            style={{ height: `${whitePercent}%` }}
          />
        </>
      )}

      <span
        className={`absolute left-1/2 -translate-x-1/2 font-mono text-[9px] font-bold px-0.5 rounded ${
          evalScore >= 0
            ? 'bottom-1.5 text-[#0B0F14]'
            : 'top-1.5 text-[#F9FAFB]'
        }`}
      >
        {label}
      </span>
    </div>
  );
}
