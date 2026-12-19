import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Flame, Hourglass, Clock, Play } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';

export default function ArcadePage() {
  const { t, lang } = useApp();
  const navigate = useNavigate();

  const playLabel = lang === 'en' ? 'Play' : lang === 'ru' ? 'Играть' : "O'ynash";

  const modes = [
    {
      id: 'bullet-1-0',
      title: 'Bullet • Pulya',
      subtitle: lang === 'en' ? '1+0 • 1 minute' : lang === 'ru' ? '1+0 • 1 минута' : '1+0 • 1 daqiqa',
      tags: ['Fast Paced', '1 Minute', 'No Increment'],
      icon: Zap,
      accent: 'emerald',
      glyph: '♞',
    },
    {
      id: 'blitz-3-0',
      title: 'Blitz • Blits',
      subtitle: lang === 'en' ? '3+0 • 3 minutes' : lang === 'ru' ? '3+0 • 3 минуты' : '3+0 • 3 daqiqa',
      tags: ['Standard Blitz', '3 Minutes', 'Popular'],
      icon: Flame,
      accent: 'gold',
      glyph: '♚',
    },
    {
      id: 'rapid-10-0',
      title: 'Rapid • Rapid',
      subtitle: lang === 'en' ? '10+0 • 10 minutes' : lang === 'ru' ? '10+0 • 10 минут' : '10+0 • 10 daqiqa',
      tags: ['Strategic', '10 Minutes', 'Classical'],
      icon: Hourglass,
      accent: 'emerald',
      glyph: '♛',
    },
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.nav.arcade}</h1>
          <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
            {lang === 'en'
              ? 'Choose your preferred time control and start playing immediately.'
              : lang === 'ru'
              ? 'Выберите контроль времени и начните партию прямо сейчас.'
              : "Vaqt nazoratini tanlang va darhol o'yinni boshlang."}
          </p>
        </div>

        {/* 3 Main Cards (Bullet, Blitz, Rapid) */}
        <div className="grid md:grid-cols-3 gap-5">
          {modes.map((m) => {
            const Icon = m.icon;
            const isGold = m.accent === 'gold';

            return (
              <div
                key={m.id}
                className={`cm-card rounded-2xl p-6 flex flex-col justify-between transition-all ${
                  isGold
                    ? 'cm-card-gold-hover bg-gradient-to-b from-[#F59E0B]/[0.09] to-[#111822] border-[#F59E0B]/30'
                    : 'cm-card-hover bg-gradient-to-b from-[#10B981]/[0.08] to-[#111822] border-[#10B981]/25'
                }`}
              >
                <div className="text-center space-y-3">
                  <div
                    className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center ${
                      isGold
                        ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        : 'bg-[#10B981]/15 text-[#10B981]'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>

                  <div>
                    <h2 className="text-xl font-extrabold text-white">{m.title}</h2>
                    <p className="text-xs text-[#9CA3AF] mt-1">{m.subtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    {m.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full bg-[#0B0F14]/80 border border-white/10 text-[11px] text-[#9CA3AF]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Stylized Glowing Visual Preview */}
                  <div
                    className={`mt-4 h-32 rounded-xl border flex items-center justify-center relative overflow-hidden ${
                      isGold
                        ? 'bg-[#0B0F14] border-[#F59E0B]/20'
                        : 'bg-[#0B0F14] border-[#10B981]/20'
                    }`}
                  >
                    <div
                      className={`absolute inset-0 opacity-20 ${
                        isGold
                          ? 'bg-[radial-gradient(circle_at_center,#F59E0B,transparent_65%)]'
                          : 'bg-[radial-gradient(circle_at_center,#10B981,transparent_65%)]'
                      }`}
                    />
                    <span
                      className={`text-6xl select-none relative z-10 ${
                        isGold
                          ? 'text-[#F59E0B] drop-shadow-[0_0_20px_rgba(245,158,11,0.7)]'
                          : 'text-[#10B981] drop-shadow-[0_0_20px_rgba(16,185,129,0.7)]'
                      }`}
                    >
                      {m.glyph}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/play/${m.id}`)}
                  className={`mt-6 w-full py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all ${
                    isGold
                      ? 'bg-[#F59E0B] hover:bg-[#d97706] text-[#0B0F14] shadow-goldGlow'
                      : 'bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] shadow-emeraldGlow'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" /> {playLabel}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom 2-Hour Classical Mode Card */}
        <div className="cm-card cm-card-hover rounded-2xl p-6 bg-gradient-to-r from-[#111822] via-[#131C28] to-[#10B981]/[0.08] border-[#10B981]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0">
              <Clock className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-white">
                  Classical • 2 {lang === 'en' ? 'Hours' : lang === 'ru' ? 'Часа' : 'Soat'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[11px] font-bold">
                  120+0
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
                {lang === 'en'
                  ? '120 minutes per side • Deep tournament-style calculation'
                  : lang === 'ru'
                  ? '120 минут на партию • Глубокий классический расчет'
                  : 'Har bir tomon uchun 120 daqiqa • Chuqur klassik tahlil'}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/play/classical-120-0')}
            className="px-8 py-3.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-extrabold text-sm flex items-center justify-center gap-2 shrink-0 shadow-emeraldGlow"
          >
            <Play className="w-4 h-4 fill-current" /> {playLabel}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
