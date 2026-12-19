import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import {
  SkipBack,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Swords,
  AlertTriangle,
  Lock,
  Crown,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import EvalBar from '../components/EvalBar';
import { useApp } from '../context/AppContext';
import { SAMPLE_BRILLIANT_PGN } from '../data/seedData';
import { getBestMove, getEvalInPawns } from '../utils/chessAI';

function AccuracyGauge({ label, accuracyLabel, percent, color }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="p-3 rounded-xl bg-[#0B0F14] border border-white/[0.06] flex items-center gap-3">
      <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="7"
            fill="none"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute font-mono text-sm font-extrabold text-white">
          {percent.toFixed(1)}%
        </span>
      </div>
      <div>
        <div className="text-xs font-bold text-white">{label}</div>
        <div className="text-[11px] text-[#9CA3AF]">{accuracyLabel}</div>
      </div>
    </div>
  );
}

export default function AnalysisPage() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { matches, t, lang, isPro, dailyUsage, canUseAnalysis, consumeAnalysis, openProModal } = useApp();
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const countedRef = useRef(false);
  const [lockedForVisit, setLockedForVisit] = useState(false);

  useEffect(() => {
    if (countedRef.current === gameId) return;
    countedRef.current = gameId;
    if (!canUseAnalysis) {
      setLockedForVisit(true);
    } else {
      setLockedForVisit(false);
      consumeAnalysis();
    }
  }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (canUseAnalysis) setLockedForVisit(false);
  }, [canUseAnalysis]);

  const match = useMemo(
    () => matches.find((m) => m.id === gameId) || matches[0],
    [matches, gameId]
  );

  // Parse PGN into array of positions
  const timeline = useMemo(() => {
    const loader = new Chess();
    try {
      loader.loadPgn(match?.pgn || SAMPLE_BRILLIANT_PGN);
    } catch {
      loader.loadPgn(SAMPLE_BRILLIANT_PGN);
    }
    const moves = loader.history({ verbose: true });
    const headers = typeof loader.header === 'function' ? loader.header() : {};
    let replay;
    try {
      replay = new Chess(headers?.FEN || undefined);
    } catch {
      replay = new Chess();
    }
    const frames = [{ fen: replay.fen(), san: 'Start', evalScore: 0.2, from: null, to: null }];

    moves.forEach((mv, idx) => {
      try {
        replay.move(mv);
        const ev = getEvalInPawns(replay.fen());
        frames.push({
          fen: replay.fen(),
          san: mv.san,
          color: mv.color,
          from: mv.from,
          to: mv.to,
          evalScore: ev,
          ply: idx + 1,
        });
      } catch {
        // skip invalid move in replay so UI never crashes
      }
    });
    return frames;
  }, [match]);

  const [ply, setPly] = useState(timeline.length - 1);
  const [playing, setPlaying] = useState(false);
  const [orientation, setOrientation] = useState('white');

  useEffect(() => {
    setPly(timeline.length - 1);
    setPlaying(false);
  }, [gameId, timeline.length]);

  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => {
      setPly((p) => {
        if (p >= timeline.length - 1) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, 900);
    return () => clearInterval(iv);
  }, [playing, timeline.length]);

  const currentFrame = timeline[ply] || timeline[0];

  // Compute best move arrow for current position
  const bestArrow = useMemo(() => {
    if (ply >= timeline.length - 1) return [];
    const best = getBestMove(currentFrame.fen, 'easy');
    if (!best) return [];
    return [[best.from, best.to, '#10B981']];
  }, [currentFrame.fen, ply, timeline.length]);

  // Compute move classifications from eval deltas
  const classifications = useMemo(() => {
    const counts = {
      Brilliant: 0,
      'Great Move': 0,
      'Best Move': 0,
      Excellent: 0,
      Book: 0,
      Inaccuracy: 0,
      Mistake: 0,
      Blunder: 0,
    };
    const mistakePlies = [];

    for (let i = 1; i < timeline.length; i++) {
      if (i <= 6) {
        counts.Book += 1;
        continue;
      }
      const prev = timeline[i - 1].evalScore;
      const curr = timeline[i].evalScore;
      const mover = timeline[i].color;
      const diff = mover === 'w' ? curr - prev : prev - curr;

      if (diff >= 1.5) counts.Brilliant += 1;
      else if (diff >= 0.5) counts['Great Move'] += 1;
      else if (diff >= -0.15) counts['Best Move'] += 1;
      else if (diff >= -0.45) counts.Excellent += 1;
      else if (diff >= -1.0) counts.Inaccuracy += 1;
      else if (diff >= -2.2) {
        counts.Mistake += 1;
        mistakePlies.push(i);
      } else {
        counts.Blunder += 1;
        mistakePlies.push(i);
      }
    }

    return { counts, mistakePlies };
  }, [timeline]);

  const whiteAcc = Number(match?.accuracy) || 88.4;
  const blackAcc = Math.max(68, Math.min(96, whiteAcc - 3.2));

  const coachInsight = useMemo(() => {
    if (ply === 0) return t.analysis.startCoach;
    const prev = timeline[ply - 1]?.evalScore ?? 0;
    const curr = currentFrame.evalScore;
    const diff = currentFrame.color === 'w' ? curr - prev : prev - curr;

    if (ply <= 6) return `${t.analysis.bookCoach} (${currentFrame.san})`;
    if (diff < -1.8) return `${t.analysis.blunderCoach} (${currentFrame.san})`;
    if (diff < -0.9) return `${t.analysis.mistakeCoach} (${currentFrame.san})`;
    if (diff >= 1.0) return `${t.analysis.brilliantCoach} (${currentFrame.san})`;
    return `${t.analysis.solidCoach} (${currentFrame.san})`;
  }, [ply, timeline, currentFrame, t]);

  const handleDeepAiAnalyze = async () => {
    setAiLoading(true);
    setAiInsight('');
    try {
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const resp = await fetch(`${apiBase}/api/analyze-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: match?.pgn || SAMPLE_BRILLIANT_PGN,
          currentFen: currentFrame.fen,
          lastMoveSan: currentFrame.san,
          ply,
          evalScore: currentFrame.evalScore,
          lang,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.insight) {
        setAiInsight(data.insight);
      } else {
        setAiInsight(data.error || 'AI tahlil xatoligi');
      }
    } catch {
      setAiInsight('Serverga ulanib bo‘lmadi (npm run server).');
    } finally {
      setAiLoading(false);
    }
  };

  const handleNextMistake = () => {
    const next = classifications.mistakePlies.find((p) => p > ply) ?? classifications.mistakePlies[0];
    if (next !== undefined) {
      setPlaying(false);
      setPly(next);
    }
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
              {t.analysis.badge}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              vs {match?.opponent || 'GM Nodirbek_A'} • {match?.mode || 'Blitz 3+2'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-[#111822] border border-white/10 text-xs font-semibold text-[#9CA3AF] flex items-center gap-2">
              {isPro ? (
                <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#10B981]" />
              )}
              <span>{t.billing.dailyLeft}</span>
              <span className="font-mono font-bold text-white">
                {isPro ? t.billing.unlimited : `${Math.max(0, 2 - dailyUsage.analysis)} / 2`}
              </span>
            </div>
            <button
              onClick={() => navigate(`/play/blitz-3-2?fen=${encodeURIComponent(currentFrame.fen)}`)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs sm:text-sm shadow-emeraldGlow"
            >
              <Swords className="w-4 h-4" /> {t.analysis.practiceHere}
            </button>
          </div>
        </div>

        {lockedForVisit ? (
          <div className="cm-card rounded-2xl p-8 text-center space-y-4 border-[#F59E0B]/35">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-white">{t.billing.limitReachedTitle}</h2>
            <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">{t.billing.limitAnalysis}</p>
            <button
              onClick={() => openProModal('analysis')}
              className="px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#d97706] text-[#0B0F14] font-extrabold text-sm shadow-goldGlow"
            >
              {t.billing.activatePro}
            </button>
          </div>
        ) : (
        <>

        {/* Main Analysis Grid */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Board + EvalBar + Playback */}
          <div className="lg:col-span-7 cm-card rounded-2xl p-4 space-y-4">
            <div className="flex gap-2 sm:gap-3 items-stretch justify-center">
              <div className="h-[calc(100vw-74px)] max-h-[440px] sm:h-[440px]">
                <EvalBar evalScore={currentFrame.evalScore} flipped={orientation === 'black'} />
              </div>
              <div className="w-[calc(100vw-74px)] max-w-[440px] sm:w-[440px] aspect-square rounded-xl overflow-hidden border border-white/10">
                <Chessboard
                  id="analysis-board"
                  position={currentFrame.fen}
                  boardOrientation={orientation}
                  arePiecesDraggable={false}
                  customArrows={bestArrow}
                  customDarkSquareStyle={{ backgroundColor: '#162430' }}
                  customLightSquareStyle={{ backgroundColor: '#243B4A' }}
                  animationDuration={200}
                />
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => { setPlaying(false); setPly(0); }}
                className="p-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-white"
                title="First Move"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setPlaying(false); setPly((p) => Math.max(0, p - 1)); }}
                className="p-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-white"
                title="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPlaying((p) => !p)}
                className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#0B0F14] font-bold flex items-center gap-1.5 text-xs"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {playing ? 'Pause' : 'Auto'}
              </button>
              <button
                onClick={() => { setPlaying(false); setPly((p) => Math.min(timeline.length - 1, p + 1)); }}
                className="p-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-white"
                title="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setPlaying(false); setPly(timeline.length - 1); }}
                className="p-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-white"
                title="Last Move"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                className="p-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-[#9CA3AF] hover:text-white"
                title="Flip Board"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Analytics Panel */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <AccuracyGauge label={t.analysis.white} accuracyLabel={t.analysis.accuracy} percent={whiteAcc} color="#10B981" />
              <AccuracyGauge label={t.analysis.black} accuracyLabel={t.analysis.accuracy} percent={blackAcc} color="#F59E0B" />
            </div>

            {/* Move Classifications */}
            <div className="cm-card rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] mb-2">
                {t.analysis.moveClassifications}
              </div>
              {[
                { name: 'Brilliant', color: '#06B6D4' },
                { name: 'Great Move', color: '#3B82F6' },
                { name: 'Best Move', color: '#10B981' },
                { name: 'Excellent', color: '#34D399' },
                { name: 'Book', color: '#A855F7' },
                { name: 'Inaccuracy', color: '#F59E0B' },
                { name: 'Mistake', color: '#F97316' },
                { name: 'Blunder', color: '#EF4444' },
              ].map((cls) => {
                const val = classifications.counts[cls.name] || 0;
                const pct = Math.min(100, (val / Math.max(1, timeline.length - 1)) * 100);
                return (
                  <div key={cls.name} className="flex items-center gap-2 text-xs">
                    <span className="w-24 text-[#9CA3AF] truncate">{t.analysis.classes[cls.name] || cls.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#0B0F14] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: cls.color }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono font-bold text-white">{val}</span>
                  </div>
                );
              })}
            </div>

            {/* Clickable Move List */}
            <div className="cm-card rounded-2xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] mb-2">
                {t.analysis.moveList}
              </div>
              <div className="max-h-40 overflow-y-auto flex flex-wrap gap-1.5 font-mono text-xs">
                {timeline.slice(1).map((frame, i) => {
                  const idx = i + 1;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setPlaying(false);
                        setPly(idx);
                      }}
                      className={`px-2 py-1 rounded-lg transition-colors ${
                        ply === idx
                          ? 'bg-[#10B981] text-[#0B0F14] font-bold'
                          : 'bg-[#0B0F14] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {idx % 2 === 1 ? `${Math.ceil(idx / 2)}. ` : ''}
                      {frame.san}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom AI Coach Insight Card */}
        <div className="cm-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#10B981]/30">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                {t.analysis.coachInsight} • {t.analysis.ply} {ply}
              </div>
              <p className="text-sm text-white mt-1">{aiInsight || coachInsight}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={handleDeepAiAnalyze}
              disabled={aiLoading}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] text-[#0B0F14] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'AI...' : 'Gemini AI Tahlil'}
            </button>
            <button
              onClick={() => setPly((p) => Math.max(0, p - 1))}
              className="px-3.5 py-2 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-xs font-bold text-white"
            >
              {t.analysis.retryMove}
            </button>
            <button
              onClick={() => navigate(`/play/blitz-3-2?fen=${encodeURIComponent(currentFrame.fen)}`)}
              className="px-3.5 py-2 rounded-xl bg-[#10B981] text-[#0B0F14] text-xs font-bold"
            >
              {t.analysis.practiceAi}
            </button>
            <button
              onClick={handleNextMistake}
              className="px-3.5 py-2 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#F59E0B] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> {t.analysis.nextMistake}
            </button>
          </div>
        </div>
        </>
        )}
      </div>
    </AppShell>
  );
}
