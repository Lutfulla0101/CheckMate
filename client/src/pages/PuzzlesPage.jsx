import React, { useState, useRef, useMemo } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Lightbulb, Flame, CheckCircle2, XCircle, ChevronRight, RotateCcw, Lock } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { PUZZLES } from '../data/seedData';
import EXTRA_PUZZLES from '../data/puzzles1000.json';
import { soundEngine } from '../utils/sound';

const ALL_PUZZLES = [...PUZZLES, ...EXTRA_PUZZLES];

export default function PuzzlesPage() {
  const {
    user,
    updatePuzzleStats,
    solvedPuzzleIds,
    t,
    isPro,
    dailyUsage,
    canUsePuzzles,
    consumePuzzle,
    openProModal,
  } = useApp();

  const unsolvedPuzzles = useMemo(
    () => ALL_PUZZLES.filter((p) => !solvedPuzzleIds.includes(p.id)),
    [solvedPuzzleIds]
  );

  // Keep the active puzzle in state so board, title, and solution never desync when solved
  const [puzzle, setPuzzle] = useState(() => unsolvedPuzzles[0] || ALL_PUZZLES[0]);
  const chessRef = useRef(new Chess(puzzle.fen));
  const [fen, setFen] = useState(puzzle.fen);
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'solved' | 'failed'
  const [showHint, setShowHint] = useState(false);
  const [selectedSq, setSelectedSq] = useState(null);
  const [legalSq, setLegalSq] = useState({});

  const loadPuzzleObj = (p) => {
    chessRef.current = new Chess(p.fen);
    setPuzzle(p);
    setFen(p.fen);
    setStepIdx(0);
    setStatus('playing');
    setShowHint(false);
    setSelectedSq(null);
    setLegalSq({});
  };

  const loadNextUnsolved = () => {
    if (!canUsePuzzles) {
      openProModal('puzzles');
      return;
    }
    const candidates = unsolvedPuzzles.filter((p) => p.id !== puzzle.id);
    const next = candidates[0] || unsolvedPuzzles[0] || ALL_PUZZLES[0];
    loadPuzzleObj(next);
  };

  const loadPuzzle = () => {
    if (!canUsePuzzles) {
      openProModal('puzzles');
      return;
    }
    loadPuzzleObj(puzzle);
  };

  const handlePlayerMove = (from, to) => {
    if (!canUsePuzzles) {
      openProModal('puzzles');
      return false;
    }
    if (status === 'solved') return false;
    const game = chessRef.current;

    try {
      const move = game.move({ from, to, promotion: 'q' });
      if (!move) return false;

      const expected = puzzle.solution[stepIdx];
      const isMateIn1Solved = puzzle.solution.length === 1 && puzzle.theme === 'Mate in 1' && game.isCheckmate();
      if (move.san === expected || isMateIn1Solved) {
        setFen(game.fen());
        setSelectedSq(null);
        setLegalSq({});
        soundEngine.move();

        const nextStep = stepIdx + 1;
        if (nextStep >= puzzle.solution.length) {
          setStatus('solved');
          soundEngine.gameOver(true);
          updatePuzzleStats(true, puzzle.id);
          consumePuzzle();
        } else {
          // Auto-play opponent's forced reply
          setTimeout(() => {
            const replySan = puzzle.solution[nextStep];
            if (replySan) {
              game.move(replySan);
              setFen(game.fen());
              setStepIdx(nextStep + 1);
              soundEngine.move();
            }
          }, 350);
        }
        return true;
      } else {
        // Wrong move — undo & notify
        game.undo();
        setStatus('failed');
        soundEngine.gameOver(false);
        updatePuzzleStats(false);
        return false;
      }
    } catch {
      return false;
    }
  };

  const onSquareClick = (square) => {
    if (status === 'solved') return;
    const game = chessRef.current;

    if (selectedSq && legalSq[square]) {
      handlePlayerMove(selectedSq, square);
      return;
    }

    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setSelectedSq(square);
      const moves = game.moves({ square, verbose: true });
      const highlights = { [square]: { backgroundColor: 'rgba(16, 185, 129, 0.35)' } };
      moves.forEach((m) => {
        highlights[m.to] = {
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.75) 22%, transparent 25%)',
        };
      });
      setLegalSq(highlights);
    } else {
      setSelectedSq(null);
      setLegalSq({});
    }
  };

  const customSquareStyles = useMemo(() => ({ ...legalSq }), [legalSq]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-4 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Puzzle Board */}
        <div className="lg:col-span-7 cm-card rounded-2xl p-4 sm:p-5 flex flex-col items-center">
          <div className="w-full max-w-[460px] flex items-center justify-between mb-3">
            <div>
              <span className="text-[11px] font-bold uppercase text-[#10B981]">{puzzle.theme}</span>
              <h2 className="text-lg font-bold text-white">{puzzle.title}</h2>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#0B0F14] border border-white/10 font-mono text-xs font-bold text-[#F59E0B]">
              ★ {puzzle.rating}
            </span>
          </div>

          <div className="w-full max-w-[460px] aspect-square rounded-xl overflow-hidden border border-white/10 shadow-2xl">
            <Chessboard
              id="puzzle-board"
              position={fen}
              onSquareClick={onSquareClick}
              onPieceDrop={(s, t) => handlePlayerMove(s, t)}
              customSquareStyles={customSquareStyles}
              customDarkSquareStyle={{ backgroundColor: '#162430' }}
              customLightSquareStyle={{ backgroundColor: '#243B4A' }}
            />
          </div>
        </div>

        {/* Right: Stats, Feedback, Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Puzzle Rating & Streak */}
          <div className="grid grid-cols-2 gap-3">
            <div className="cm-card rounded-2xl p-4">
              <div className="text-xs text-[#9CA3AF]">{t.puzzles.rating}</div>
              <div className="text-2xl font-extrabold font-mono text-[#10B981] mt-1 tabular-nums">
                {user.elo.puzzle}
              </div>
            </div>
            <div className="cm-card rounded-2xl p-4">
              <div className="text-xs text-[#9CA3AF]">{t.puzzles.streak}</div>
              <div className="text-2xl font-extrabold font-mono text-[#F59E0B] mt-1 flex items-center gap-1.5 tabular-nums">
                <Flame className="w-5 h-5" /> {user.puzzleStreak}
              </div>
            </div>
          </div>

          {/* Status Banner */}
          <div className="cm-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9CA3AF] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#10B981]" />
                {t.billing.dailyLeft}{' '}
                <strong className="text-white font-mono">
                  {isPro ? t.billing.unlimited : `${Math.max(0, 8 - dailyUsage.puzzles)} / 8`}
                </strong>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#9CA3AF]">
                {t.puzzles.puzzleOf} {solvedPuzzleIds.length + 1} {t.puzzles.of} {ALL_PUZZLES.length}
              </span>
              <span className="text-xs font-bold text-white">{t.puzzles.whiteToMove}</span>
            </div>

            {status === 'solved' && (
              <div className="p-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center gap-2 text-xs font-bold text-[#10B981]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {t.puzzles.solved}
              </div>
            )}

            {status === 'failed' && (
              <div className="p-3 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 flex items-center gap-2 text-xs font-bold text-[#EF4444]">
                <XCircle className="w-4 h-4 shrink-0" />
                {t.puzzles.failed}
              </div>
            )}

            {showHint && (
              <div className="p-3 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#F59E0B]">
                💡 {t.puzzles.hint}: {puzzle.hint}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setShowHint(true)}
                className="py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-[#F59E0B]/50 text-xs font-bold text-[#F59E0B] flex items-center justify-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4" /> {t.puzzles.hint}
              </button>
              <button
                onClick={loadPuzzle}
                className="py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-xs font-bold text-white flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> {t.puzzles.retry}
              </button>
            </div>

            <button
              onClick={loadNextUnsolved}
              className="w-full py-3 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-extrabold text-sm flex items-center justify-center gap-1.5 shadow-emeraldGlow"
            >
              {t.puzzles.next} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
