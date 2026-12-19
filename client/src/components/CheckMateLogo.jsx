import React from 'react';
import { Link } from 'react-router-dom';

export default function CheckMateLogo({ to = '/', compact = false, size = 'md' }) {
  const imgSize =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-3 group select-none" aria-label="CheckMate Home">
      <div
        className={`${imgSize} rounded-2xl overflow-hidden bg-[#05080B] border border-[#10B981]/35 shadow-[0_0_20px_rgba(16,185,129,0.2)] flex items-center justify-center shrink-0 group-hover:border-[#EEDB9A]/70 transition-all`}
      >
        <img
          src="/checkmate-emblem.jpg"
          alt="CheckMate Emblem"
          className="w-full h-full object-cover scale-[1.32]"
        />
      </div>
      {!compact && (
        <span
          className={`${textSize} font-extrabold tracking-tight`}
          style={{ color: '#EEDB9A' }}
        >
          CheckMate
        </span>
      )}
    </Link>
  );
}
