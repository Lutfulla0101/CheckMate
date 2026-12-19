import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { io } from 'socket.io-client';
import {
  Volume2,
  VolumeX,
  LogOut,
  Flag,
  Handshake,
  RotateCcw,
  Undo2,
  Settings,
  Send,
  Eye,
  Sparkles,
  Skull,
  Crown,
  Trophy,
  Cpu,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import EvalBar from '../components/EvalBar';
import { useApp } from '../context/AppContext';
import { getBestMove, getEvalInPawns, getMaterialSummary } from '../utils/chessAI';
import { soundEngine } from '../utils/sound';

const PIECE_UNICODE = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
};

const BOARD_THEMES = {
  emerald: { dark: '#162430', light: '#243B4A', name: 'Emerald Slate' },
  obsidian: { dark: '#181E29', light: '#2B3544', name: 'Deep Obsidian' },
  tournament: { dark: '#1B4332', light: '#D8F3DC', name: 'Tournament Green' },
};

function parseModeConfig(modeParam, royaleRound = 1) {
  const m = (modeParam || 'blitz-3-2').toLowerCase();
  if (m.includes('bullet') || (m.includes('royale') && royaleRound === 3)) {
    return { label: 'BULLET 1+0', seconds: 60, inc: 0, isChaos: false, isBoss: false, isRoyale: m.includes('royale') };
  }
  if (m.includes('royale')) {
    const secs = royaleRound === 1 ? 180 : 120;
    return { label: `CHESS ROYALE • R${royaleRound}`, seconds: secs, inc: 0, isChaos: false, isBoss: false, isRoyale: true };
  }
  if (m.includes('chaos')) {
    return { label: 'CHAOS BLITZ 3+0', seconds: 180, inc: 0, isChaos: true, isBoss: false, isRoyale: false };
  }
  if (m.includes('boss')) {
    return { label: 'BOSS-CHESS • TITAN', seconds: 300, inc: 2, isChaos: false, isBoss: true, isRoyale: false };
  }
  if (m.includes('classical') || m.includes('120')) {
    return { label: 'CLASSICAL 120+0', seconds: 7200, inc: 0, isChaos: false, isBoss: false, isRoyale: false };
  }
  if (m.includes('rapid-15')) {
    return { label: 'RAPID 15+10', seconds: 900, inc: 10, isChaos: false, isBoss: false, isRoyale: false };
  }
  if (m.includes('rapid')) {
    return { label: 'RAPID 10+0', seconds: 600, inc: 0, isChaos: false, isBoss: false, isRoyale: false };
  }
  if (m.includes('blitz-3-0')) {
    return { label: 'BLITZ 3+0', seconds: 180, inc: 0, isChaos: false, isBoss: false, isRoyale: false };
  }
  return { label: 'BLITZ 3+2', seconds: 180, inc: 2, isChaos: false, isBoss: false, isRoyale: false };
}

function formatClock(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function PlayPage() {
  const { mode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, t, soundEnabled, toggleSound, boardTheme, setBoardTheme, recordMatch } = useApp();

  const initialFenParam = searchParams.get('fen');
  const difficultyParam = searchParams.get('difficulty') || 'medium';
  const opponentParam = searchParams.get('opponent') || 'ai';
  const colorParam = searchParams.get('color') === 'b' ? 'b' : 'w';

  const [royaleRound, setRoyaleRound] = useState(1);
  const modeCfg = useMemo(() => parseModeConfig(mode, royaleRound), [mode, royaleRound]);

  const chessRef = useRef(new Chess(initialFenParam || undefined));
  const [fen, setFen] = useState(chessRef.current.fen());
  const [orientation, setOrientation] = useState(colorParam === 'b' ? 'black' : 'white');
  const [playerColor, setPlayerColor] = useState(colorParam);

  const [whiteTime, setWhiteTime] = useState(modeCfg.seconds);
  const [blackTime, setBlackTime] = useState(modeCfg.seconds);
  const [gameOver, setGameOver] = useState(null); // { result, reason, eloDelta, matchId }
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalSquares, setLegalSquares] = useState({});
  const [lastMove, setLastMove] = useState(null);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState(null);

  const [activeTab, setActiveTab] = useState('MOVES');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    { sender: 'System', text: `Match initialized (${modeCfg.label}). Good luck!` },
  ]);
  const [notes, setNotes] = useState('');
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Arcade special states
  const [chaosBanner, setChaosBanner] = useState(null);
  const [chaosRiskSquare, setChaosRiskSquare] = useState(null);
  const [bossHp, setBossHp] = useState(100);
  const [spectators] = useState(() => Math.floor(Math.random() * 48) + 12);

  // Optional Socket.io multiplayer state
  const socketRef = useRef(null);
  const [onlineRoom, setOnlineRoom] = useState(null);

  const opponentInfo = useMemo(() => {
    if (modeCfg.isBoss) return { name: 'Titan_Engine_Boss', elo: 2250, title: 'BOSS', flag: '🤖' };
    if (modeCfg.isRoyale) return { name: `Royale_R${royaleRound}_Bot`, elo: 1620 + royaleRound * 90, title: 'ARENA', flag: '🏆' };
    if (onlineRoom) return { name: onlineRoom.opponentName || 'Live_Challenger', elo: 1690, title: 'LIVE', flag: '🌐' };
    const diffElo = difficultyParam === 'hard' ? 2100 : difficultyParam === 'easy' ? 1150 : 1660;
    return { name: `CheckMate_AI (${difficultyParam})`, elo: diffElo, title: 'AI', flag: '⚡' };
  }, [modeCfg.isBoss, modeCfg.isRoyale, royaleRound, onlineRoom, difficultyParam]);

  // Reset game when mode or initialFen changes
  const resetGame = useCallback(
    (nextRound = 1) => {
      const cfg = parseModeConfig(mode, nextRound);
      chessRef.current = new Chess(initialFenParam || undefined);
      setFen(chessRef.current.fen());
      setWhiteTime(cfg.seconds);
      setBlackTime(cfg.seconds);
      setGameOver(null);
      setSelectedSquare(null);
      setLegalSquares({});
      setLastMove(null);
      setSelectedMoveIdx(null);
      setChaosBanner(null);
      setChaosRiskSquare(null);
      setBossHp(100);
      setMessages([{ sender: 'System', text: `New game started (${cfg.label}).` }]);
    },
    [mode, initialFenParam]
  );

  useEffect(() => {
    resetGame(royaleRound);
  }, [mode, initialFenParam]); // eslint-disable-line react-hooks/exhaustive-deps

  // Optional Socket.io connection if user selected online
  useEffect(() => {
    if (opponentParam !== 'online') return;
    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      timeout: 2000,
      reconnectionAttempts: 1,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('find_match', { username: user.username, elo: user.elo.blitz, mode: modeCfg.label });
      setMessages((m) => [...m, { sender: 'System', text: 'Connected to live matchmaking server...' }]);
    });

    socket.on('match_found', (data) => {
      setOnlineRoom(data);
      setPlayerColor(data.color || 'w');
      setOrientation(data.color === 'b' ? 'black' : 'white');
      setMessages((m) => [...m, { sender: 'System', text: `Matched vs ${data.opponentName}!` }]);
    });

    socket.on('opponent_move', ({ from, to, promotion }) => {
      const move = chessRef.current.move({ from, to, promotion: promotion || 'q' });
      if (move) {
        setFen(chessRef.current.fen());
        setLastMove({ from, to });
        soundEngine.move();
      }
    });

    socket.on('connect_error', () => {
      setMessages((m) => [
        ...m,
        { sender: 'System', text: 'Live server offline — switched to Smart Chess AI seamlessly.' },
      ]);
      socket.disconnect();
    });

    return () => {
      socket.disconnect();
    };
  }, [opponentParam, user.username, user.elo.blitz, modeCfg.label]);

  const finishGame = useCallback(
    (result, reason) => {
      if (gameOver) return;
      const pgn = chessRef.current.pgn() || '1. e4';
      const movesCount = Math.ceil(chessRef.current.history().length / 2);
      const { matchId, eloDelta } = recordMatch({
        opponent: opponentInfo.name,
        opponentElo: opponentInfo.elo,
        mode: modeCfg.label,
        result,
        pgn,
        movesCount,
        playerColor,
        isArcade: modeCfg.isChaos || modeCfg.isBoss || modeCfg.isRoyale,
      });
      soundEngine.gameOver(result === 'Win');
      setGameOver({ result, reason, eloDelta, matchId });
    },
    [gameOver, recordMatch, opponentInfo, modeCfg, playerColor]
  );

  // Digital Countdown Clocks
  useEffect(() => {
    if (gameOver) return;
    const iv = setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === 'w') {
        setWhiteTime((t) => {
          if (t <= 1) {
            finishGame(playerColor === 'w' ? 'Loss' : 'Win', 'White ran out of time');
            return 0;
          }
          return t - 1;
        });
      } else {
        setBlackTime((t) => {
          if (t <= 1) {
            finishGame(playerColor === 'b' ? 'Loss' : 'Win', 'Black ran out of time');
            return 0;
          }
          return t - 1;
        });
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [gameOver, playerColor, finishGame]);

  // Chaos Blitz Modifier Trigger every 3 full moves
  const triggerChaosModifier = useCallback((moveCount) => {
    if (!modeCfg.isChaos || moveCount === 0 || moveCount % 6 !== 0) return;
    const events = [
      {
        title: '⚡ TIME SURGE (+15s)',
        desc: 'Both clocks receive +15 seconds!',
        apply: () => {
          setWhiteTime((t) => t + 15);
          setBlackTime((t) => t + 15);
        },
      },
      {
        title: '🔥 DOUBLE-RISK SQUARE',
        desc: 'Center square e5/d4 highlighted for tactical control!',
        apply: () => {
          const squares = ['e4', 'd4', 'e5', 'd5', 'f5', 'c4'];
          setChaosRiskSquare(squares[Math.floor(Math.random() * squares.length)]);
        },
      },
      {
        title: '👑 PROMOTION BOOST',
        desc: 'Pawn pushes gain extra initiative this turn!',
        apply: () => setChaosRiskSquare(null),
      },
    ];
    const picked = events[Math.floor(Math.random() * events.length)];
    picked.apply();
    setChaosBanner(picked);
    soundEngine.notify();
    setTimeout(() => setChaosBanner(null), 4000);
  }, [modeCfg.isChaos]);

  const handleAfterMove = useCallback(
    (moveObj) => {
      const game = chessRef.current;
      setFen(game.fen());
      setLastMove({ from: moveObj.from, to: moveObj.to });
      setSelectedSquare(null);
      setLegalSquares({});

      // Increment
      if (modeCfg.inc > 0) {
        if (moveObj.color === 'w') setWhiteTime((t) => t + modeCfg.inc);
        else setBlackTime((t) => t + modeCfg.inc);
      }

      // Boss HP damage if player captures
      if (modeCfg.isBoss && moveObj.color === playerColor && moveObj.captured) {
        const dmgMap = { p: 8, n: 18, b: 18, r: 28, q: 45 };
        const dmg = dmgMap[moveObj.captured] || 10;
        setBossHp((hp) => Math.max(5, hp - dmg));
      }

      // Sound
      if (game.inCheck()) soundEngine.check();
      else if (moveObj.captured) soundEngine.capture();
      else if (moveObj.san?.includes('O-O')) soundEngine.castle();
      else soundEngine.move();

      triggerChaosModifier(game.history().length);

      // Check Game Over
      if (game.isCheckmate()) {
        const winnerColor = game.turn() === 'w' ? 'b' : 'w';
        if (modeCfg.isBoss && winnerColor === playerColor) setBossHp(0);
        finishGame(winnerColor === playerColor ? 'Win' : 'Loss', 'Checkmate');
      } else if (game.isStalemate()) {
        finishGame('Draw', 'Stalemate');
      } else if (game.isThreefoldRepetition()) {
        finishGame('Draw', 'Threefold Repetition');
      } else if (game.isInsufficientMaterial()) {
        finishGame('Draw', 'Insufficient Material');
      } else if (game.isDraw()) {
        finishGame('Draw', '50-move Draw');
      }
    },
    [modeCfg.inc, modeCfg.isBoss, playerColor, triggerChaosModifier, finishGame]
  );

  // Trigger AI response when it's AI's turn
  useEffect(() => {
    if (gameOver || onlineRoom) return;
    const game = chessRef.current;
    if (game.turn() === playerColor || game.isGameOver()) return;

    const timer = setTimeout(() => {
      const aiDiff = modeCfg.isBoss ? 'boss' : difficultyParam;
      const best = getBestMove(game.fen(), aiDiff);
      if (best) {
        const moved = game.move(best);
        if (moved) handleAfterMove(moved);
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [fen, gameOver, onlineRoom, playerColor, modeCfg.isBoss, difficultyParam, handleAfterMove]);

  const tryMove = (from, to) => {
    if (gameOver) return false;
    const game = chessRef.current;
    if (!onlineRoom && game.turn() !== playerColor) return false;
    if (onlineRoom && game.turn() !== playerColor) return false;

    try {
      const move = game.move({ from, to, promotion: 'q' });
      if (!move) return false;
      handleAfterMove(move);
      if (onlineRoom && socketRef.current) {
        socketRef.current.emit('make_move', { roomId: onlineRoom.roomId, from, to, promotion: 'q' });
      }
      return true;
    } catch {
      return false;
    }
  };

  const onSquareClick = (square) => {
    if (gameOver) return;
    const game = chessRef.current;
    if (game.turn() !== playerColor) return;

    if (selectedSquare && legalSquares[square]) {
      const ok = tryMove(selectedSquare, square);
      if (ok) return;
    }

    const piece = game.get(square);
    if (piece && piece.color === playerColor) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      const highlights = {};
      highlights[square] = { backgroundColor: 'rgba(16, 185, 129, 0.35)' };
      moves.forEach((m) => {
        highlights[m.to] = {
          background: m.captured
            ? 'radial-gradient(circle, transparent 60%, rgba(16, 185, 129, 0.75) 65%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.75) 22%, transparent 25%)',
          borderRadius: '50%',
        };
      });
      setLegalSquares(highlights);
    } else {
      setSelectedSquare(null);
      setLegalSquares({});
    }
  };

  const onPieceDrop = (sourceSquare, targetSquare) => {
    return tryMove(sourceSquare, targetSquare);
  };

  // Custom square styles (last move, check king, legal dots, chaos square)
  const customSquareStyles = useMemo(() => {
    const styles = { ...legalSquares };
    if (lastMove) {
      styles[lastMove.from] = { ...styles[lastMove.from], backgroundColor: 'rgba(16, 185, 129, 0.22)' };
      styles[lastMove.to] = { ...styles[lastMove.to], backgroundColor: 'rgba(16, 185, 129, 0.32)' };
    }
    if (chaosRiskSquare) {
      styles[chaosRiskSquare] = {
        ...styles[chaosRiskSquare],
        boxShadow: 'inset 0 0 0 3px #F59E0B',
      };
    }
    const game = chessRef.current;
    if (game.inCheck()) {
      const board = game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.type === 'k' && p.color === game.turn()) {
            const sq = `${'abcdefgh'[c]}${8 - r}`;
            styles[sq] = { ...styles[sq], backgroundColor: 'rgba(239, 68, 68, 0.6)' };
          }
        }
      }
    }
    return styles;
  }, [legalSquares, lastMove, chaosRiskSquare, fen]); // eslint-disable-line react-hooks/exhaustive-deps

  const evalScore = useMemo(() => getEvalInPawns(fen), [fen]);
  const material = useMemo(() => getMaterialSummary(fen), [fen]);
  const history = chessRef.current.history();
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({ num: Math.floor(i / 2) + 1, w: history[i], b: history[i + 1] || '' });
    }
    return pairs;
  }, [history]);

  const handleDrawOffer = () => {
    if (gameOver) return;
    if (Math.abs(evalScore) < 1.5) {
      setMessages((m) => [...m, { sender: 'System', text: 'Draw offer accepted by opponent.' }]);
      finishGame('Draw', 'Agreement');
    } else {
      setMessages((m) => [...m, { sender: opponentInfo.name, text: 'Draw declined — let us play on!' }]);
    }
  };

  const handleUndo = () => {
    if (gameOver || onlineRoom) return;
    const game = chessRef.current;
    if (game.history().length >= 2) {
      game.undo();
      game.undo();
      setFen(game.fen());
      setLastMove(null);
      setSelectedSquare(null);
      setLegalSquares({});
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages((m) => [...m, { sender: user.username, text: chatInput.trim() }]);
    setChatInput('');
  };

  const themeColors = BOARD_THEMES[boardTheme] || BOARD_THEMES.emerald;
  const topIsOpponent = orientation === (playerColor === 'w' ? 'white' : 'black');

  const renderPlayerBar = (isOpponent) => {
    const isWhiteSide = isOpponent ? playerColor === 'b' : playerColor === 'w';
    const clock = isWhiteSide ? whiteTime : blackTime;
    const isTurn = !gameOver && chessRef.current.turn() === (isWhiteSide ? 'w' : 'b');
    const captured = isWhiteSide ? material.capturedByWhite : material.capturedByBlack;
    const diff = isWhiteSide ? material.whiteDiff : material.blackDiff;

    return (
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#111822] border border-white/[0.08]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#0B0F14] border border-white/10 flex items-center justify-center text-sm shrink-0">
            {isOpponent ? opponentInfo.flag : '🇺🇿'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {isOpponent ? opponentInfo.name : user.username}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">
                {isOpponent ? opponentInfo.title : user.title}
              </span>
              <span className="text-xs font-mono text-[#9CA3AF]">
                ({isOpponent ? opponentInfo.elo : user.elo.blitz})
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-[#9CA3AF] h-4">
              {captured.map((p, idx) => (
                <span key={idx}>{PIECE_UNICODE[p]}</span>
              ))}
              {diff > 0 && <span className="text-[11px] font-mono font-bold text-[#10B981]">+{diff}</span>}
            </div>
          </div>
        </div>

        <div
          className={`px-3 py-1.5 rounded-xl font-mono text-base sm:text-lg font-extrabold tabular-nums border transition-colors ${
            isTurn
              ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
              : 'bg-[#0B0F14] border-white/10 text-[#9CA3AF]'
          }`}
        >
          {formatClock(clock)}
        </div>
      </div>
    );
  };

  return (
    <AppShell collapsedSidebar hideTopBar>
      <div className="min-h-screen flex flex-col bg-[#0B0F14]">
        {/* Top Live Status Bar */}
        <header className="min-h-14 py-2 px-3 sm:px-6 border-b border-white/[0.08] bg-[#0E131B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[10px] sm:text-[11px] font-bold text-[#10B981] truncate">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse shrink-0" />
              <span className="truncate">{t.play.liveMatch} • {modeCfg.label}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#9CA3AF]">
              <Eye className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{spectators}</span> {t.play.watching}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleSound}
              className="p-2 rounded-xl bg-[#111822] border border-white/10 text-[#9CA3AF] hover:text-white"
              title="Toggle Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#10B981]" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                if (!gameOver && history.length > 0) setLeaveConfirmOpen(true);
                else navigate('/dashboard');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111822] border border-white/10 hover:border-[#EF4444]/50 text-xs font-semibold text-[#9CA3AF] hover:text-[#EF4444] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> {t.play.leaveGame}
            </button>
          </div>
        </header>

        {/* Boss HP Bar or Chaos Banner */}
        {modeCfg.isBoss && (
          <div className="max-w-5xl mx-auto w-full px-4 pt-3">
            <div className="p-3 rounded-xl bg-[#111822] border border-[#EF4444]/30 flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#EF4444] shrink-0">
                <Skull className="w-4 h-4" /> BOSS TITAN HP
              </div>
              <div className="flex-1 h-3 rounded-full bg-[#0B0F14] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B] transition-all duration-300"
                  style={{ width: `${bossHp}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold text-white tabular-nums">{bossHp}/100</span>
            </div>
          </div>
        )}

        {chaosBanner && (
          <div className="max-w-5xl mx-auto w-full px-4 pt-3">
            <div className="p-3 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B] flex items-center justify-between text-xs animate-pulse">
              <div className="flex items-center gap-2 font-bold text-[#F59E0B]">
                <Sparkles className="w-4 h-4" /> {chaosBanner.title}
              </div>
              <span className="text-white">{chaosBanner.desc}</span>
            </div>
          </div>
        )}

        {/* Main Play Area */}
        <div className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-5 grid lg:grid-cols-12 gap-5 items-start">
          {/* Center Board Column */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-2.5">
            {renderPlayerBar(topIsOpponent)}

            <div className="flex gap-2 sm:gap-2.5 items-stretch justify-center">
              <div className="h-[calc(100vw-60px)] max-h-[520px] sm:h-[460px] lg:h-[520px]">
                <EvalBar evalScore={evalScore} flipped={orientation === 'black'} />
              </div>

              <div className="w-[calc(100vw-60px)] max-w-[520px] sm:w-[460px] lg:w-[520px] aspect-square rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                <Chessboard
                  id="live-play-board"
                  position={fen}
                  boardOrientation={orientation}
                  onSquareClick={onSquareClick}
                  onPieceDrop={onPieceDrop}
                  customSquareStyles={customSquareStyles}
                  customDarkSquareStyle={{ backgroundColor: themeColors.dark }}
                  customLightSquareStyle={{ backgroundColor: themeColors.light }}
                  animationDuration={180}
                />
              </div>
            </div>

            {renderPlayerBar(!topIsOpponent)}
          </div>

          {/* Right Panel: Tabs + Controls */}
          <div className="lg:col-span-5 xl:col-span-4 cm-card rounded-2xl flex flex-col h-[380px] sm:h-[480px] lg:h-[600px] overflow-hidden">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-white/[0.08] bg-[#0E131B]">
              {['MOVES', 'CHAT', 'ANALYSIS', 'NOTES'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-3 text-[11px] font-bold tracking-wider transition-colors border-b-2 ${
                    activeTab === tab
                      ? 'text-[#10B981] border-[#10B981] bg-[#10B981]/5'
                      : 'text-[#9CA3AF] border-transparent hover:text-white'
                  }`}
                >
                  {t.play.tabs[tab] || tab}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === 'MOVES' && (
                <div className="space-y-1 font-mono text-xs">
                  {movePairs.length === 0 ? (
                    <div className="text-center text-[#9CA3AF] py-12">{t.play.firstMove}</div>
                  ) : (
                    movePairs.map((pair, idx) => (
                      <div
                        key={pair.num}
                        className="grid grid-cols-12 items-center py-1 px-2 rounded-lg hover:bg-white/[0.03]"
                      >
                        <span className="col-span-2 text-[#6B7280]">{pair.num}.</span>
                        <button
                          onClick={() => setSelectedMoveIdx(idx * 2)}
                          className={`col-span-5 text-left px-1.5 py-0.5 rounded ${
                            selectedMoveIdx === idx * 2
                              ? 'bg-[#10B981]/20 text-[#10B981] font-bold'
                              : 'text-white'
                          }`}
                        >
                          {pair.w}
                        </button>
                        <button
                          onClick={() => pair.b && setSelectedMoveIdx(idx * 2 + 1)}
                          className={`col-span-5 text-left px-1.5 py-0.5 rounded ${
                            selectedMoveIdx === idx * 2 + 1
                              ? 'bg-[#10B981]/20 text-[#10B981] font-bold'
                              : 'text-[#9CA3AF]'
                          }`}
                        >
                          {pair.b}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'CHAT' && (
                <div className="flex flex-col h-full justify-between gap-3">
                  <div className="space-y-2.5 overflow-y-auto pr-1">
                    {messages.map((m, i) => (
                      <div key={i} className="text-xs">
                        <span
                          className={`font-bold ${
                            m.sender === 'System' ? 'text-[#F59E0B]' : 'text-[#10B981]'
                          }`}
                        >
                          {m.sender}:{' '}
                        </span>
                        <span className="text-[#E5E7EB]">{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Send message..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[#0B0F14] border border-white/10 text-xs text-white focus:outline-none focus:border-[#10B981]"
                    />
                    <button
                      type="submit"
                      className="p-2 rounded-xl bg-[#10B981] text-[#0B0F14] hover:bg-[#0ea572]"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'ANALYSIS' && (
                <div className="space-y-4 text-xs">
                  <div className="p-3 rounded-xl bg-[#0B0F14] border border-white/[0.06]">
                    <div className="text-[#9CA3AF] mb-1">Live Evaluation</div>
                    <div className="text-2xl font-extrabold font-mono text-[#10B981]">
                      {evalScore > 0 ? `+${evalScore.toFixed(2)}` : evalScore.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B0F14] border border-white/[0.06] space-y-2">
                    <div className="text-[#9CA3AF]">Material Balance</div>
                    <div className="flex justify-between">
                      <span>White advantage:</span>
                      <span className="font-mono font-bold text-white">
                        {material.whiteDiff > 0 ? `+${material.whiteDiff}` : material.whiteDiff}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Moves played:</span>
                      <span className="font-mono font-bold text-white">{history.length}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'NOTES' && (
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write personal opening ideas or tactical notes for this game..."
                  className="w-full h-full resize-none rounded-xl bg-[#0B0F14] border border-white/10 p-3 text-xs text-white focus:outline-none focus:border-[#10B981]"
                />
              )}
            </div>

            {/* Bottom Controls */}
            <div className="p-3 border-t border-white/[0.08] bg-[#0E131B] grid grid-cols-5 gap-2">
              <button
                onClick={handleDrawOffer}
                disabled={Boolean(gameOver)}
                className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-white/25 text-[10px] font-semibold text-[#9CA3AF] hover:text-white disabled:opacity-40"
              >
                <Handshake className="w-4 h-4" /> {t.play.controls.draw}
              </button>
              <button
                onClick={() => finishGame('Loss', 'Resignation')}
                disabled={Boolean(gameOver)}
                className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-[#EF4444]/50 text-[10px] font-semibold text-[#9CA3AF] hover:text-[#EF4444] disabled:opacity-40"
              >
                <Flag className="w-4 h-4" /> {t.play.controls.resign}
              </button>
              <button
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-white/25 text-[10px] font-semibold text-[#9CA3AF] hover:text-white"
              >
                <RotateCcw className="w-4 h-4" /> {t.play.controls.flip}
              </button>
              <button
                onClick={handleUndo}
                disabled={Boolean(gameOver) || Boolean(onlineRoom)}
                className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-white/25 text-[10px] font-semibold text-[#9CA3AF] hover:text-white disabled:opacity-40"
              >
                <Undo2 className="w-4 h-4" /> {t.play.controls.undo}
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#111822] border border-white/10 hover:border-white/25 text-[10px] font-semibold text-[#9CA3AF] hover:text-white"
              >
                <Settings className="w-4 h-4" /> {t.play.controls.theme}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Confirmation Modal */}
      {leaveConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#111822] border border-white/10 p-5 space-y-4">
            <h3 className="text-base font-bold text-white">Leave Active Match?</h3>
            <p className="text-xs text-[#9CA3AF]">
              Leaving now will forfeit the match and update your ELO rating.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setLeaveConfirmOpen(false)}
                className="flex-1 py-2 rounded-xl bg-[#0B0F14] border border-white/10 text-xs font-semibold text-white"
              >
                Stay
              </button>
              <button
                onClick={() => {
                  finishGame('Loss', 'Abandoned');
                  navigate('/dashboard');
                }}
                className="flex-1 py-2 rounded-xl bg-[#EF4444] text-white text-xs font-bold"
              >
                Leave & Resign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Board Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#111822] border border-white/10 p-5 space-y-4">
            <h3 className="text-base font-bold text-white">Board & Audio Settings</h3>
            <div className="space-y-2">
              {Object.entries(BOARD_THEMES).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => setBoardTheme(key)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-semibold ${
                    boardTheme === key
                      ? 'border-[#10B981] bg-[#10B981]/10 text-[#10B981]'
                      : 'border-white/10 bg-[#0B0F14] text-white'
                  }`}
                >
                  <span>{val.name}</span>
                  <div className="flex gap-1">
                    <span className="w-4 h-4 rounded" style={{ backgroundColor: val.light }} />
                    <span className="w-4 h-4 rounded" style={{ backgroundColor: val.dark }} />
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setSettingsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#0B0F14] font-bold text-xs"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#111822] border border-white/10 p-6 text-center space-y-4 shadow-2xl">
            <div
              className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
                gameOver.result === 'Win'
                  ? 'bg-[#10B981]/20 text-[#10B981]'
                  : gameOver.result === 'Loss'
                  ? 'bg-[#EF4444]/20 text-[#EF4444]'
                  : 'bg-white/10 text-[#9CA3AF]'
              }`}
            >
              {gameOver.result === 'Win' ? <Trophy className="w-7 h-7" /> : <Crown className="w-7 h-7" />}
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-white">
                {gameOver.result === 'Win'
                  ? t.play.victory
                  : gameOver.result === 'Loss'
                  ? t.play.defeat
                  : t.play.draw}
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-1">{t.play.by} {gameOver.reason}</p>
            </div>

            <div className="p-3 rounded-xl bg-[#0B0F14] border border-white/10 inline-flex items-center gap-3">
              <span className="text-xs text-[#9CA3AF]">{t.play.eloChange}</span>
              <span
                className={`font-mono text-base font-extrabold ${
                  gameOver.eloDelta >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {gameOver.eloDelta >= 0 ? `+${gameOver.eloDelta}` : gameOver.eloDelta}
              </span>
            </div>

            {modeCfg.isRoyale && gameOver.result === 'Win' && royaleRound < 3 && (
              <button
                onClick={() => {
                  const next = royaleRound + 1;
                  setRoyaleRound(next);
                  resetGame(next);
                }}
                className="w-full py-3 rounded-xl bg-[#F59E0B] text-[#0B0F14] font-extrabold text-sm"
              >
                Advance to Round {royaleRound + 1} →
              </button>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => resetGame(royaleRound)}
                className="py-2.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs sm:text-sm"
              >
                {t.play.rematch}
              </button>
              <button
                onClick={() => navigate('/play/blitz-3-2')}
                className="py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 hover:border-white/25 text-white font-bold text-xs sm:text-sm"
              >
                {t.play.newOpponent}
              </button>
            </div>

            <button
              onClick={() => navigate(`/analysis/${gameOver.matchId}`)}
              className="w-full py-2.5 rounded-xl bg-[#16202E] border border-[#10B981]/30 hover:border-[#10B981] text-[#10B981] font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <Cpu className="w-4 h-4" /> {t.play.aiReview}
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
