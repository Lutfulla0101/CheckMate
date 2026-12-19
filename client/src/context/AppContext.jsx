import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_ELO_HISTORY,
} from '../data/seedData';
import { TRANSLATIONS } from '../i18n/translations';
import { soundEngine } from '../utils/sound';

const AppContext = createContext(null);

const STORAGE_KEY = 'checkmate_platform_state_v2';
const ACCOUNTS_KEY = 'checkmate_accounts_v1';
const FRIENDS_KEY = 'checkmate_friend_relations_v1';

function loadFriendRequests() {
  try {
    const raw = localStorage.getItem(FRIENDS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFriendRequests(list) {
  try {
    localStorage.setItem(FRIENDS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getFreshDailyUsage(existing) {
  const today = getTodayStr();
  if (existing && existing.date === today) {
    return existing;
  }
  return {
    date: today,
    chess3d: 0,
    puzzles: 0,
    analysis: 0,
    unlockedChess3d: false,
    unlockedPuzzles: false,
    unlockedAnalysis: false,
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lang: parsed.lang || 'uz',
        isAuthenticated: Boolean(parsed.isAuthenticated),
        isPro: Boolean(parsed.isPro && (!parsed.proExpiresAt || Date.now() < parsed.proExpiresAt)),
        proExpiresAt: parsed.proExpiresAt || null,
        dailyUsage: getFreshDailyUsage(parsed.dailyUsage),
        user: { ...DEFAULT_USER_PROFILE, ...(parsed.user || {}) },
        eloHistory: parsed.eloHistory?.length ? parsed.eloHistory : INITIAL_ELO_HISTORY,
        matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        solvedPuzzleIds: Array.isArray(parsed.solvedPuzzleIds) ? parsed.solvedPuzzleIds : [],
        soundEnabled: parsed.soundEnabled !== undefined ? parsed.soundEnabled : true,
        boardTheme: parsed.boardTheme || 'emerald',
        searchQuery: '',
        notifications: parsed.notifications || [
          {
            id: 'n1',
            title: 'CheckMate • 100 ELO Start',
            body: 'Play 1v1 matches to climb the rankings!',
            time: 'Just now',
            unread: true,
          },
        ],
      };
    }
  } catch {
    // ignore
  }
  return {
    lang: 'uz',
    isAuthenticated: false,
    isPro: false,
    proExpiresAt: null,
    dailyUsage: getFreshDailyUsage(null),
    user: DEFAULT_USER_PROFILE,
    eloHistory: INITIAL_ELO_HISTORY,
    matches: [],
    solvedPuzzleIds: [],
    soundEnabled: true,
    boardTheme: 'emerald',
    searchQuery: '',
    notifications: [
      {
        id: 'n1',
        title: 'CheckMate • 100 ELO Start',
        body: 'Play 1v1 matches to climb the rankings!',
        time: 'Just now',
        unread: true,
      },
    ],
  };
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [customGameModalOpen, setCustomGameModalOpen] = useState(false);
  const [proModalState, setProModalState] = useState({ open: false, reason: null });
  const [friendRequests, setFriendRequests] = useState(loadFriendRequests);

  useEffect(() => {
    saveFriendRequests(friendRequests);
  }, [friendRequests]);

  const sendFriendRequest = useCallback(
    (targetUsername) => {
      const clean = (targetUsername || '').trim();
      if (!clean || clean.toLowerCase() === state.user.username.toLowerCase()) return;
      setFriendRequests((prev) => {
        const exists = prev.some(
          (r) =>
            (r.from.toLowerCase() === state.user.username.toLowerCase() &&
              r.to.toLowerCase() === clean.toLowerCase()) ||
            (r.to.toLowerCase() === state.user.username.toLowerCase() &&
              r.from.toLowerCase() === clean.toLowerCase())
        );
        if (exists) return prev;
        return [
          ...prev,
          {
            id: `fr_${Date.now()}`,
            from: state.user.username,
            to: clean,
            status: 'pending',
            createdAt: Date.now(),
          },
        ];
      });
      soundEngine.notify();
    },
    [state.user.username]
  );

  const acceptFriendRequest = useCallback((requestId) => {
    setFriendRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'accepted' } : r))
    );
    soundEngine.notify();
  }, []);

  const declineFriendRequest = useCallback((requestId) => {
    setFriendRequests((prev) => prev.filter((r) => r.id !== requestId));
  }, []);

  const getAllRegisteredUsers = useCallback(() => {
    return loadAccounts().map((a) => ({
      username: a.username,
      elo: a.user?.elo?.rapid ?? 100,
    }));
  }, []);

  const t = TRANSLATIONS[state.lang] || TRANSLATIONS.uz;

  useEffect(() => {
    soundEngine.setEnabled(state.soundEnabled);
  }, [state.soundEnabled]);

  // Automatically disable PRO after exactly 30 days
  useEffect(() => {
    if (!state.isPro || !state.proExpiresAt) return;
    if (Date.now() >= state.proExpiresAt) {
      setState((prev) => ({ ...prev, isPro: false, proExpiresAt: null }));
      return;
    }
    const checkIv = setInterval(() => {
      if (Date.now() >= state.proExpiresAt) {
        setState((prev) => ({ ...prev, isPro: false, proExpiresAt: null }));
      }
    }, 60 * 1000);
    return () => clearInterval(checkIv);
  }, [state.isPro, state.proExpiresAt]);

  // Persist active state and sync to saved account record if authenticated
  useEffect(() => {
    try {
      const toSave = {
        lang: state.lang,
        isAuthenticated: state.isAuthenticated,
        isPro: state.isPro,
        proExpiresAt: state.proExpiresAt,
        dailyUsage: getFreshDailyUsage(state.dailyUsage),
        user: state.user,
        eloHistory: state.eloHistory,
        matches: state.matches,
        solvedPuzzleIds: state.solvedPuzzleIds,
        soundEnabled: state.soundEnabled,
        boardTheme: state.boardTheme,
        notifications: state.notifications,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));

      if (state.isAuthenticated && state.user?.username) {
        const accounts = loadAccounts();
        const idx = accounts.findIndex(
          (a) => a.username.toLowerCase() === state.user.username.toLowerCase()
        );
        if (idx !== -1) {
          accounts[idx] = {
            ...accounts[idx],
            user: state.user,
            eloHistory: state.eloHistory,
            matches: state.matches,
          };
          saveAccounts(accounts);
        }
      }
    } catch {
      // ignore
    }
  }, [
    state.lang,
    state.isAuthenticated,
    state.isPro,
    state.dailyUsage,
    state.user,
    state.eloHistory,
    state.matches,
    state.solvedPuzzleIds,
    state.soundEnabled,
    state.boardTheme,
    state.notifications,
  ]);

  const setLang = useCallback((lang) => {
    setState((prev) => ({ ...prev, lang }));
  }, []);

  const registerAccount = useCallback(({ username, email, password }) => {
    const cleanUser = username.trim();
    const accounts = loadAccounts();
    const exists = accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase());
    if (exists) {
      return { ok: false, errorKey: 'userExists' };
    }

    const newUser = {
      ...DEFAULT_USER_PROFILE,
      id: `usr_${Date.now()}`,
      username: cleanUser,
      email: email.trim(),
      avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(cleanUser)}&backgroundColor=10b981`,
      elo: { rapid: 100, blitz: 100, bullet: 100, puzzle: 100 },
      peakElo: 100,
      wins: 0,
      losses: 0,
      draws: 0,
      smCoins: 100,
      arcadeWins: 0,
      puzzleStreak: 0,
    };

    const newAccount = {
      username: cleanUser,
      email: email.trim(),
      password,
      user: newUser,
      eloHistory: [{ date: 'Start', rapid: 100, blitz: 100 }],
      matches: [],
    };

    saveAccounts([...accounts, newAccount]);
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: newUser,
      eloHistory: newAccount.eloHistory,
      matches: [],
    }));
    soundEngine.notify();
    return { ok: true };
  }, []);

  const loginAccount = useCallback(({ username, password }) => {
    const cleanUser = username.trim();
    const accounts = loadAccounts();
    const found = accounts.find(
      (a) => a.username.toLowerCase() === cleanUser.toLowerCase() && a.password === password
    );

    if (!found) {
      return { ok: false, errorKey: 'invalidCreds' };
    }

    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: found.user,
      eloHistory: found.eloHistory?.length ? found.eloHistory : INITIAL_ELO_HISTORY,
      matches: Array.isArray(found.matches) ? found.matches : [],
    }));
    soundEngine.notify();
    return { ok: true };
  }, []);

  const logoutAccount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: DEFAULT_USER_PROFILE,
      eloHistory: INITIAL_ELO_HISTORY,
      matches: [],
    }));
  }, []);

  const recordMatch = useCallback(
    ({ opponent, opponentElo, mode, result, pgn, movesCount, playerColor = 'w', isArcade = false }) => {
      const ratingKey = mode.toLowerCase().includes('bullet')
        ? 'bullet'
        : mode.toLowerCase().includes('rapid')
        ? 'rapid'
        : 'blitz';

      const eloDelta =
        result === 'Win' ? Math.floor(Math.random() * 8) + 12 : result === 'Loss' ? -(Math.floor(Math.random() * 5) + 5) : 2;

      const matchId = `gm_${Date.now()}`;
      const accuracy = Number((78 + Math.random() * 17).toFixed(1));

      setState((prev) => {
        const currentRating = prev.user.elo[ratingKey] ?? 100;
        const nextRating = Math.max(100, currentRating + eloDelta);
        const nextPeak = Math.max(prev.user.peakElo, nextRating);

        const nextArcadeWins = isArcade && result === 'Win' ? prev.user.arcadeWins + 1 : prev.user.arcadeWins;
        const questBonus = isArcade && result === 'Win' && nextArcadeWins === 3 ? 150 : 0;
        const winCoins = result === 'Win' ? 35 + questBonus : 10;

        const updatedUser = {
          ...prev.user,
          elo: {
            ...prev.user.elo,
            [ratingKey]: nextRating,
          },
          peakElo: nextPeak,
          wins: result === 'Win' ? prev.user.wins + 1 : prev.user.wins,
          losses: result === 'Loss' ? prev.user.losses + 1 : prev.user.losses,
          draws: result === 'Draw' ? prev.user.draws + 1 : prev.user.draws,
          smCoins: prev.user.smCoins + winCoins,
          arcadeWins: nextArcadeWins,
        };

        const newMatch = {
          id: matchId,
          opponent,
          opponentElo,
          mode,
          result,
          eloDelta,
          moves: movesCount || 1,
          accuracy,
          date: 'Just now',
          playerColor,
          pgn,
        };

        const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const nextHistory = [
          ...prev.eloHistory.slice(-11),
          {
            date: todayLabel,
            rapid: updatedUser.elo.rapid,
            blitz: updatedUser.elo.blitz,
          },
        ];

        return {
          ...prev,
          user: updatedUser,
          matches: [newMatch, ...prev.matches].slice(0, 30),
          eloHistory: nextHistory,
        };
      });

      return { matchId, eloDelta };
    },
    []
  );

  const updatePuzzleStats = useCallback((solved, puzzleId = null) => {
    setState((prev) => {
      const alreadySolved = puzzleId && prev.solvedPuzzleIds.includes(puzzleId);
      const nextSolvedIds =
        solved && puzzleId && !alreadySolved
          ? [...prev.solvedPuzzleIds, puzzleId]
          : prev.solvedPuzzleIds;
      const delta = solved ? (alreadySolved ? 0 : 2) : -2;
      const nextPuzzleElo = Math.max(100, (prev.user.elo.puzzle ?? 100) + delta);
      const nextRapidElo = solved ? (prev.user.elo.rapid ?? 100) + delta : (prev.user.elo.rapid ?? 100);
      return {
        ...prev,
        solvedPuzzleIds: nextSolvedIds,
        user: {
          ...prev.user,
          elo: {
            ...prev.user.elo,
            puzzle: nextPuzzleElo,
            rapid: nextRapidElo,
          },
          peakElo: Math.max(prev.user.peakElo ?? 100, nextRapidElo),
          puzzleStreak: solved ? prev.user.puzzleStreak + 1 : 0,
        },
      };
    });
  }, []);

  const updateUserProfile = useCallback((updates) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        ...updates,
      },
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const setBoardTheme = useCallback((boardTheme) => {
    setState((prev) => ({ ...prev, boardTheme }));
  }, []);

  const setSearchQuery = useCallback((searchQuery) => {
    setState((prev) => ({ ...prev, searchQuery }));
  }, []);

  const markNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(loadInitialState());
  }, []);

  const openProModal = useCallback((reason = null) => {
    setProModalState({ open: true, reason });
  }, []);

  const closeProModal = useCallback(() => {
    setProModalState({ open: false, reason: null });
  }, []);

  const activateProSubscription = useCallback(() => {
    const oneMonthLater = Date.now() + 30 * 24 * 60 * 60 * 1000;
    setState((prev) => ({ ...prev, isPro: true, proExpiresAt: oneMonthLater }));
    soundEngine.notify();
    setProModalState({ open: false, reason: null });
  }, []);

  const unlockFeatureToday = useCallback((feature) => {
    setState((prev) => {
      const fresh = getFreshDailyUsage(prev.dailyUsage);
      const key =
        feature === 'chess3d'
          ? 'unlockedChess3d'
          : feature === 'puzzles'
          ? 'unlockedPuzzles'
          : 'unlockedAnalysis';
      return {
        ...prev,
        dailyUsage: { ...fresh, [key]: true },
      };
    });
    soundEngine.notify();
    setProModalState({ open: false, reason: null });
  }, []);

  const consumeChess3d = useCallback(() => {
    setState((prev) => {
      const fresh = getFreshDailyUsage(prev.dailyUsage);
      return { ...prev, dailyUsage: { ...fresh, chess3d: fresh.chess3d + 1 } };
    });
  }, []);

  const consumePuzzle = useCallback(() => {
    setState((prev) => {
      const fresh = getFreshDailyUsage(prev.dailyUsage);
      return { ...prev, dailyUsage: { ...fresh, puzzles: fresh.puzzles + 1 } };
    });
  }, []);

  const consumeAnalysis = useCallback(() => {
    setState((prev) => {
      const fresh = getFreshDailyUsage(prev.dailyUsage);
      return { ...prev, dailyUsage: { ...fresh, analysis: fresh.analysis + 1 } };
    });
  }, []);

  const isProActive = Boolean(state.isPro && state.proExpiresAt && Date.now() < state.proExpiresAt);
  const proDaysLeft = isProActive
    ? Math.max(0, Math.ceil((state.proExpiresAt - Date.now()) / (24 * 60 * 60 * 1000)))
    : 0;

  const freshUsage = getFreshDailyUsage(state.dailyUsage);
  const canUseChess3d = isProActive || freshUsage.unlockedChess3d || freshUsage.chess3d < 1;
  const canUsePuzzles = isProActive || freshUsage.unlockedPuzzles || freshUsage.puzzles < 8;
  const canUseAnalysis = isProActive || freshUsage.unlockedAnalysis || freshUsage.analysis < 2;

  return (
    <AppContext.Provider
      value={{
        ...state,
        isPro: isProActive,
        proDaysLeft,
        dailyUsage: freshUsage,
        t,
        setLang,
        authModalOpen,
        setAuthModalOpen,
        customGameModalOpen,
        setCustomGameModalOpen,
        proModalState,
        openProModal,
        closeProModal,
        activateProSubscription,
        unlockFeatureToday,
        consumeChess3d,
        consumePuzzle,
        consumeAnalysis,
        canUseChess3d,
        canUsePuzzles,
        canUseAnalysis,
        friendRequests,
        sendFriendRequest,
        acceptFriendRequest,
        declineFriendRequest,
        getAllRegisteredUsers,
        registerAccount,
        loginAccount,
        logoutAccount,
        recordMatch,
        updatePuzzleStats,
        updateUserProfile,
        toggleSound,
        setBoardTheme,
        setSearchQuery,
        markNotificationsRead,
        resetProgress,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
