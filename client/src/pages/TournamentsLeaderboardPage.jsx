import React from 'react';
import { Medal, Trophy } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { LEADERBOARD_PLAYERS } from '../data/seedData';

export default function TournamentsLeaderboardPage() {
  const { user, searchQuery, t } = useApp();

  const filteredLeaderboard = LEADERBOARD_PLAYERS.filter(
    (p) => !searchQuery || p.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="cm-card rounded-2xl p-6 bg-gradient-to-r from-[#111822] via-[#16202E] to-[#10B981]/10 border-[#10B981]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[11px] font-bold text-[#F59E0B] uppercase">
              <Trophy className="w-3.5 h-3.5" /> FIDE Top 10
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              {t.leaderboard.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">{t.leaderboard.subtitle}</p>
          </div>

          <div className="px-4 py-3 rounded-2xl bg-[#0B0F14] border border-[#10B981]/30">
            <div className="text-[11px] text-[#9CA3AF]">{t.dashboard.yourRank}</div>
            <div className="text-lg font-extrabold font-mono text-[#10B981] tabular-nums">
              {user.username} • {user.elo.rapid} ELO
            </div>
          </div>
        </div>

        {/* Top 10 Table */}
        <div className="cm-card rounded-2xl p-5">
          <div className="space-y-2.5">
            {filteredLeaderboard.map((p) => (
              <div
                key={p.rank}
                className="p-3.5 rounded-xl bg-[#0B0F14] border border-white/[0.06] hover:border-[#10B981]/30 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      p.rank === 1
                        ? 'bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/40'
                        : p.rank === 2
                        ? 'bg-gray-300/20 text-gray-200 border border-gray-300/30'
                        : p.rank === 3
                        ? 'bg-amber-700/25 text-amber-400 border border-amber-600/30'
                        : 'bg-white/5 text-[#9CA3AF]'
                    }`}
                  >
                    {p.rank <= 3 ? <Medal className="w-4 h-4" /> : p.rank}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] text-[10px] font-bold">
                        {p.title}
                      </span>
                      <span className="text-sm font-bold text-white truncate">{p.username}</span>
                    </div>
                    <div className="text-xs text-[#9CA3AF] mt-0.5">
                      {p.federation} ({p.country}) • {t.leaderboard.winRate}: {p.winRate}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-base font-extrabold text-[#10B981] tabular-nums">
                    {p.elo}
                  </div>
                  <div className="text-[10px] text-[#9CA3AF] uppercase">{t.leaderboard.elo}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
