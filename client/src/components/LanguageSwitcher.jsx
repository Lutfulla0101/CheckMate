import React from 'react';
import { useApp } from '../context/AppContext';

const LANGS = [
  { code: 'uz', label: 'UZB' },
  { code: 'ru', label: 'RUS' },
  { code: 'en', label: 'ENG' },
];

export default function LanguageSwitcher() {
  const { lang, setLang } = useApp();

  return (
    <div className="inline-flex items-center p-1 rounded-xl bg-[#111822] border border-white/10">
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
            lang === l.code
              ? 'bg-[#10B981] text-[#0B0F14]'
              : 'text-[#9CA3AF] hover:text-white'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
