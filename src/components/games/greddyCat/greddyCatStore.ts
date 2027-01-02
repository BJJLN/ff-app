import { useCallback, useEffect, useState } from 'react';
import {
  BASE_ROUND_NUMBER,
  JACKPOT_CONFIG,
  isBetKey,
  isRoundResult,
  type Bets,
  type RoundResult,
} from './greddyCatWheel';

export interface GreddyCatRoundRecord {
  roundNumber?: number;
  at: number;
  result: RoundResult;
  bet: number;
  win: number;
  jackpotWin?: number;
}

export interface GreddyCatPreferences {
  soundEnabled: boolean;
  reduceMotion: boolean;
}

export interface GreddyCatPersistedState {
  storageVersion: number;
  localPot: number;
  totalRounds: number;
  totalRecordedWins: number;
  lastRecordedRoundNumber?: number;
  history: GreddyCatRoundRecord[];
  results: RoundResult[];
  lastBets: Bets;
  preferences: GreddyCatPreferences;
}

const STORAGE_VERSION = 2;
const MAX_COINS = Number.MAX_SAFE_INTEGER;

export const INITIAL_GREDDY_CAT_STATE: GreddyCatPersistedState = {
  storageVersion: STORAGE_VERSION,
  localPot: JACKPOT_CONFIG.initialLocalPot,
  totalRounds: 0,
  totalRecordedWins: 0,
  history: [],
  results: [],
  lastBets: {},
  preferences: {
    soundEnabled: true,
    reduceMotion: false,
  },
};

function storageKeyFor(userId: string): string {
  const safeId = String(userId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return `fff_ksa_greddy_cat_v1_${safeId || 'guest'}`;
}

function sanitizePositiveInt(value: unknown, fallback: number, max = MAX_COINS): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fallback;
  return Math.min(max, Math.floor(value));
}

function sanitizeBets(raw: unknown): Bets {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Bets = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isBetKey(k)) continue;
    const amt = sanitizePositiveInt(v, 0);
    if (amt > 0) out[k] = amt;
  }
  return out;
}

function sanitizeHistory(raw: unknown): GreddyCatRoundRecord[] {
  if (!Array.isArray(raw)) return [];
  const list: GreddyCatRoundRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const r = item as Record<string, unknown>;
    if (!isRoundResult(r.result)) continue;
    const at = sanitizePositiveInt(r.at, 0);
    const bet = sanitizePositiveInt(r.bet, 0);
    const win = sanitizePositiveInt(r.win, 0);
    if (at <= 0) continue;
    const rec: GreddyCatRoundRecord = { at, result: r.result, bet, win };
    if (typeof r.roundNumber === 'number' && Number.isFinite(r.roundNumber) && r.roundNumber > 0) {
      rec.roundNumber = Math.floor(r.roundNumber);
    }
    if (typeof r.jackpotWin === 'number' && Number.isFinite(r.jackpotWin) && r.jackpotWin > 0) {
      rec.jackpotWin = sanitizePositiveInt(r.jackpotWin, 0);
    }
    list.push(rec);
    if (list.length >= 50) break;
  }
  return list;
}

function sanitizeResults(raw: unknown): RoundResult[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRoundResult).slice(0, 20);
}

function sanitizePreferences(raw: unknown): GreddyCatPreferences {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...INITIAL_GREDDY_CAT_STATE.preferences };
  }
  const r = raw as Record<string, unknown>;
  return {
    soundEnabled: typeof r.soundEnabled === 'boolean' ? r.soundEnabled : true,
    reduceMotion: typeof r.reduceMotion === 'boolean' ? r.reduceMotion : false,
  };
}

export function sanitizeGreddyCatState(raw: unknown): GreddyCatPersistedState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ...INITIAL_GREDDY_CAT_STATE,
      preferences: { ...INITIAL_GREDDY_CAT_STATE.preferences },
    };
  }
  const r = raw as Record<string, unknown>;
  const history = sanitizeHistory(r.history);
  const results = sanitizeResults(r.results);
  const maxHistoryRoundOffset = history.reduce((max, item) => {
    if (typeof item.roundNumber === 'number' && item.roundNumber >= BASE_ROUND_NUMBER) {
      return Math.max(max, item.roundNumber - BASE_ROUND_NUMBER + 1);
    }
    return max;
  }, 0);
  const inferredRounds = Math.max(results.length, history.length, maxHistoryRoundOffset);
  const totalRounds = Math.max(sanitizePositiveInt(r.totalRounds, inferredRounds), inferredRounds);
  const lastRecordedRoundNumber =
    typeof r.lastRecordedRoundNumber === 'number' &&
    Number.isFinite(r.lastRecordedRoundNumber) &&
    r.lastRecordedRoundNumber > 0
      ? Math.floor(r.lastRecordedRoundNumber)
      : undefined;

  const historyWins = history.reduce(
    (sum, item) => sum + (item.win || 0) + (item.jackpotWin || 0),
    0,
  );
  const parsedWins =
    typeof r.totalRecordedWins === 'number' && Number.isFinite(r.totalRecordedWins)
      ? sanitizePositiveInt(r.totalRecordedWins, historyWins)
      : historyWins;
  const totalRecordedWins = Math.max(parsedWins, historyWins);

  return {
    storageVersion: STORAGE_VERSION,
    localPot: sanitizePositiveInt(r.localPot, INITIAL_GREDDY_CAT_STATE.localPot),
    totalRounds,
    totalRecordedWins,
    ...(lastRecordedRoundNumber !== undefined ? { lastRecordedRoundNumber } : {}),
    history,
    results,
    lastBets: sanitizeBets(r.lastBets),
    preferences: sanitizePreferences(r.preferences),
  };
}

export function applyGreddyCatRound(
  s: GreddyCatPersistedState,
  r: GreddyCatRoundRecord,
  bets: Bets,
  nextPot?: number,
): GreddyCatPersistedState {
  const cleanRoundNumber =
    typeof r.roundNumber === 'number' && Number.isFinite(r.roundNumber) && r.roundNumber > 0
      ? Math.floor(r.roundNumber)
      : undefined;

  if (
    cleanRoundNumber !== undefined &&
    (s.lastRecordedRoundNumber === cleanRoundNumber ||
      s.history.some((item) => item.roundNumber === cleanRoundNumber))
  ) {
    return s;
  }

  const safeWin = Number.isFinite(r.win) ? Math.max(0, Math.floor(r.win)) : 0;
  const safeBet = Number.isFinite(r.bet) ? Math.max(0, Math.floor(r.bet)) : 0;
  const safeJackpot =
    typeof r.jackpotWin === 'number' && Number.isFinite(r.jackpotWin)
      ? Math.max(0, Math.floor(r.jackpotWin))
      : 0;
  const roundGrossGain = safeWin + safeJackpot;

  const cleanRecord: GreddyCatRoundRecord = {
    ...r,
    ...(cleanRoundNumber !== undefined ? { roundNumber: cleanRoundNumber } : {}),
    bet: safeBet,
    win: safeWin,
    ...(safeJackpot > 0 ? { jackpotWin: safeJackpot } : {}),
  };

  const safePot =
    typeof nextPot === 'number' && Number.isFinite(nextPot)
      ? sanitizePositiveInt(nextPot, s.localPot)
      : s.localPot;

  const nextTotalRecordedWins = Math.min(
    MAX_COINS,
    Math.max(0, Math.floor((s.totalRecordedWins || 0) + roundGrossGain)),
  );

  return {
    ...s,
    localPot: safePot,
    totalRounds: s.totalRounds + 1,
    totalRecordedWins: nextTotalRecordedWins,
    ...(cleanRoundNumber !== undefined ? { lastRecordedRoundNumber: cleanRoundNumber } : {}),
    results: [cleanRecord.result, ...s.results].slice(0, 20),
    history: safeBet > 0 ? [cleanRecord, ...s.history].slice(0, 50) : s.history,
    lastBets: safeBet > 0 ? sanitizeBets(bets) : s.lastBets,
  };
}

export function useGreddyCatStore(userId: string) {
  const storageKey = storageKeyFor(userId);
  const [state, setState] = useState<GreddyCatPersistedState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) return sanitizeGreddyCatState(JSON.parse(raw));
    } catch {
      // Ignore corrupt storage
    }
    return {
      ...INITIAL_GREDDY_CAT_STATE,
      preferences: { ...INITIAL_GREDDY_CAT_STATE.preferences },
    };
  });
  const [storageWarning, setStorageWarning] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setState(sanitizeGreddyCatState(JSON.parse(raw)));
      } else {
        setState({
          ...INITIAL_GREDDY_CAT_STATE,
          preferences: { ...INITIAL_GREDDY_CAT_STATE.preferences },
        });
      }
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      setStorageWarning(true);
    }
  }, [state, storageKey]);

  const setPreferences = useCallback((p: Partial<GreddyCatPreferences>) => {
    setState((s) => ({
      ...s,
      preferences: sanitizePreferences({ ...s.preferences, ...p }),
    }));
  }, []);

  const recordRound = useCallback(
    (r: GreddyCatRoundRecord, bets: Bets, nextPot?: number) => {
      setState((s) => applyGreddyCatRound(s, r, bets, nextPot));
    },
    [],
  );

  const resetLocalStats = useCallback(() => {
    setState((prev) => ({
      ...INITIAL_GREDDY_CAT_STATE,
      preferences: prev.preferences,
    }));
    setStorageWarning(false);
  }, []);

  return {
    ...state,
    storageWarning,
    setPreferences,
    recordRound,
    resetLocalStats,
  };
}
