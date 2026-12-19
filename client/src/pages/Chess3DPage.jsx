import React, { useState } from 'react';
import { Box, Users, Globe, ArrowLeft, Crown, Lock } from 'lucide-react';
import AppShell from '../components/AppShell';
import Chess3D from '../components/Chess';
import { useApp } from '../context/AppContext';

export default function Chess3DPage() {
  const { t, isPro, dailyUsage, canUseChess3d, consumeChess3d, openProModal } = useApp();
  const [selectedMode, setSelectedMode] = useState(null); // null | 'online' | 'local'

  const handleSelectMode = (mode) => {
    if (!canUseChess3d) {
      openProModal('chess3d');
      return;
    }
    consumeChess3d();
    setSelectedMode(mode);
  };

  const remaining = isPro ? t.billing.unlimited : `${Math.max(0, 1 - dailyUsage.chess3d)} / 1`;

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[11px] font-bold text-[#10B981] uppercase">
              <Box className="w-3.5 h-3.5" /> Three.js 3D Studio
            </div>
            <h1 className="text-2xl font-extrabold text-white mt-1">
              {t.nav.chess3d}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-[#111822] border border-white/10 text-xs font-semibold text-[#9CA3AF] flex items-center gap-2">
              {isPro ? (
                <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#10B981]" />
              )}
              <span>{t.billing.dailyLeft}</span>
              <span className="font-mono font-bold text-white">{remaining}</span>
            </div>

            {selectedMode && (
              <button
                onClick={() => setSelectedMode(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-[#10B981]/50 text-xs font-bold text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> {t.chess3d.changeMode}
              </button>
            )}
          </div>
        </div>

        {!selectedMode ? (
          <div className="max-w-4xl mx-auto py-8 space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {t.chess3d.chooseTitle}
              </h2>
              <p className="text-sm text-[#9CA3AF]">{t.chess3d.chooseSub}</p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {/* 1v1 Random Human Online */}
              <div className="cm-card cm-card-hover rounded-2xl p-6 flex flex-col justify-between border-[#10B981]/30 bg-gradient-to-b from-[#10B981]/[0.08] to-[#111822]">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
                    <Globe className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-extrabold text-white mt-4">
                    {t.chess3d.onlineTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] mt-2 leading-relaxed">
                    {t.chess3d.onlineDesc}
                  </p>
                </div>

                <button
                  onClick={() => handleSelectMode('online')}
                  className="mt-6 w-full py-3 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-extrabold text-sm shadow-emeraldGlow transition-all"
                >
                  {canUseChess3d ? t.chess3d.onlineBtn : t.billing.proBtn}
                </button>
              </div>

              {/* Local 2-Player Pass & Play */}
              <div className="cm-card cm-card-gold-hover rounded-2xl p-6 flex flex-col justify-between border-[#F59E0B]/30 bg-gradient-to-b from-[#F59E0B]/[0.08] to-[#111822]">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-extrabold text-white mt-4">
                    {t.chess3d.localTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] mt-2 leading-relaxed">
                    {t.chess3d.localDesc}
                  </p>
                </div>

                <button
                  onClick={() => handleSelectMode('local')}
                  className="mt-6 w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#d97706] text-[#0B0F14] font-extrabold text-sm shadow-goldGlow transition-all"
                >
                  {canUseChess3d ? t.chess3d.localBtn : t.billing.proBtn}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <Chess3D mode={selectedMode} />
        )}
      </div>
    </AppShell>
  );
}
