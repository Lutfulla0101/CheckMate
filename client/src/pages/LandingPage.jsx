import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import {
  Zap,
  Sparkles,
  ChevronRight,
  Flame,
  Brain,
  Puzzle,
  Award,
} from 'lucide-react';
import CheckMateLogo from '../components/CheckMateLogo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import EvalBar from '../components/EvalBar';
import { useApp } from '../context/AppContext';
import { getEvalInPawns } from '../utils/chessAI';

const PREVIEW_MOVES = [
  'e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6',
  'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Qb6', 'Qd2', 'Qxb2',
];

const TICKER_ITEMS = [
  { label: 'Bullet 1+0', icon: Zap },
  { label: 'Blitz 3+2', icon: Flame },
  { label: 'Puzzles', icon: Puzzle },
  { label: 'AI Analysis', icon: Brain },
  { label: 'National Leagues', icon: Award },
];

export default function LandingPage() {
  const { setAuthModalOpen, isAuthenticated, user, t } = useApp();
  const navigate = useNavigate();

  const [moveIndex, setMoveIndex] = useState(4);
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
  const [evalScore, setEvalScore] = useState(0.35);
  const [playedList, setPlayedList] = useState(['1. e4 c5', '2. Nf3 d6']);

  useEffect(() => {
    const iv = setInterval(() => {
      setMoveIndex((prev) => (prev >= PREVIEW_MOVES.length ? 1 : prev + 1));
    }, 1600);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const chess = new Chess();
    const pairs = [];
    for (let i = 0; i < moveIndex; i++) {
      chess.move(PREVIEW_MOVES[i]);
    }
    const hist = chess.history();
    for (let i = 0; i < hist.length; i += 2) {
      pairs.push(`${Math.floor(i / 2) + 1}. ${hist[i]} ${hist[i + 1] || ''}`);
    }
    setFen(chess.fen());
    setEvalScore(getEvalInPawns(chess.fen()));
    setPlayedList(pairs);
  }, [moveIndex]);

  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#F9FAFB] flex flex-col overflow-x-hidden">
      {/* Sticky Top Navbar — Logo, 3-Language Switcher, and Kirish only */}
      <header className="sticky top-0 z-40 bg-[#0B0F14]/85 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <CheckMateLogo to="/" size="md" />

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />

            {isAuthenticated ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="px-3 sm:px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs sm:text-sm transition-all shadow-emeraldGlow truncate max-w-[130px] sm:max-w-none"
              >
                {user.username} ({user.elo.rapid})
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs sm:text-sm transition-all shadow-emeraldGlow shrink-0"
              >
                {t.login}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
        {/* Left Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/10 border border-[#10B981]/30 text-[11px] font-bold tracking-wider text-[#10B981] uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            {t.heroBadge}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
            <span className="text-[#10B981] block">{t.heroTitle1}</span>
            <span className="text-[#F9FAFB] block">{t.heroTitle2}</span>
            <span className="text-[#F59E0B] block">{t.heroTitle3}</span>
          </h1>

          <p className="text-base sm:text-lg text-[#9CA3AF] max-w-xl leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              onClick={() => navigate('/play')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-extrabold text-sm sm:text-base transition-all shadow-emeraldGlow"
            >
              {t.playNow} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Column: Interactive Live-Animated Preview Board */}
        <div className="lg:col-span-6">
          <div className="cm-card rounded-2xl p-4 sm:p-5 relative shadow-2xl">
            {/* Top Opponent Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#1F2937] flex items-center justify-center text-xs font-bold text-[#F59E0B] border border-[#F59E0B]/30">
                  GM
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Javokhir Sindarov</div>
                  <div className="text-[11px] font-mono text-[#9CA3AF]">2688 • UZ</div>
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-[#0B0F14] border border-white/10 font-mono text-xs font-bold text-[#9CA3AF] tabular-nums">
                02:48
              </div>
            </div>

            {/* Board + Eval Bar + Live Moves */}
            <div className="flex gap-2 sm:gap-3 items-stretch justify-center">
              <div className="h-[calc(100vw-88px)] max-h-[330px] sm:h-[330px]">
                <EvalBar evalScore={evalScore} />
              </div>

              <div className="w-[calc(100vw-88px)] max-w-[330px] aspect-square rounded-xl overflow-hidden border border-white/10 shadow-emeraldGlow">
                <Chessboard
                  id="landing-preview-board"
                  position={fen}
                  arePiecesDraggable={false}
                  customDarkSquareStyle={{ backgroundColor: '#162430' }}
                  customLightSquareStyle={{ backgroundColor: '#243B4A' }}
                  animationDuration={350}
                />
              </div>

              <div className="hidden sm:flex flex-col w-40">
                <div className="flex-1 rounded-xl bg-[#0B0F14] border border-white/[0.08] p-2.5 overflow-hidden">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#10B981] mb-2">
                    Live Moves
                  </div>
                  <div className="space-y-1 font-mono text-[11px] text-[#9CA3AF]">
                    {playedList.slice(-10).map((line, i) => (
                      <div key={i} className="truncate text-white/90">
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Player Header */}
            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#10B981]/20 flex items-center justify-center text-xs font-bold text-[#10B981] border border-[#10B981]/30">
                  GM
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Nodirbek Abdusattorov</div>
                  <div className="text-[11px] font-mono text-[#10B981]">2777 • UZ</div>
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 font-mono text-xs font-bold text-[#10B981] tabular-nums">
                02:54
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Feature Ticker Strip */}
      <div className="border-t border-white/[0.08] bg-[#0E131B] py-3.5 overflow-hidden">
        <div className="animate-cm-marquee">
          {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-2 mx-6 text-xs sm:text-sm font-semibold text-[#9CA3AF] whitespace-nowrap"
              >
                <Icon className="w-4 h-4 text-[#10B981]" />
                <span>{item.label}</span>
                <span className="ml-6 text-white/15">•</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
