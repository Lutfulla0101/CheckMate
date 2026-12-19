import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Zap,
  Flame,
  Clock,
  Box,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { LEADERBOARD_PLAYERS } from '../data/seedData';

export default function DashboardPage() {
  const { user, eloHistory, matches, searchQuery, t, lang } = useApp();
  const navigate = useNavigate();

  const totalGames = user.wins + user.losses + user.draws;
  const winRate = totalGames > 0 ? Math.round((user.wins / totalGames) * 100) : 0;

  const filteredMatches = matches.filter(
    (m) =>
      !searchQuery ||
      m.opponent.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.mode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLeaders = LEADERBOARD_PLAYERS.filter(
    (p) => !searchQuery || p.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const QUICK_MODES = [
    {
      id: 'bullet-1-0',
      title: 'Bullet 1+0',
      subtitle: lang === 'ru' ? 'Сверхбыстрая игра' : lang === 'en' ? 'Hyper-fast instincts' : "O'ta tezkor o'yin",
      elo: user.elo.bullet,
      icon: Zap,
      gold: false,
    },
    {
      id: 'blitz-3-0',
      title: 'Blitz 3+0',
      subtitle: lang === 'ru' ? 'Популярный блиц' : lang === 'en' ? 'Most popular competitive' : 'Eng mashhur blits',
      elo: user.elo.blitz,
      icon: Flame,
      gold: false,
    },
    {
      id: 'rapid-10-0',
      title: 'Rapid 10+0',
      subtitle: lang === 'ru' ? 'Глубокий расчет' : lang === 'en' ? 'Deep strategic calculation' : 'Chuqur strategik tahlil',
      elo: user.elo.rapid,
      icon: Clock,
      gold: false,
    },
    {
      id: 'chaos-3-0',
      route: '/chess-3d',
      title: t.nav.chess3d,
      subtitle: lang === 'ru' ? 'Настоящая 3D доска и фигуры' : lang === 'en' ? 'Real 3D board & pieces' : '3D figuralar bilan haqiqiy 3D taxta',
      elo: user.elo.rapid,
      icon: Box,
      gold: true,
      badge: '3D NEW',
    },
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Top Row: ELO Rating Card (Full Width — Tournaments removed) */}
        <div className="cm-card cm-card-hover rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                {t.dashboard.eloTitle}
              </div>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums text-white">
                  {user.elo.rapid}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981] bg-[#10B981]/15 px-2 py-0.5 rounded-full">
                  <TrendingUp className="w-3.5 h-3.5" /> {user.username}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-right">
              <div>
                <div className="text-[11px] text-[#9CA3AF]">{t.dashboard.peakElo}</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#F59E0B]">
                  {user.peakElo}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#9CA3AF]">{t.dashboard.winRate}</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#10B981]">
                  {winRate}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#9CA3AF]">{t.dashboard.blitz}</div>
                <div className="text-sm font-bold font-mono tabular-nums text-white">
                  {user.elo.blitz}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#9CA3AF]">{t.dashboard.bullet}</div>
                <div className="text-sm font-bold font-mono tabular-nums text-white">
                  {user.elo.bullet}
                </div>
              </div>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={eloHistory}>
                <defs>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#6B7280" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#6B7280"
                  fontSize={11}
                  tickLine={false}
                  domain={['dataMin - 20', 'dataMax + 30']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0F14',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rapid"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#emeraldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Middle Row: 4 Quick-Play Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_MODES.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => navigate(m.route || `/play/${m.id}`)}
                className={`cm-card text-left rounded-2xl p-4 flex flex-col justify-between group ${
                  m.gold ? 'cm-card-gold-hover border-[#F59E0B]/30' : 'cm-card-hover'
                }`}
              >
                <div className="flex items-start justify-between w-full">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      m.gold
                        ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        : 'bg-[#10B981]/15 text-[#10B981]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {m.badge ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F59E0B] text-[#0B0F14]">
                      {m.badge}
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                      {m.elo} ELO
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <div className="text-base font-bold text-white flex items-center justify-between">
                    {m.title}
                    <ArrowUpRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-white transition-colors" />
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">{m.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Row: Recent Matches Table + Top 10 Leaderboard Widget */}
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Recent Matches Table */}
          <div className="lg:col-span-7 cm-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">{t.dashboard.recentMatches}</h3>
              <span className="text-xs text-[#9CA3AF]">{t.dashboard.clickForAnalysis}</span>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#9CA3AF]">
                {t.dashboard.noMatches}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[#9CA3AF] text-[11px] uppercase">
                      <th className="pb-2.5 font-semibold">{t.dashboard.colOpponent}</th>
                      <th className="pb-2.5 font-semibold">{t.dashboard.colMode}</th>
                      <th className="pb-2.5 font-semibold">{t.dashboard.colResult}</th>
                      <th className="pb-2.5 font-semibold text-right">{t.dashboard.colAccuracy}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {filteredMatches.slice(0, 6).map((m) => (
                      <tr
                        key={m.id}
                        onClick={() => navigate(`/analysis/${m.id}`)}
                        className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                      >
                        <td className="py-3 pr-2">
                          <div className="font-semibold text-white">{m.opponent}</div>
                          <div className="text-[11px] font-mono text-[#9CA3AF]">
                            {m.opponentElo} ELO • {m.date === 'Just now' ? t.dashboard.justNow : m.date}
                          </div>
                        </td>
                        <td className="py-3 pr-2 text-[#9CA3AF]">{m.mode}</td>
                        <td className="py-3 pr-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold ${
                              m.result === 'Win'
                                ? 'bg-[#10B981]/15 text-[#10B981]'
                                : m.result === 'Loss'
                                ? 'bg-[#EF4444]/15 text-[#EF4444]'
                                : 'bg-white/10 text-[#9CA3AF]'
                            }`}
                          >
                            {m.result === 'Win'
                              ? t.dashboard.resultWin
                              : m.result === 'Loss'
                              ? t.dashboard.resultLoss
                              : t.dashboard.resultDraw}{' '}
                            ({m.eloDelta >= 0 ? `+${m.eloDelta}` : m.eloDelta})
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums text-white">
                          {m.accuracy}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Live Top 10 Leaderboard Widget */}
          <div className="lg:col-span-5 cm-card rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-white">{t.dashboard.liveLeaderboard}</h3>
                <Link
                  to="/leaderboard"
                  className="text-xs font-semibold text-[#10B981] hover:underline"
                >
                  {t.dashboard.viewAll}
                </Link>
              </div>

              <div className="space-y-2.5">
                {filteredLeaders.slice(0, 5).map((player) => (
                  <div
                    key={player.username}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#0B0F14] border border-white/[0.06]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                          player.rank === 1
                            ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                            : player.rank === 2
                            ? 'bg-gray-300/20 text-gray-300'
                            : player.rank === 3
                            ? 'bg-amber-700/25 text-amber-500'
                            : 'bg-white/5 text-[#9CA3AF]'
                        }`}
                      >
                        {player.rank}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] text-[10px] font-bold">
                        {player.title}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-white truncate">
                        {player.username}
                      </span>
                    </div>
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#10B981] tabular-nums">
                      {player.elo}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
