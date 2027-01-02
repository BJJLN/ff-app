import React, { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  CircleHelp,
  Crown,
  Eraser,
  Lock,
  RotateCcw,
  ScrollText,
  Settings,
  Share2,
  Sparkles,
  Trophy,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UserProfile, WalletData } from '../../types/app';
import { useToast } from '../ui/LuxUI';
import {
  creditGreddyCatWin,
  debitGreddyCatBet,
  publishGlobalGreddyWinner,
  subscribeGlobalGreddyWinners,
  subscribeRoomGreddyBets,
  syncRoomGreddyBet,
  type GlobalGreddyWinnerDoc,
  type RoomGreddyBetDoc,
} from '../../services/firestoreService';
import { ART, CAT_ART, COIN_ART, LANDSCAPE_ART } from './greddyCat/greddyCatArt';
import { greddyCatSound } from './greddyCat/greddyCatSound';
import { useGreddyCatStore } from './greddyCat/greddyCatStore';
import {
  REAL_CAT_AUDIO_URLS,
  getGreddyCatVoiceClips,
  type GreddyCatVoiceClips,
} from './greddyCat/greddyCatVoiceAudio';
import {
  ADVANCED_MODE_UNLOCK_THRESHOLD,
  BET_LIMIT_MESSAGE,
  CHIPS,
  COMBOS,
  COMBO_KEYS,
  DRAW_SECONDS,
  JACKPOT_CONFIG,
  MAX_BET_OPTIONS,
  OUTCOMES,
  RESULT_SECONDS,
  ROUND_SECONDS,
  TOTAL_WEIGHT,
  applyBetChange,
  buildDrawSequence,
  calcNetProfit,
  calcRoundStats,
  canBet,
  countSelectedOptions,
  formatCoins,
  getAdvancedModeProgress,
  getOutcome,
  getOutcomeChancePercent,
  getOutcomeIndex,
  getRoomCycleSnapshot,
  getRoundResultMeta,
  getRoundVisualFeedback,
  isComboKey,
  isComboWinner,
  isOutcomeWinner,
  pickDeterministicRoomResult,
  settleRound,
  totalBet,
  updateBets,
  type BetKey,
  type Bets,
  type ComboKey,
  type OutcomeId,
  type RoundResult,
  type SettledRound,
} from './greddyCat/greddyCatWheel';

export interface GreddyCatRoomModalProps {
  open: boolean;
  onClose: () => void;
  roomId: string;
  roomTitle: string;
  profile: UserProfile;
  wallet: WalletData | null;
}

type Phase = 'betting' | 'drawing' | 'revealing' | 'result';
type CatMood = 'idle' | 'bet-happy' | 'urgent' | 'drawing' | 'win' | 'big-win' | 'loss';

interface FlyingCoinParticle {
  id: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  midX: number;
  midY: number;
  delayMs: number;
  durationMs: number;
  scale: number;
  spinDeg: number;
}

interface RoomWinnerEntry {
  userId: string;
  displayName: string;
  avatarUrl: string;
  amount: number;
  outcome: string;
  isMe: boolean;
}

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

interface ConfettiPiece {
  id: number;
  x: string;
  color: string;
  delay: string;
  duration: string;
  drift: string;
  kind: 'ribbon' | 'dot' | 'sparkle';
  rotate: number;
}

const WIN_CONFETTI: readonly ConfettiPiece[] = [
  { id: 1, x: '6%', color: '#ff4d5a', delay: '0s', duration: '2.4s', drift: '14px', kind: 'ribbon', rotate: -18 },
  { id: 2, x: '14%', color: '#ffe468', delay: '0.18s', duration: '2.1s', drift: '-10px', kind: 'sparkle', rotate: 12 },
  { id: 3, x: '23%', color: '#4de276', delay: '0.08s', duration: '2.6s', drift: '18px', kind: 'ribbon', rotate: 24 },
  { id: 4, x: '32%', color: '#68d8ff', delay: '0.32s', duration: '2.3s', drift: '-12px', kind: 'dot', rotate: 0 },
  { id: 5, x: '42%', color: '#ffe468', delay: '0.14s', duration: '2.2s', drift: '8px', kind: 'sparkle', rotate: 30 },
  { id: 6, x: '52%', color: '#ff9b42', delay: '0.04s', duration: '2.5s', drift: '-16px', kind: 'ribbon', rotate: -26 },
  { id: 7, x: '63%', color: '#ffe468', delay: '0.24s', duration: '2.0s', drift: '12px', kind: 'sparkle', rotate: 15 },
  { id: 8, x: '72%', color: '#ff66c4', delay: '0.12s', duration: '2.7s', drift: '-14px', kind: 'ribbon', rotate: 20 },
  { id: 9, x: '82%', color: '#4de276', delay: '0.28s', duration: '2.2s', drift: '10px', kind: 'dot', rotate: 0 },
  { id: 10, x: '91%', color: '#ffe468', delay: '0.06s', duration: '2.4s', drift: '-18px', kind: 'ribbon', rotate: -14 },
  { id: 11, x: '18%', color: '#ffffff', delay: '0.45s', duration: '2.3s', drift: '6px', kind: 'sparkle', rotate: 0 },
  { id: 12, x: '86%', color: '#ffffff', delay: '0.38s', duration: '2.2s', drift: '-8px', kind: 'sparkle', rotate: 22 },
];

const COIN_BURST = [
  { id: 1, x: '-48px', y: '-36px', delay: '0s', scale: 0.9 },
  { id: 2, x: '-26px', y: '-56px', delay: '0.08s', scale: 1.05 },
  { id: 3, x: '28px', y: '-54px', delay: '0.05s', scale: 1.0 },
  { id: 4, x: '50px', y: '-34px', delay: '0.11s', scale: 0.88 },
  { id: 5, x: '-62px', y: '-8px', delay: '0.14s', scale: 0.78 },
  { id: 6, x: '62px', y: '-10px', delay: '0.16s', scale: 0.8 },
] as const;

function formatSignedCoins(value: number): string {
  if (value > 0) return `+${formatCoins(value)}`;
  if (value < 0) return `-${formatCoins(Math.abs(value))}`;
  return '0';
}

interface PendingGreddyPayout {
  voucherId: string;
  cycleId?: number;
  roundNumber: number;
  payout: number;
  jackpotWon: number;
  outcome?: string;
  outcomeName: string;
  roomId: string;
  dueAtMs: number;
}

const creditedVouchersInSession = new Set<string>();
const pendingPayoutTimers = new Map<string, ReturnType<typeof setTimeout>>();

function pendingPayoutsKey(uid: string): string {
  return `fff_gc_pending_payouts_v1_${String(uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}`;
}

function readPendingPayouts(uid: string): PendingGreddyPayout[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(pendingPayoutsKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingPayouts(uid: string, list: PendingGreddyPayout[]): void {
  if (!uid) return;
  try {
    if (list.length === 0) {
      localStorage.removeItem(pendingPayoutsKey(uid));
    } else {
      localStorage.setItem(pendingPayoutsKey(uid), JSON.stringify(list.slice(-20)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function savePendingPayout(uid: string, entry: PendingGreddyPayout): void {
  const list = readPendingPayouts(uid).filter((item) => item.voucherId !== entry.voucherId);
  list.push(entry);
  writePendingPayouts(uid, list);
}

function removePendingPayout(uid: string, voucherId: string): void {
  const prev = readPendingPayouts(uid);
  const next = prev.filter((item) => item.voucherId !== voucherId);
  if (next.length !== prev.length) {
    writePendingPayouts(uid, next);
  }
  const timer = pendingPayoutTimers.get(voucherId);
  if (timer) {
    clearTimeout(timer);
    pendingPayoutTimers.delete(voucherId);
  }
}

async function settleGreddyPayoutOnce(profile: UserProfile, entry: PendingGreddyPayout): Promise<void> {
  if (!profile.id || entry.payout <= 0) return;
  if (creditedVouchersInSession.has(entry.voucherId)) {
    removePendingPayout(profile.id, entry.voucherId);
    return;
  }
  creditedVouchersInSession.add(entry.voucherId);
  try {
    await creditGreddyCatWin({
      profile,
      payout: entry.payout,
      jackpotWon: entry.jackpotWon,
      roundNumber: entry.roundNumber,
      voucherId: entry.voucherId,
      outcomeName: entry.outcomeName,
      roomId: entry.roomId,
    });
    if (entry.cycleId && entry.outcome) {
      void publishGlobalGreddyWinner({
        profile,
        roomId: entry.roomId,
        roundId: entry.cycleId,
        amount: entry.payout,
        outcome: entry.outcome,
      });
    }
    removePendingPayout(profile.id, entry.voucherId);
  } catch (err) {
    creditedVouchersInSession.delete(entry.voucherId);
    throw err;
  }
}

function schedulePendingPayout(profile: UserProfile, entry: PendingGreddyPayout): void {
  if (!profile.id || entry.payout <= 0) return;
  savePendingPayout(profile.id, entry);
  const existing = pendingPayoutTimers.get(entry.voucherId);
  if (existing) clearTimeout(existing);
  const delayMs = Math.max(0, entry.dueAtMs - Date.now());
  const timer = setTimeout(() => {
    pendingPayoutTimers.delete(entry.voucherId);
    void settleGreddyPayoutOnce(profile, entry).catch(() => {
      // Kept in localStorage so reopening recovers it automatically
    });
  }, delayMs);
  pendingPayoutTimers.set(entry.voucherId, timer);
}

function summarizeBetsLabel(bets: Bets): string {
  const entries = (Object.entries(bets) as Array<[BetKey, number | undefined]>).filter(
    ([, amt]) => typeof amt === 'number' && amt > 0,
  );
  if (!entries.length) return 'رهان الجولة';
  return entries
    .map(([key, amt]) => `${getOutcome(key).name} (${formatCoins(amt ?? 0)})`)
    .join('، ')
    .slice(0, 180);
}

function ResultDivider({ label }: { label?: string }) {
  return (
    <div className="farm-diamond-divider" aria-hidden={!label}>
      <span className="farm-dd-arm is-start">
        <i className="farm-dd-line" />
        <i className="farm-dd-dot" />
        <i className="farm-dd-diamond" />
      </span>
      {label ? <strong className="farm-dd-label">{label}</strong> : <i className="farm-dd-dot" />}
      <span className="farm-dd-arm is-end">
        <i className="farm-dd-diamond" />
        <i className="farm-dd-dot" />
        <i className="farm-dd-line" />
      </span>
    </div>
  );
}

function ForkIcon() {
  return (
    <svg className="farm-cutlery" viewBox="0 0 24 64" fill="none" aria-hidden="true">
      <path
        d="M6 4v18c0 4.5 2.5 7 4.5 8v28a2 2 0 1 0 3 0V30c2-1 4.5-3.5 4.5-8V4h-2.5v14h-1.8V4H11.3v14H9.5V4H6Z"
        fill="url(#gcForkGrad)"
        stroke="#6b440a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="gcForkGrad" x1="6" y1="4" x2="18" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="52%" stopColor="#ffe184" />
          <stop offset="100%" stopColor="#d18b1b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function KnifeIcon() {
  return (
    <svg className="farm-cutlery" viewBox="0 0 24 64" fill="none" aria-hidden="true">
      <path
        d="M15 4c-5.2 2.5-8 11.5-8 23.5 0 4.5 1.8 7 4.2 8.2V58a2.2 2.2 0 1 0 4.4 0V5a1 1 0 0 0-.6-1Z"
        fill="url(#gcKnifeGrad)"
        stroke="#6b440a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="gcKnifeGrad" x1="7" y1="4" x2="16" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="52%" stopColor="#ffe184" />
          <stop offset="100%" stopColor="#d18b1b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function getChipTierClass(amount: number): string {
  if (amount >= 100_000) return 'is-tier-gold';
  if (amount >= 30_000) return 'is-tier-sapphire';
  if (amount >= 6_000) return 'is-tier-emerald';
  if (amount >= 500) return 'is-tier-silver';
  return 'is-tier-bronze';
}

function useAnimatedNumber(target: number, active: boolean, disabled: boolean): number {
  const [display, setDisplay] = useState(disabled ? target : 0);

  useEffect(() => {
    if (!active) {
      setDisplay(0);
      return;
    }
    if (disabled || target === 0) {
      setDisplay(target);
      return;
    }

    const duration = 620;
    const start = performance.now();
    let frame = 0;

    const tick = (nowTime: number) => {
      const t = Math.min(1, (nowTime - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    setDisplay(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, disabled]);

  return display;
}

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

interface GreddySubSheetProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
}

const GreddySubSheet: React.FC<GreddySubSheetProps> = ({ open, onClose, title, children }) => {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="w-full max-h-[82%] overflow-y-auto rounded-t-3xl border-t-2 gc-border-plate-edge gc-bg-cream gc-text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b gc-border-wood-soft gc-bg-cream px-4 py-3">
          <div className="text-sm font-black gc-text-ink flex items-center gap-2 min-w-0">
            {title}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full gc-bg-plate border gc-border-wood-soft flex items-center justify-center gc-text-ink shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 pb-6">{children}</div>
      </div>
    </div>
  );
};

interface GreddyCatGameInnerProps {
  onClose: () => void;
  roomId: string;
  roomTitle: string;
  profile: UserProfile;
  wallet: WalletData | null;
}

const GreddyCatGameInner: React.FC<GreddyCatGameInnerProps> = ({
  onClose,
  roomId,
  roomTitle,
  profile,
  wallet,
}) => {
  const { showToast: toast } = useToast();
  const {
    localPot,
    totalRecordedWins,
    recordRound,
    lastBets,
    results,
    history,
    preferences,
    setPreferences,
    resetLocalStats,
    storageWarning,
  } = useGreddyCatStore(profile.id);

  const systemReducedMotion = useSystemReducedMotion();
  const reduceMotion = preferences.reduceMotion || systemReducedMotion;

  const initialCycle = useMemo(() => getRoomCycleSnapshot(), []);

  const [chip, setChip] = useState<number>(CHIPS[0] ?? 10);
  const [bets, setBets] = useState<Bets>({});
  const [cycleId, setCycleId] = useState<number>(initialCycle.cycleId);
  const [roundNumber, setRoundNumber] = useState<number>(initialCycle.roundNumber);
  const [left, setLeft] = useState<number>(initialCycle.bettingLeft);
  const [drawLeft, setDrawLeft] = useState<number>(initialCycle.drawLeft);
  const [phase, setPhase] = useState<Phase>(initialCycle.phase);
  const [light, setLight] = useState<number | null>(null);
  const [winner, setWinner] = useState<RoundResult | null>(null);
  const [settledRound, setSettledRound] = useState<SettledRound | null>(null);
  const [justPlaced, setJustPlaced] = useState<{
    key: BetKey;
    seq: number;
    delta: number;
  } | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [autoRepeat, setAutoRepeat] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showOddsTable, setShowOddsTable] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [resultRemainingMs, setResultRemainingMs] = useState(initialCycle.resultRemainingMs);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pendingWalletStake, setPendingWalletStake] = useState(0);

  // Live room participation & celebratory interactive effects state
  const [roomBetDocs, setRoomBetDocs] = useState<RoomGreddyBetDoc[]>([]);
  const [globalRoundWinners, setGlobalRoundWinners] = useState<GlobalGreddyWinnerDoc[]>([]);
  const [localLastWin, setLocalLastWin] = useState<{
    roundId: number;
    amount: number;
    outcome: string;
  } | null>(null);
  const [lastSettledCycleId, setLastSettledCycleId] = useState<number>(
    initialCycle.phase === 'result' ? initialCycle.cycleId : Math.max(0, initialCycle.cycleId - 1),
  );
  const [resultDismissedCycleId, setResultDismissedCycleId] = useState<number | null>(null);
  const [flyingCoins, setFlyingCoins] = useState<FlyingCoinParticle[]>([]);
  const [walletAbsorbBonus, setWalletAbsorbBonus] = useState<{ seq: number; amount: number } | null>(
    null,
  );
  const [catBetHappy, setCatBetHappy] = useState(false);
  const [catMeowNotice, setCatMeowNotice] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const walletPillRef = useRef<HTMLDivElement | null>(null);
  const plateRefs = useRef<Partial<Record<OutcomeId, HTMLButtonElement | null>>>({});

  // Live HTML <audio> elements backed by real recorded cat meow & victory cheer MP3s
  const [voiceClips, setVoiceClips] = useState<GreddyCatVoiceClips>(REAL_CAT_AUDIO_URLS);
  const catMeowAudioRef = useRef<HTMLAudioElement | null>(null);
  const catWinAudioRef = useRef<HTMLAudioElement | null>(null);
  const catBigWinAudioRef = useRef<HTMLAudioElement | null>(null);
  const catAudioUnlockedRef = useRef(false);
  const catAudioPlaySeqRef = useRef(0);
  const soundEnabledRef = useRef(preferences.soundEnabled);
  soundEnabledRef.current = preferences.soundEnabled;

  const handleCatAudioFallback = useCallback((slot: keyof GreddyCatVoiceClips) => {
    const fallback = getGreddyCatVoiceClips();
    setVoiceClips((prev) =>
      prev[slot] === fallback[slot] ? prev : { ...prev, [slot]: fallback[slot] },
    );
  }, []);

  const walletBalance = Math.max(0, Math.floor(wallet?.balance ?? 0));
  const displayedCoins = Math.max(0, walletBalance - pendingWalletStake);

  const unlockProgress = getAdvancedModeProgress(totalRecordedWins);
  const isAdvancedUnlocked = unlockProgress.isUnlocked;

  useEffect(() => {
    if (!isAdvancedUnlocked && advanced) {
      setAdvanced(false);
    }
  }, [isAdvancedUnlocked, advanced]);

  const prevWinsRef = useRef<number | null>(null);
  useEffect(() => {
    if (prevWinsRef.current === null) {
      prevWinsRef.current = totalRecordedWins;
      return;
    }
    if (
      prevWinsRef.current < ADVANCED_MODE_UNLOCK_THRESHOLD &&
      totalRecordedWins >= ADVANCED_MODE_UNLOCK_THRESHOLD
    ) {
      toast('مبروك! بلغت مكاسبك 1,000,000 عملة وتَمّ فتح الوضع المتقدم بنجاح!', 'success');
    }
    prevWinsRef.current = totalRecordedWins;
  }, [totalRecordedWins, toast]);

  const handleToggleAdvanced = useCallback(
    (targetMode: boolean) => {
      if (targetMode) {
        if (!isAdvancedUnlocked) {
          setShowUnlockModal(true);
          return;
        }
        setAdvanced(true);
      } else {
        setAdvanced(false);
      }
    },
    [isAdvancedUnlocked],
  );

  const stopAllCatAudio = useCallback(() => {
    catAudioPlaySeqRef.current += 1;
    const els = [catMeowAudioRef.current, catWinAudioRef.current, catBigWinAudioRef.current];
    for (const el of els) {
      if (!el) continue;
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore media reset errors
      }
    }
  }, []);

  const unlockCatAudioElements = useCallback(() => {
    greddyCatSound.unlock();
    if (catAudioUnlockedRef.current) return;
    catAudioUnlockedRef.current = true;
    const seqAtUnlock = catAudioPlaySeqRef.current;
    const els = [catMeowAudioRef.current, catWinAudioRef.current, catBigWinAudioRef.current];
    for (const el of els) {
      if (!el) continue;
      try {
        el.muted = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (catAudioPlaySeqRef.current === seqAtUnlock) {
              el.pause();
              el.currentTime = 0;
              el.muted = false;
            }
          }).catch(() => {
            if (catAudioPlaySeqRef.current === seqAtUnlock) {
              el.muted = false;
            }
          });
        } else {
          el.pause();
          el.currentTime = 0;
          el.muted = false;
        }
      } catch {
        el.muted = false;
      }
    }
  }, []);

  const playCatAudio = useCallback(
    (kind: 'meow' | 'win' | 'bigWin', force: boolean = false) => {
      if (!force && !soundEnabledRef.current) return;
      const target =
        kind === 'bigWin'
          ? catBigWinAudioRef.current
          : kind === 'win'
            ? catWinAudioRef.current
            : catMeowAudioRef.current;
      if (!target) return;

      stopAllCatAudio();
      catAudioPlaySeqRef.current += 1;
      try {
        target.muted = false;
        target.volume = kind === 'bigWin' ? 0.36 : kind === 'win' ? 0.3 : 0.24;
        target.currentTime = 0;
        const playPromise = target.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } catch {
        // Ignore playback errors in restricted contexts
      }
    },
    [stopAllCatAudio],
  );

  // Sync audio preference and cleanup on unmount
  useEffect(() => {
    greddyCatSound.setEnabled(preferences.soundEnabled);
    if (!preferences.soundEnabled) {
      stopAllCatAudio();
    }
  }, [preferences.soundEnabled, stopAllCatAudio]);

  useEffect(() => {
    return () => {
      greddyCatSound.suspend();
      stopAllCatAudio();
    };
  }, [stopAllCatAudio]);

  // Subscribe to live bets of players inside this voice room
  useEffect(() => {
    if (!roomId) return;
    return subscribeRoomGreddyBets(roomId, setRoomBetDocs);
  }, [roomId]);

  // Subscribe to the latest settled round's top winners across ALL rooms in the app
  const activeWinnerCycle = phase === 'result' ? cycleId : lastSettledCycleId;
  useEffect(() => {
    if (activeWinnerCycle <= 0) return;
    return subscribeGlobalGreddyWinners(activeWinnerCycle, setGlobalRoundWinners);
  }, [activeWinnerCycle]);

  // Recover any uncredited winning tickets saved if modal was closed mid-spin
  const recoveryProfileRef = useRef(profile);
  recoveryProfileRef.current = profile;
  useEffect(() => {
    const activeProfile = recoveryProfileRef.current;
    const pendingList = readPendingPayouts(profile.id);
    for (const entry of pendingList) {
      if (Date.now() >= entry.dueAtMs) {
        void settleGreddyPayoutOnce(activeProfile, entry).catch(() => {});
      } else {
        schedulePendingPayout(activeProfile, entry);
      }
    }
  }, [profile.id]);

  // Refs for race-free round lifecycle
  const betsRef = useRef(bets);
  betsRef.current = bets;
  const lastBetsRef = useRef(lastBets);
  lastBetsRef.current = lastBets;
  const autoRepeatRef = useRef(autoRepeat);
  autoRepeatRef.current = autoRepeat;
  const displayedCoinsRef = useRef(displayedCoins);
  displayedCoinsRef.current = displayedCoins;
  const walletBalanceRef = useRef(walletBalance);
  walletBalanceRef.current = walletBalance;
  const localPotRef = useRef(localPot);
  localPotRef.current = localPot;
  const recordRoundRef = useRef(recordRound);
  recordRoundRef.current = recordRound;
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const roomIdRef = useRef(roomId);
  roomIdRef.current = roomId;
  const leftRef = useRef(left);
  leftRef.current = left;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const cycleIdRef = useRef(cycleId);
  cycleIdRef.current = cycleId;
  const roundNumberRef = useRef(roundNumber);
  roundNumberRef.current = roundNumber;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const localLastWinRef = useRef(localLastWin);
  localLastWinRef.current = localLastWin;
  const detailsOpenRef = useRef(detailsOpen);
  detailsOpenRef.current = detailsOpen;
  const open = canBet(left, phase !== 'betting');
  const openRef = useRef(open);
  openRef.current = open;

  const pendingRoundRef = useRef<{
    cycleId: number;
    roundNumber: number;
    result: RoundResult;
    voucherId: string;
    walletDebitPromise?: Promise<boolean>;
    walletDebitOk: boolean;
  } | null>(null);
  const drawCycleRef = useRef<number | null>(null);
  const settledCycleRef = useRef<number | null>(null);
  const coinsLaunchedCycleRef = useRef<number | null>(null);
  const winVoicePlayedCycleRef = useRef<number | null>(null);
  const lastLandedIndexRef = useRef<number>(0);
  const lastUrgentTickRef = useRef<string>('');
  const placeSeqRef = useRef(0);
  const walletBonusSeqRef = useRef(0);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catHappyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catMeowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coinClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const walletAbsorbTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roomSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      if (catHappyTimerRef.current) clearTimeout(catHappyTimerRef.current);
      if (catMeowTimerRef.current) clearTimeout(catMeowTimerRef.current);
      if (coinClearTimerRef.current) clearTimeout(coinClearTimerRef.current);
      if (walletAbsorbTimerRef.current) clearTimeout(walletAbsorbTimerRef.current);
      if (roomSyncTimerRef.current) clearTimeout(roomSyncTimerRef.current);
    },
    [],
  );

  // Debounced live room bet sync to keep Firestore writes quota-efficient
  const pushLiveRoomState = useCallback(
    (
      nextBets: Bets,
      targetCycleId: number,
      immediate: boolean = false,
      winOverride?: { roundId: number; amount: number; outcome: string },
    ) => {
      if (roomSyncTimerRef.current) {
        clearTimeout(roomSyncTimerRef.current);
        roomSyncTimerRef.current = null;
      }
      const execute = () => {
        const winMeta = winOverride ?? localLastWinRef.current;
        void syncRoomGreddyBet({
          roomId: roomIdRef.current,
          profile: profileRef.current,
          roundId: targetCycleId,
          bets: nextBets,
          lastWinRoundId: winMeta?.roundId ?? 0,
          lastWinAmount: winMeta?.amount ?? 0,
          lastWinOutcome: winMeta?.outcome ?? '',
        });
      };
      if (immediate) {
        execute();
      } else {
        roomSyncTimerRef.current = setTimeout(execute, 550);
      }
    },
    [],
  );

  // Spawn flying gold coins from winning wheel dish(es) straight into the wallet pill
  const spawnFlyingCoins = useCallback(
    (winningKeys: OutcomeId[], awardAmount: number, isBigWin: boolean) => {
      if (reduceMotionRef.current || awardAmount <= 0 || winningKeys.length === 0) return;
      const stageEl = stageRef.current;
      const walletEl = walletPillRef.current;
      if (!stageEl || !walletEl) return;

      const stageRect = stageEl.getBoundingClientRect();
      const walletRect = walletEl.getBoundingClientRect();
      const endX = walletRect.left - stageRect.left + walletRect.width * 0.5;
      const endY = walletRect.top - stageRect.top + walletRect.height * 0.5;

      const totalParticles = isBigWin ? 18 : 11;
      const batchId = Date.now().toString(36);
      const particles: FlyingCoinParticle[] = [];

      for (let i = 0; i < totalParticles; i++) {
        const key = winningKeys[i % winningKeys.length]!;
        const plateEl = plateRefs.current[key];
        const plateRect = plateEl?.getBoundingClientRect();
        const originX = plateRect
          ? plateRect.left - stageRect.left + plateRect.width * 0.5
          : stageRect.width * 0.5;
        const originY = plateRect
          ? plateRect.top - stageRect.top + plateRect.height * 0.45
          : stageRect.height * 0.42;

        const jitterX = (Math.random() - 0.5) * 30;
        const jitterY = (Math.random() - 0.5) * 24;
        const startX = originX + jitterX;
        const startY = originY + jitterY;
        const dx = endX - startX;
        const dy = endY - startY;
        const arcSpread = (i % 2 === 0 ? 1 : -1) * (24 + Math.random() * 44);
        const midX = dx * 0.45 + arcSpread;
        const midY = dy * 0.42 - (38 + Math.random() * 42);

        particles.push({
          id: `${batchId}_${i}`,
          startX,
          startY,
          dx,
          dy,
          midX,
          midY,
          delayMs: i * (isBigWin ? 36 : 45),
          durationMs: 680 + Math.round(Math.random() * 210),
          scale: isBigWin ? 0.92 + Math.random() * 0.34 : 0.85 + Math.random() * 0.25,
          spinDeg: (i % 2 === 0 ? 1 : -1) * (260 + Math.round(Math.random() * 220)),
        });
      }

      if (coinClearTimerRef.current) clearTimeout(coinClearTimerRef.current);
      if (walletAbsorbTimerRef.current) clearTimeout(walletAbsorbTimerRef.current);

      setFlyingCoins(particles);

      // Trigger wallet absorb pulse right as the first coins arrive at the wallet pill
      walletAbsorbTimerRef.current = setTimeout(() => {
        walletBonusSeqRef.current += 1;
        setWalletAbsorbBonus({ seq: walletBonusSeqRef.current, amount: awardAmount });
        walletAbsorbTimerRef.current = setTimeout(() => {
          setWalletAbsorbBonus(null);
        }, 1150);
      }, 480);

      coinClearTimerRef.current = setTimeout(() => {
        setFlyingCoins([]);
      }, 1750);
    },
    [],
  );

  const triggerPlatePulse = (key: BetKey, coinDelta: number) => {
    if (reduceMotionRef.current || !openRef.current || coinDelta === 0) return;
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    placeSeqRef.current += 1;
    setJustPlaced({ key, seq: placeSeqRef.current, delta: coinDelta });
    pulseTimerRef.current = setTimeout(() => setJustPlaced(null), 360);

    if (catHappyTimerRef.current) clearTimeout(catHappyTimerRef.current);
    setCatBetHappy(true);
    catHappyTimerRef.current = setTimeout(() => setCatBetHappy(false), 680);
  };

  const commitBets = useCallback(
    (next: Bets, coinDelta: number, immediateSync: boolean = false) => {
      betsRef.current = next;
      displayedCoinsRef.current = Math.max(0, displayedCoinsRef.current - coinDelta);
      setPendingWalletStake((prev) => Math.max(0, prev + coinDelta));
      setBets(next);
      pushLiveRoomState(next, cycleIdRef.current, immediateSync);
    },
    [pushLiveRoomState],
  );

  // Clock for 24h win summary (updates once per minute to save CPU/battery)
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Room-synchronized round clock (every member in the voice room shares the exact same cycle)
  useEffect(() => {
    let lastDrawLeft = -1;
    let lastResultSec = -1;

    const tick = () => {
      if (document.hidden) return;
      const snap = getRoomCycleSnapshot();

      // New synchronized cycle started -> reset to betting & apply auto-repeat if enabled
      if (snap.cycleId !== cycleIdRef.current) {
        cycleIdRef.current = snap.cycleId;
        roundNumberRef.current = snap.roundNumber;
        setCycleId(snap.cycleId);
        setRoundNumber(snap.roundNumber);

        pendingRoundRef.current = null;
        drawCycleRef.current = null;
        coinsLaunchedCycleRef.current = null;
        winVoicePlayedCycleRef.current = null;
        setWinner(null);
        setLight(null);
        if (!detailsOpenRef.current) {
          setSettledRound(null);
        }

        const prev = lastBetsRef.current;
        const previousTotal = totalBet(prev);
        const availableCoins = walletBalanceRef.current;
        const repeated =
          snap.phase === 'betting' &&
          autoRepeatRef.current &&
          previousTotal > 0 &&
          previousTotal <= availableCoins
            ? updateBets({}, prev)
            : null;

        betsRef.current = {};
        displayedCoinsRef.current = availableCoins;
        setBets({});
        setPendingWalletStake(0);

        if (repeated) {
          commitBets(repeated, previousTotal, true);
        } else if (autoRepeatRef.current && previousTotal > availableCoins) {
          setAutoRepeat(false);
          toastRef.current('توقف الرهان التلقائي: الرصيد غير كافٍ', 'error');
        }
      }

      if (snap.phase === 'betting') {
        if (leftRef.current !== snap.bettingLeft) {
          leftRef.current = snap.bettingLeft;
          setLeft(snap.bettingLeft);
        }
        if (lastDrawLeft !== DRAW_SECONDS) {
          lastDrawLeft = DRAW_SECONDS;
          setDrawLeft(DRAW_SECONDS);
        }

        // Urgent countdown heartbeat tick during final 3 seconds
        if (snap.bettingLeft <= 3 && snap.bettingLeft >= 1) {
          const tickKey = `${snap.cycleId}_${snap.bettingLeft}`;
          if (lastUrgentTickRef.current !== tickKey) {
            lastUrgentTickRef.current = tickKey;
            greddyCatSound.urgentTick(snap.bettingLeft);
          }
        }

        if (phaseRef.current !== 'betting') {
          phaseRef.current = 'betting';
          setPhase('betting');
        }
      } else if (snap.phase === 'drawing') {
        if (leftRef.current !== 0) {
          leftRef.current = 0;
          setLeft(0);
        }
        if (lastDrawLeft !== snap.drawLeft) {
          lastDrawLeft = snap.drawLeft;
          setDrawLeft(snap.drawLeft);
        }
        if (phaseRef.current !== 'drawing') {
          phaseRef.current = 'drawing';
          setPhase('drawing');
        }
      } else if (snap.phase === 'revealing') {
        if (leftRef.current !== 0) {
          leftRef.current = 0;
          setLeft(0);
        }
        if (lastDrawLeft !== 0) {
          lastDrawLeft = 0;
          setDrawLeft(0);
        }
        if (phaseRef.current !== 'revealing' && phaseRef.current !== 'result') {
          phaseRef.current = 'revealing';
          setPhase('revealing');
        }
      } else {
        if (leftRef.current !== 0) {
          leftRef.current = 0;
          setLeft(0);
        }
        if (lastDrawLeft !== 0) {
          lastDrawLeft = 0;
          setDrawLeft(0);
        }
        const secBucket = Math.ceil(snap.resultRemainingMs / 250);
        if (lastResultSec !== secBucket) {
          lastResultSec = secBucket;
          setResultRemainingMs(snap.resultRemainingMs);
        }
        if (phaseRef.current !== 'result') {
          phaseRef.current = 'result';
          setPhase('result');
        }
      }
    };

    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [commitBets]);

  const dismissResultOverlay = useCallback(() => {
    setDetailsOpen(false);
    setResultDismissedCycleId(cycleIdRef.current);
  }, []);

  // Drawing phase: deterministic room result + atomic real-wallet debit + wheel spin animation
  useEffect(() => {
    if (phase !== 'drawing') return;
    const activeCycleId = cycleIdRef.current;
    const currentRoundNumber = roundNumberRef.current;
    if (drawCycleRef.current === activeCycleId) return;
    drawCycleRef.current = activeCycleId;

    const result = pickDeterministicRoomResult(roomIdRef.current, activeCycleId);
    const voucherId = `r${activeCycleId}_${roomIdRef.current.slice(0, 10)}`;

    const placedAtLock = betsRef.current;
    const stakeAtLock = totalBet(placedAtLock);
    let walletDebitPromise: Promise<boolean> | undefined;

    if (stakeAtLock > 0) {
      // Immediately flush final bet snapshot to live room feed before draw
      pushLiveRoomState(placedAtLock, activeCycleId, true);

      const ticketId = `${voucherId}_${profileRef.current.id.slice(0, 12)}`;
      const lockedProfile = profileRef.current;
      const lockedRoomId = roomIdRef.current;
      const lockedSnapshot = getRoomCycleSnapshot();
      const msUntilResult = Math.max(
        500,
        (ROUND_SECONDS + DRAW_SECONDS + 1) * 1000 - lockedSnapshot.elapsedInCycleMs,
      );
      const predictedSettled = settleRound({
        roundNumber: currentRoundNumber,
        bets: placedAtLock,
        result,
        currentPot: localPotRef.current,
        config: JACKPOT_CONFIG,
      });
      const predictedAward = predictedSettled.win + predictedSettled.jackpot.payout;

      walletDebitPromise = debitGreddyCatBet({
        uid: lockedProfile.id,
        amount: stakeAtLock,
        roundNumber: currentRoundNumber,
        ticketId,
        betLabel: summarizeBetsLabel(placedAtLock),
      })
        .then(() => {
          setPendingWalletStake(0);
          if (pendingRoundRef.current?.cycleId === activeCycleId) {
            pendingRoundRef.current.walletDebitOk = true;
          }
          // Schedule payout outside React lifecycle so closing modal mid-spin still credits wins
          if (predictedAward > 0) {
            schedulePendingPayout(lockedProfile, {
              voucherId,
              cycleId: activeCycleId,
              roundNumber: currentRoundNumber,
              payout: predictedAward,
              jackpotWon: predictedSettled.jackpot.payout,
              outcome: result,
              outcomeName: getRoundResultMeta(result).name,
              roomId: lockedRoomId,
              dueAtMs: Date.now() + msUntilResult,
            });
          }
          return true;
        })
        .catch((err) => {
          setPendingWalletStake(0);
          betsRef.current = {};
          setBets({});
          pushLiveRoomState({}, activeCycleId, true);
          if (pendingRoundRef.current?.cycleId === activeCycleId) {
            pendingRoundRef.current.walletDebitOk = false;
          }
          const msg =
            err instanceof Error ? err.message : 'تعذر خصم الرهان من المحفظة، تم إلغاء رهان الجولة.';
          toastRef.current(msg, 'error');
          return false;
        });
    }

    const target = isComboKey(result)
      ? OUTCOMES.findIndex((o) => o.group === result)
      : getOutcomeIndex(result);
    const startIndex = lastLandedIndexRef.current;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const snapNow = getRoomCycleSnapshot();
    const remainingDrawMs = Math.max(
      400,
      (ROUND_SECONDS + DRAW_SECONDS) * 1000 - snapNow.elapsedInCycleMs,
    );
    const drawMs = reduceMotionRef.current ? Math.min(350, remainingDrawMs) : remainingDrawMs;

    pendingRoundRef.current = {
      cycleId: activeCycleId,
      roundNumber: currentRoundNumber,
      result,
      voucherId,
      walletDebitPromise,
      walletDebitOk: stakeAtLock === 0,
    };

    setWinner(null);

    const enterReveal = () => {
      lastLandedIndexRef.current = target;
      setLight(target);
      setWinner(result);
    };

    if (reduceMotionRef.current) {
      setLight(null);
      timers.push(setTimeout(() => setLight(target), 120));
      timers.push(setTimeout(enterReveal, drawMs));
    } else {
      const loops = drawMs >= 3200 ? 3 : drawMs >= 1600 ? 2 : 1;
      const sequence = buildDrawSequence(target, OUTCOMES.length, drawMs, loops, startIndex);
      for (const step of sequence) {
        timers.push(
          setTimeout(() => {
            setLight(step.index);
            if (step.at > 0) greddyCatSound.tick(step.progress);
          }, step.at),
        );
      }
      timers.push(setTimeout(enterReveal, drawMs));
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [phase, pushLiveRoomState]);

  // Revealing phase: lock spotlight on winning dish & launch flying gold coins toward wallet!
  useEffect(() => {
    if (phase !== 'revealing') return;
    const activeCycleId = cycleIdRef.current;
    const result =
      pendingRoundRef.current?.cycleId === activeCycleId
        ? pendingRoundRef.current.result
        : pickDeterministicRoomResult(roomIdRef.current, activeCycleId);

    const target = isComboKey(result)
      ? OUTCOMES.findIndex((o) => o.group === result)
      : getOutcomeIndex(result);
    lastLandedIndexRef.current = target;
    setLight(target);
    setWinner(result);

    if (coinsLaunchedCycleRef.current !== activeCycleId) {
      coinsLaunchedCycleRef.current = activeCycleId;
      const fb = getRoundVisualFeedback({ bets: betsRef.current, result });
      if (fb.hasPlayerWin && fb.totalWin > 0) {
        const winningKeys = Object.keys(fb.slotWins) as OutcomeId[];
        const bigWin =
          fb.totalWin >= 10_000 || (fb.totalBet > 0 && fb.totalWin >= fb.totalBet * 10);
        spawnFlyingCoins(winningKeys, fb.totalWin, bigWin);
        if (winVoicePlayedCycleRef.current !== activeCycleId) {
          winVoicePlayedCycleRef.current = activeCycleId;
          playCatAudio(bigWin ? 'bigWin' : 'win');
        }
      }
    }
  }, [phase, spawnFlyingCoins, playCatAudio]);

  // Result phase: settle round, credit real wallet, broadcast room winner entry, play result audio
  useEffect(() => {
    if (phase !== 'result') return;
    const activeCycleId = cycleIdRef.current;
    if (settledCycleRef.current === activeCycleId) return;
    settledCycleRef.current = activeCycleId;

    let cancelled = false;
    const runSettlement = async () => {
      const pending =
        pendingRoundRef.current?.cycleId === activeCycleId ? pendingRoundRef.current : null;
      const result =
        pending?.result ?? pickDeterministicRoomResult(roomIdRef.current, activeCycleId);
      const currentRoundNumber = pending?.roundNumber ?? roundNumberRef.current;
      const voucherId =
        pending?.voucherId ?? `r${activeCycleId}_${roomIdRef.current.slice(0, 10)}`;

      const target = isComboKey(result)
        ? OUTCOMES.findIndex((o) => o.group === result)
        : getOutcomeIndex(result);
      lastLandedIndexRef.current = target;
      setLight(target);
      setWinner(result);

      let walletDebitOk = pending ? pending.walletDebitOk : false;
      if (pending?.walletDebitPromise) {
        walletDebitOk = await pending.walletDebitPromise;
      }
      if (cancelled) return;

      const placed = !walletDebitOk ? {} : betsRef.current;

      const settled = settleRound({
        roundNumber: currentRoundNumber,
        bets: placed,
        result,
        currentPot: localPotRef.current,
        config: JACKPOT_CONFIG,
      });

      const totalAward = settled.win + settled.jackpot.payout;
      const isBigWin =
        totalAward > 0 &&
        (settled.jackpot.won ||
          totalAward >= 10_000 ||
          (settled.bet > 0 && totalAward >= settled.bet * 10));

      setPendingWalletStake(0);
      pendingRoundRef.current = null;
      setSettledRound(settled);
      setLastSettledCycleId(activeCycleId);

      // Launch flying coins & live cat victory meow if user skipped straight into result phase
      if (totalAward > 0 && coinsLaunchedCycleRef.current !== activeCycleId) {
        coinsLaunchedCycleRef.current = activeCycleId;
        const winKeys = settled.breakdown.filter((r) => r.isWinner && r.win > 0).map((r) => r.key);
        spawnFlyingCoins(winKeys, totalAward, isBigWin);
      }
      if (totalAward > 0 && winVoicePlayedCycleRef.current !== activeCycleId) {
        winVoicePlayedCycleRef.current = activeCycleId;
        playCatAudio(isBigWin ? 'bigWin' : 'win');
      }

      if (walletDebitOk && totalAward > 0) {
        const winRecord = { roundId: activeCycleId, amount: totalAward, outcome: result };
        localLastWinRef.current = winRecord;
        setLocalLastWin(winRecord);
        pushLiveRoomState(placed, activeCycleId, true, winRecord);

        const outcomeName = getRoundResultMeta(result).name;
        void settleGreddyPayoutOnce(profileRef.current, {
          voucherId,
          cycleId: activeCycleId,
          roundNumber: currentRoundNumber,
          payout: totalAward,
          jackpotWon: settled.jackpot.payout,
          outcome: result,
          outcomeName,
          roomId: roomIdRef.current,
          dueAtMs: Date.now(),
        }).catch(() => {
          toastRef.current('حدث خطأ مؤقت أثناء إضافة الأرباح للمحفظة، ستُضاف تلقائياً.', 'error');
        });
      }

      recordRoundRef.current(
        {
          roundNumber: currentRoundNumber,
          at: Date.now(),
          result,
          bet: settled.bet,
          win: settled.win,
          ...(settled.jackpot.payout > 0 ? { jackpotWin: settled.jackpot.payout } : {}),
        },
        placed,
        settled.jackpot.nextPot,
      );

      // Only play subtle synth loss tone on non-winning rounds; winning rounds play the real cat cheer <audio>
      if (totalAward <= 0) {
        greddyCatSound.roundResult(false, false);
      }
    };

    void runSettlement();
    return () => {
      cancelled = true;
    };
  }, [phase, pushLiveRoomState, spawnFlyingCoins, playCatAudio]);

  const resultSeconds = Math.max(0, Math.ceil(resultRemainingMs / 1000));
  const resultProgressScale = Math.max(
    0,
    Math.min(1, resultRemainingMs / (RESULT_SECONDS * 1000)),
  );
  const showResultModal =
    Boolean(settledRound) &&
    ((phase === 'result' && resultDismissedCycleId !== cycleId) || detailsOpen);

  // Live room participation aggregates (per-dish bets, live room bettors list, hottest dish, top round winners)
  const {
    roomDishTotals,
    roomTotalBet,
    roomBettorsCount,
    roomLiveBettors,
    hottestDish,
    topRoundWinners,
  } = useMemo(() => {
    const dishTotals: Record<OutcomeId, number> = {
      chicken: 0,
      pepper: 0,
      goat: 0,
      tomato: 0,
      fish: 0,
      corn: 0,
      shrimp: 0,
      carrot: 0,
    };
    const bettorsList: Array<{
      userId: string;
      displayName: string;
      avatarUrl: string;
      totalStake: number;
      isMe: boolean;
    }> = [];

    // Aggregate other players in the room for the current synchronized cycle
    for (const entry of roomBetDocs) {
      if (!entry || entry.userId === profile.id) continue;
      if (entry.roundId !== cycleId) continue;
      let playerSum = 0;
      for (const o of OUTCOMES) {
        const v = entry.bets?.[o.id] ?? 0;
        if (typeof v === 'number' && v > 0) {
          dishTotals[o.id] += v;
          playerSum += v;
        }
      }
      if (playerSum > 0) {
        bettorsList.push({
          userId: entry.userId,
          displayName: entry.displayName || 'لاعب',
          avatarUrl: entry.avatarUrl || '',
          totalStake: playerSum,
          isMe: false,
        });
      }
    }

    // Merge local player's optimistic bets for 0ms instant response
    let mySum = 0;
    for (const o of OUTCOMES) {
      const myAmt = bets[o.id] ?? 0;
      if (myAmt > 0) {
        dishTotals[o.id] += myAmt;
        mySum += myAmt;
      }
    }
    if (mySum > 0) {
      bettorsList.push({
        userId: profile.id,
        displayName: profile.displayName || 'أنت',
        avatarUrl: profile.avatarUrl || '',
        totalStake: mySum,
        isMe: true,
      });
    }

    bettorsList.sort((a, b) => b.totalStake - a.totalStake);

    let totalPool = 0;
    let hotId: OutcomeId | null = null;
    let hotAmount = 0;
    for (const o of OUTCOMES) {
      const amt = dishTotals[o.id];
      totalPool += amt;
      if (amt > hotAmount) {
        hotAmount = amt;
        hotId = o.id;
      }
    }

    // Build live top 3 winners for the latest settled cycle across the ENTIRE app
    const winnerCycle = phase === 'result' ? cycleId : lastSettledCycleId;
    const winnersMap = new Map<string, RoomWinnerEntry>();
    for (const entry of globalRoundWinners) {
      if (
        entry &&
        entry.roundId === winnerCycle &&
        typeof entry.amount === 'number' &&
        entry.amount > 0
      ) {
        winnersMap.set(entry.userId, {
          userId: entry.userId,
          displayName: entry.displayName || 'لاعب',
          avatarUrl: entry.avatarUrl || '',
          amount: entry.amount,
          outcome: entry.outcome || '',
          isMe: entry.userId === profile.id,
        });
      }
    }
    for (const entry of roomBetDocs) {
      if (
        entry &&
        entry.lastWinRoundId === winnerCycle &&
        typeof entry.lastWinAmount === 'number' &&
        entry.lastWinAmount > 0
      ) {
        const prev = winnersMap.get(entry.userId);
        if (!prev || entry.lastWinAmount > prev.amount) {
          winnersMap.set(entry.userId, {
            userId: entry.userId,
            displayName: entry.displayName || 'لاعب',
            avatarUrl: entry.avatarUrl || '',
            amount: entry.lastWinAmount,
            outcome: entry.lastWinOutcome || '',
            isMe: entry.userId === profile.id,
          });
        }
      }
    }
    if (localLastWin && localLastWin.roundId === winnerCycle && localLastWin.amount > 0) {
      winnersMap.set(profile.id, {
        userId: profile.id,
        displayName: profile.displayName || 'أنت',
        avatarUrl: profile.avatarUrl || '',
        amount: localLastWin.amount,
        outcome: localLastWin.outcome,
        isMe: true,
      });
    }

    const sortedWinners = Array.from(winnersMap.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);

    return {
      roomDishTotals: dishTotals,
      roomTotalBet: totalPool,
      roomBettorsCount: bettorsList.length,
      roomLiveBettors: bettorsList.slice(0, 6),
      hottestDish: hotId && hotAmount > 0 ? { id: hotId, amount: hotAmount } : null,
      topRoundWinners: sortedWinners,
    };
  }, [roomBetDocs, globalRoundWinners, profile.id, profile.displayName, profile.avatarUrl, cycleId, bets, phase, lastSettledCycleId, localLastWin]);

  const total = totalBet(bets);
  const selectedOptionsCount = countSelectedOptions(bets);
  const stats = calcRoundStats(history, now);
  const todayWin = stats.todayWin;
  const bestLocalWin = stats.bestWin;
  const displayedRoundNumber = settledRound?.roundNumber ?? roundNumber;

  const winnerMeta = settledRound ? getRoundResultMeta(settledRound.winner) : null;
  const visualFeedback = getRoundVisualFeedback({
    bets,
    result: winner,
    settled: settledRound,
  });
  const isSettledWin = visualFeedback.hasPlayerWin;
  const settledTotalAward = settledRound ? settledRound.win + settledRound.jackpot.payout : 0;
  const isSettledBigWin = Boolean(
    settledRound &&
      isSettledWin &&
      (settledRound.jackpot.won ||
        settledTotalAward >= 10_000 ||
        (settledRound.bet > 0 && settledTotalAward >= settledRound.bet * 10)),
  );
  const isRevealBigWin = Boolean(
    visualFeedback.hasPlayerWin &&
      (visualFeedback.totalWin >= 10_000 ||
        (visualFeedback.totalBet > 0 && visualFeedback.totalWin >= visualFeedback.totalBet * 10)),
  );

  // Expressive live Cat Mood state
  const catMood: CatMood = useMemo(() => {
    if (phase === 'revealing' || phase === 'result') {
      if (visualFeedback.hasPlayerWin) {
        return isSettledBigWin || isRevealBigWin ? 'big-win' : 'win';
      }
      if (visualFeedback.totalBet > 0 || total > 0) return 'loss';
      return catMeowNotice ? 'bet-happy' : 'idle';
    }
    if (phase === 'drawing') return 'drawing';
    if (phase === 'betting' && left <= 3 && left > 0) return 'urgent';
    if (catBetHappy || catMeowNotice) return 'bet-happy';
    return 'idle';
  }, [phase, visualFeedback.hasPlayerWin, visualFeedback.totalBet, isSettledBigWin, isRevealBigWin, total, left, catBetHappy, catMeowNotice]);

  const catMoodCallout = useMemo(() => {
    if (catMeowNotice && catMood !== 'win' && catMood !== 'big-win') {
      return '🐾 مياو~!';
    }
    switch (catMood) {
      case 'big-win':
        return '👑 مياو! فوز أسطوري!';
      case 'win':
        return '🎉 مياو! يا سلام!';
      case 'urgent':
        return left === 1 ? '⚡ أطلق العجلة!' : `🔥 آخر ${left}ث!`;
      case 'drawing':
        return '👀 ترقّب...';
      case 'bet-happy':
        return '✨ حظ سعيد!';
      case 'loss':
        return '💪 الجاية لك!';
      default:
        return null;
    }
  }, [catMood, left, catMeowNotice]);

  const animatedWin = useAnimatedNumber(
    settledTotalAward,
    showResultModal && Boolean(settledRound),
    reduceMotion,
  );
  const animatedNet = useAnimatedNumber(
    settledRound?.net ?? 0,
    showResultModal && Boolean(settledRound),
    reduceMotion,
  );
  const placeAnimSlot: 'a' | 'b' | null =
    justPlaced && !reduceMotion ? (justPlaced.seq % 2 === 0 ? 'a' : 'b') : null;

  const handlePetCat = () => {
    unlockCatAudioElements();
    playCatAudio('meow');
    if (catMeowTimerRef.current) clearTimeout(catMeowTimerRef.current);
    setCatMeowNotice(true);
    catMeowTimerRef.current = setTimeout(() => setCatMeowNotice(false), 760);
  };

  const toggleSound = () => {
    const next = !preferences.soundEnabled;
    setPreferences({ soundEnabled: next });
    greddyCatSound.setEnabled(next);
    if (next) {
      greddyCatSound.unlock();
      playCatAudio('meow', true);
    } else {
      stopAllCatAudio();
    }
  };

  const place = (key: BetKey) => {
    greddyCatSound.unlock();
    const attempt = applyBetChange({
      bets: betsRef.current,
      key,
      chip,
      mode: 'add',
      coins: displayedCoinsRef.current,
      secondsLeft: leftRef.current,
      spinning: phaseRef.current !== 'betting',
    });
    if (!attempt.ok) {
      greddyCatSound.rejected();
      if (attempt.reason === 'insufficient') {
        toast('رصيد المحفظة غير كافٍ — اختر رقاقة أصغر', 'error');
      } else if (attempt.message) {
        toast(attempt.message, 'error');
      }
      return;
    }
    commitBets(attempt.nextBets, attempt.coinDelta);
    triggerPlatePulse(key, attempt.coinDelta);
    greddyCatSound.betPlaced();
  };

  const repeat = () => {
    greddyCatSound.unlock();
    const amount = totalBet(lastBets);
    if (!amount) {
      toast('لا يوجد رهان سابق للتكرار', 'gold');
      return;
    }
    if (!canBet(leftRef.current, phaseRef.current !== 'betting')) {
      greddyCatSound.rejected();
      toast('تم إغلاق الرهان لهذه الجولة', 'error');
      return;
    }
    const next = updateBets(betsRef.current, lastBets);
    if (!next) {
      greddyCatSound.rejected();
      toast(BET_LIMIT_MESSAGE, 'error');
      return;
    }
    if (displayedCoinsRef.current < amount) {
      greddyCatSound.rejected();
      toast('رصيد المحفظة غير كافٍ لتكرار الرهان', 'error');
      return;
    }
    commitBets(next, amount, true);
    greddyCatSound.betPlaced();
    toast(`تم تكرار الرهان (${formatCoins(amount)})`, 'success');
  };

  const clearBets = () => {
    greddyCatSound.unlock();
    if (!openRef.current) return;
    if (totalBet(betsRef.current) <= 0) return;
    betsRef.current = {};
    displayedCoinsRef.current = walletBalanceRef.current;
    setPendingWalletStake(0);
    setBets({});
    pushLiveRoomState({}, cycleIdRef.current, true);
    greddyCatSound.betRefunded();
    toast('تم مسح رهانات هذه الجولة', 'gold');
  };

  const hubCircumference = 2 * Math.PI * 46;
  const hubProgress =
    phase === 'betting'
      ? Math.max(0, Math.min(1, left / ROUND_SECONDS))
      : phase === 'drawing'
        ? 1
        : 0;
  const hubDashOffset = hubCircumference * (1 - hubProgress);
  const beamIndex =
    phase === 'drawing'
      ? light
      : phase === 'revealing' && winner && !isComboKey(winner)
        ? getOutcomeIndex(winner)
        : phase === 'revealing'
          ? light
          : null;

  const comboLit = (key: ComboKey) =>
    phase === 'drawing' && light !== null && OUTCOMES[light]?.group === key;
  const comboWinner = (key: ComboKey) => winner !== null && isComboWinner(key, winner);

  const shareResult = async () => {
    if (!settledRound) return;
    const meta = getRoundResultMeta(settledRound.winner);
    const message =
      `نتيجة Greddy Cat في غرفة ${roomTitle} — الجولة ${settledRound.roundNumber}: ` +
      `${meta.name}${meta.isCombo ? ' (مجموعة كاملة)' : `، المضاعف ${meta.multiplier}x`}. ` +
      `رهاني ${formatCoins(settledRound.bet)}، ربحي ${formatCoins(settledRound.win)}، ` +
      `وصافي الجولة ${formatSignedCoins(settledRound.net)} عملة.`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        toast('تم نسخ نتيجة الجولة إلى الحافظة', 'success');
        return;
      }
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        toast('تم نسخ نتيجة الجولة إلى الحافظة', 'success');
      } else {
        toast(message, 'gold');
      }
    } catch {
      toast('تعذّرت مشاركة النتيجة حالياً', 'error');
    }
  };

  const handleResetHistory = () => {
    greddyCatSound.unlock();
    betsRef.current = {};
    setPendingWalletStake(0);
    pendingRoundRef.current = null;
    drawCycleRef.current = null;
    settledCycleRef.current = null;
    coinsLaunchedCycleRef.current = null;
    winVoicePlayedCycleRef.current = null;
    lastLandedIndexRef.current = 0;
    stopAllCatAudio();
    setBets({});
    setAutoRepeat(false);
    setWinner(null);
    setSettledRound(null);
    setLocalLastWin(null);
    setLight(null);
    setDetailsOpen(false);
    setFlyingCoins([]);
    pushLiveRoomState({}, cycleIdRef.current, true, { roundId: 0, amount: 0, outcome: '' });
    resetLocalStats();
    setShowSettings(false);
    toast('تم مسح سجل الجولات والإحصائيات', 'success');
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-3"
      onClick={onClose}
    >
      <div
        ref={stageRef}
        className="greddy-cat-stage relative w-full max-w-[440px] max-h-[94dvh] sm:max-h-[90dvh] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.8)] border border-amber-300/40 flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={unlockCatAudioElements}
      >
        {/* Live HTML <audio> Elements: Real Recorded Cat Meow & Victory Celebration Cheers */}
        <audio
          ref={catMeowAudioRef}
          src={voiceClips.meowUrl}
          preload="auto"
          playsInline
          onError={() => handleCatAudioFallback('meowUrl')}
          className="hidden"
          aria-hidden="true"
        />
        <audio
          ref={catWinAudioRef}
          src={voiceClips.winUrl}
          preload="auto"
          playsInline
          onError={() => handleCatAudioFallback('winUrl')}
          className="hidden"
          aria-hidden="true"
        />
        <audio
          ref={catBigWinAudioRef}
          src={voiceClips.bigWinUrl}
          preload="auto"
          playsInline
          onError={() => handleCatAudioFallback('bigWinUrl')}
          className="hidden"
          aria-hidden="true"
        />
        {/* Flying Gold Coins Overlay (Winning Dish -> Wallet Balance Pill) */}
        {flyingCoins.length > 0 && !reduceMotion && (
          <div className="farm-coin-flight-layer" aria-hidden="true">
            {flyingCoins.map((c) => (
              <span
                key={c.id}
                className="farm-flying-coin"
                style={
                  {
                    left: `${c.startX}px`,
                    top: `${c.startY}px`,
                    '--fly-dx': `${c.dx}px`,
                    '--fly-dy': `${c.dy}px`,
                    '--fly-mid-x': `${c.midX}px`,
                    '--fly-mid-y': `${c.midY}px`,
                    '--fly-delay': `${c.delayMs}ms`,
                    '--fly-dur': `${c.durationMs}ms`,
                    '--fly-scale': c.scale,
                    '--fly-spin': `${c.spinDeg}deg`,
                  } as CSSProperties
                }
              >
                <img src={COIN_ART} alt="" draggable={false} />
              </span>
            ))}
          </div>
        )}

        {/* Royal Sapphire-Navy Room Betting Header (Matches Reference Top Strip) */}
        <div className="gc-room-header shrink-0" dir="rtl">
          <div className="gc-room-header-top">
            <div className="gc-room-title-wrap">
              <span className="gc-room-title-text">قائمة وضع الرهان في الغرفة</span>
              <span className="gc-room-title-meta">
                <Users size={11} />
                <bdi dir="ltr">{roomBettorsCount}</bdi>
                {roomTotalBet > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <bdi dir="ltr">{formatCoins(roomTotalBet)}</bdi>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div
                ref={walletPillRef}
                className={cn(
                  'gc-wallet-pill relative flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-black text-amber-100 tabular-nums',
                  walletAbsorbBonus && !reduceMotion && 'is-absorbing',
                )}
                title={`${roomTitle} · رصيد المحفظة`}
              >
                <img src={COIN_ART} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                <span dir="ltr">{formatCoins(displayedCoins)}</span>
                {walletAbsorbBonus && !reduceMotion && (
                  <span
                    key={walletAbsorbBonus.seq}
                    className="gc-wallet-gain-pop"
                    dir="ltr"
                    aria-hidden="true"
                  >
                    +{formatCoins(walletAbsorbBonus.amount)}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق اللعبة"
                className="gc-close-btn w-7 h-7 rounded-full flex items-center justify-center text-sky-100 transition-transform active:scale-95 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Room Bettors Numbered Slots Strip */}
          <div className="gc-room-bettors-strip" aria-label="اللاعبون المراهنون حالياً في الروم">
            {Array.from({ length: Math.max(2, roomLiveBettors.length) }, (_, idx) => {
              const bettor = roomLiveBettors[idx];
              return (
                <div
                  key={bettor ? bettor.userId : `empty-slot-${idx}`}
                  className={cn(
                    'gc-bettor-slot',
                    bettor && 'is-active',
                    bettor?.isMe && 'is-me',
                  )}
                >
                  <span className="gc-bettor-rank">{idx + 1}</span>
                  {bettor ? (
                    <>
                      <span className="gc-bettor-avatar">
                        {bettor.avatarUrl ? (
                          <img src={bettor.avatarUrl} alt={bettor.displayName} />
                        ) : (
                          <UserRound size={11} />
                        )}
                      </span>
                      <span className="gc-bettor-name">{bettor.displayName}</span>
                      <strong className="gc-bettor-stake" dir="ltr">
                        <img src={COIN_ART} alt="" />
                        {formatCoins(bettor.totalStake)}
                      </strong>
                    </>
                  ) : (
                    <span className="gc-bettor-placeholder">بانتظار رهان...</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable Game Stage */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          <div
            className="farm-scene"
            style={{ backgroundImage: `url(${LANDSCAPE_ART})` }}
          >
            {/* Bright Open-Sky Tools, Mode Capsule & Round Counter Row */}
            <div className="farm-game-tools" dir="ltr">
              <div className="farm-tool-icons">
                <button type="button" aria-label="المساعدة والقواعد" onClick={() => setShowHelp(true)}>
                  <CircleHelp />
                </button>
                <button
                  type="button"
                  aria-label={preferences.soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
                  aria-pressed={preferences.soundEnabled}
                  onClick={toggleSound}
                >
                  {preferences.soundEnabled ? <Volume2 /> : <VolumeX />}
                </button>
                <button type="button" aria-label="الإعدادات" onClick={() => setShowSettings(true)}>
                  <Settings />
                </button>
                <button type="button" aria-label="سجل الرهانات" onClick={() => setShowLog(true)}>
                  <CalendarDays />
                </button>
              </div>

              <div className="farm-mode-switch" role="group" aria-label="وضع العرض">
                <button
                  type="button"
                  aria-pressed={advanced}
                  data-locked={!isAdvancedUnlocked}
                  className={cn(
                    advanced ? 'farm-mode-active' : '',
                    !isAdvancedUnlocked && 'farm-mode-locked',
                  )}
                  onClick={() => handleToggleAdvanced(true)}
                  title={
                    !isAdvancedUnlocked
                      ? 'الوضع المتقدم مقفل — اضغط لعرض متطلبات الفتح'
                      : 'تفعيل الوضع المتقدم'
                  }
                >
                  {!isAdvancedUnlocked && <Lock size={10} className="inline-block me-1 text-amber-200" />}
                  متقدم
                </button>
                <button
                  type="button"
                  aria-pressed={!advanced}
                  className={!advanced ? 'farm-mode-active' : ''}
                  onClick={() => handleToggleAdvanced(false)}
                >
                  عادي
                </button>
              </div>

              <div className="farm-round-pill" dir="rtl" title={`جولة رقم ${displayedRoundNumber}`}>
                <span>جولة</span>
                <b dir="ltr">{displayedRoundNumber}</b>
              </div>
            </div>

            {/* Jackpot Crest + Trophy (Left) & Player Avatar (Right) Flanking Open Sky */}
            <div className="farm-jackpot-row" dir="ltr">
              <div className="farm-jackpot-left">
                <div className="farm-jackpot" dir="rtl">
                  <span className="farm-jackpot-title">
                    <Crown size={10} /> JACKPOT
                  </span>
                  <b dir="ltr">{formatCoins(bestLocalWin > 0 ? bestLocalWin : localPot)}</b>
                </div>

                <button
                  type="button"
                  className="farm-trophy"
                  aria-label="عرض سجل الأرباح"
                  onClick={() => setShowLog(true)}
                >
                  <Trophy size={15} />
                </button>
              </div>

              <span className="farm-player" aria-label={profile.displayName} title={profile.displayName}>
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.displayName} />
                ) : (
                  <UserRound size={16} />
                )}
              </span>
            </div>

            {/* Advanced Mode banner */}
            {advanced && isAdvancedUnlocked && (
              <div className="farm-advanced-banner" dir="rtl">
                <div className="farm-adv-badge">
                  <Sparkles size={11} className="text-amber-300" />
                  <span>الوضع المتقدم</span>
                </div>
                <span className="farm-adv-hint">نسب الاحتمالات ظاهرة على الأطباق</span>
                <button
                  type="button"
                  className="farm-adv-sheet-btn"
                  onClick={() => setShowOddsTable(true)}
                >
                  جدول النسب
                </button>
              </div>
            )}

            {/* Sunny Carnival Farm Wheel */}
            <section className="farm-board" aria-label="عجلة Greddy Cat">
              <div className="farm-leg farm-leg-left" aria-hidden />
              <div className="farm-leg farm-leg-right" aria-hidden />

              {/* Dynamic radial spotlight beam targeting active dish during draw */}
              {beamIndex !== null && (
                <div
                  className={cn(
                    'farm-spotlight-beam',
                    phase === 'revealing' && 'is-locked',
                  )}
                  style={{ transform: `rotate(${beamIndex * 45 - 90}deg)` }}
                  aria-hidden
                />
              )}

              {OUTCOMES.map((_, index) => (
                <div
                  key={index}
                  className="farm-spoke"
                  style={{ transform: `rotate(${index * 45 - 90}deg)` }}
                  aria-hidden
                />
              ))}

              {OUTCOMES.map((outcome, index) => {
                const angle = ((index * 45 - 90) * Math.PI) / 180;
                const currentBet = bets[outcome.id] ?? 0;
                const roomPlateTotal = roomDishTotals[outcome.id] ?? 0;
                const isHotPlate = hottestDish?.id === outcome.id && roomPlateTotal > 0;
                const isHighlighted = light === index;
                const isWinner = winner !== null && isOutcomeWinner(outcome.id, winner);
                const slotWin = visualFeedback.slotWins[outcome.id] ?? 0;
                const isPlayerWinSlot = isWinner && slotWin > 0;
                const isCalmWinnerSlot = isWinner && !isPlayerWinSlot;
                const isConfirming = placeAnimSlot !== null && justPlaced?.key === outcome.id;

                return (
                  <button
                    key={outcome.id}
                    ref={(el) => {
                      plateRefs.current[outcome.id] = el;
                    }}
                    type="button"
                    aria-disabled={!open}
                    aria-label={`${outcome.name}، ${outcome.multiplier} أضعاف، رهان الروم ${roomPlateTotal}، رهانك ${currentBet}`}
                    onClick={() => place(outcome.id)}
                    className={cn(
                      'farm-plate',
                      outcome.group === 'pizza' ? 'is-meat' : 'is-veggie',
                      open && !reduceMotion && 'active:scale-95',
                      isHotPlate && !isHighlighted && !isWinner && 'is-hot',
                      phase === 'drawing' && isHighlighted && 'is-lit',
                      isPlayerWinSlot &&
                        (reduceMotion
                          ? 'is-winner is-player-win'
                          : 'is-winner is-player-win gc-animate-winner-burst'),
                      isCalmWinnerSlot && 'is-winner-calm',
                      currentBet > 0 && !isHighlighted && !isWinner && 'has-bet',
                      isConfirming && (placeAnimSlot === 'a' ? 'is-confirm-a' : 'is-confirm-b'),
                    )}
                    style={{
                      left: `${50 + Math.cos(angle) * 37.5}%`,
                      top: `${50 + Math.sin(angle) * 37.5}%`,
                    }}
                  >
                    {isHotPlate && !isPlayerWinSlot && (
                      <span className="farm-hot-badge" title="الأكثر إقبالاً في الروم" aria-hidden="true">
                        Hot
                      </span>
                    )}
                    <img
                      src={ART[outcome.id]}
                      alt={outcome.name}
                      className="farm-food"
                      draggable={false}
                    />
                    <span className="farm-multiplier" dir="rtl">
                      {outcome.multiplier} أضعاف
                      {advanced && (
                        <em className="farm-chance" dir="ltr"> {getOutcomeChancePercent(outcome.id)}%</em>
                      )}
                    </span>
                    <span
                      className={cn('farm-bet-value', roomPlateTotal > 0 && 'has-room-bets')}
                      dir="ltr"
                      title={`إجمالي رهان الروم على ${outcome.name}`}
                    >
                      <span>{formatCoins(roomPlateTotal)}</span>
                    </span>
                    {currentBet > 0 && (
                      <span className="farm-my-bet" dir="rtl">
                        أنت: {formatCoins(currentBet)}
                      </span>
                    )}
                    {isPlayerWinSlot && (
                      <span className="farm-win-badge" dir="ltr" aria-hidden="true">
                        +{formatCoins(slotWin)}
                      </span>
                    )}
                    {isConfirming && justPlaced && (
                      <span
                        key={justPlaced.seq}
                        className="farm-bet-delta"
                        dir="ltr"
                        aria-hidden="true"
                      >
                        +{formatCoins(justPlaced.delta)}
                      </span>
                    )}
                  </button>
                );
              })}

              <div
                className={cn(
                  'farm-hub',
                  phase === 'drawing' && 'is-drawing',
                  `is-cat-${catMood}`,
                )}
              >
                {/* Live SVG radial countdown progress ring */}
                <svg className="farm-hub-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle className="farm-hub-ring-track" cx="50" cy="50" r="46" />
                  <circle
                    className={cn(
                      'farm-hub-ring-fill',
                      phase === 'betting' && left <= 3 && 'is-urgent',
                      phase === 'drawing' && 'is-drawing',
                    )}
                    cx="50"
                    cy="50"
                    r="46"
                    strokeDasharray={hubCircumference}
                    strokeDashoffset={hubDashOffset}
                  />
                </svg>

                {Array.from({ length: 12 }, (_, index) => {
                  const angle = (index * Math.PI) / 6;
                  return (
                    <span
                      key={index}
                      className={cn(
                        'farm-bulb',
                        index % 2 === 0 ? 'is-even' : 'is-odd',
                        (phase === 'drawing' || phase === 'revealing' || catMood === 'urgent') &&
                          !reduceMotion &&
                          'is-drawing',
                      )}
                      style={{
                        left: `${48 + 47 * Math.cos(angle)}%`,
                        top: `${48 + 47 * Math.sin(angle)}%`,
                      }}
                    />
                  );
                })}

                {/* Interactive Cat Mood Aura, Big-Win Crown & Emotion Callout */}
                {(catMood === 'urgent' || catMood === 'win' || catMood === 'big-win') &&
                  !reduceMotion && (
                    <span className={cn('farm-cat-aura', `is-${catMood}`)} aria-hidden="true" />
                  )}

                {catMood === 'big-win' && (
                  <span className="farm-cat-crown" aria-hidden="true">
                    <Crown size={16} />
                  </span>
                )}

                {catMoodCallout && (
                  <span
                    key={`${catMood}-${catMood === 'urgent' ? left : 's'}`}
                    className={cn('farm-cat-callout', `is-${catMood}`)}
                    dir="rtl"
                  >
                    {catMoodCallout}
                  </span>
                )}

                <button
                  type="button"
                  onClick={handlePetCat}
                  aria-label="تفاعل مع القط لسماع صوته"
                  className="farm-hub-cat-trigger"
                >
                  <img
                    src={CAT_ART}
                    alt="Greddy Cat"
                    className={cn(
                      'farm-hub-cat',
                      !reduceMotion && 'is-alive',
                      !reduceMotion && `is-mood-${catMood}`,
                    )}
                    draggable={false}
                  />
                </button>
                <div className="farm-clock">
                  <span>
                    {phase === 'betting'
                      ? left <= 3
                        ? 'أغلق قريبًا'
                        : 'حدد الوقت'
                      : phase === 'drawing'
                        ? 'النتيجة قادمة'
                        : phase === 'revealing'
                          ? 'وقت العرض'
                          : 'النتيجة'}
                  </span>
                  {phase === 'betting' ? (
                    <b
                      key={`bet-${left}`}
                      className={cn(!reduceMotion && 'gc-animate-tick', left <= 3 && 'is-urgent')}
                    >
                      {left}s
                    </b>
                  ) : phase === 'drawing' ? (
                    <b
                      key={`draw-${drawLeft}`}
                      className={cn(!reduceMotion && 'gc-animate-tick', 'is-drawing-clock')}
                    >
                      {drawLeft}s
                    </b>
                  ) : winner ? (
                    <img src={ART[winner]} alt={getRoundResultMeta(winner).name} />
                  ) : null}
                </div>
              </div>
            </section>

            {/* Food-group indicator emblems (Salata = veggies, Pizza = meats) */}
            <section dir="ltr" className="farm-combos" aria-label="مجموعات الأطعمة">
              {COMBO_KEYS.map((key) => {
                const isComboWin = comboWinner(key);
                return (
                  <div
                    key={key}
                    aria-label={`${COMBOS[key].name} — ${COMBOS[key].desc}`}
                    className={cn(
                      'farm-combo',
                      `is-${key}`,
                      comboLit(key) && 'is-lit',
                      isComboWin &&
                        (visualFeedback.hasPlayerWin
                          ? 'is-winner is-player-win'
                          : 'is-winner-calm'),
                    )}
                  >
                    <img src={ART[key]} alt={COMBOS[key].name} draggable={false} />
                    <span dir="rtl">{COMBOS[key].name}</span>
                  </div>
                );
              })}
            </section>

            {/* Honey-Wood Betting Control Counter (Matches Reference Counter) */}
            <section className="farm-table">
              <div className={cn('farm-controls-group', !open && 'is-locked')}>
                <div className="farm-auto-row" dir="rtl">
                  <button
                    type="button"
                    className={cn('farm-toggle', autoRepeat && 'is-on')}
                    aria-label="وضع الرهان التلقائي"
                    aria-pressed={autoRepeat}
                    onClick={() => setAutoRepeat((value) => !value)}
                  >
                    <span />
                  </button>
                  <span>وضع الرهان التلقائي (متابعة الجولة السابقة)</span>
                  {open && total > 0 && (
                    <button
                      type="button"
                      onClick={clearBets}
                      className="farm-clear-btn"
                      aria-label="مسح رهانات الجولة"
                    >
                      <Eraser className="w-3 h-3" />
                      مسح
                    </button>
                  )}
                  <small className="farm-opt-count" dir="ltr" title="الأطباق المختارة">
                    {selectedOptionsCount}/{MAX_BET_OPTIONS}
                  </small>
                </div>

                <div className="farm-chip-row" dir="ltr">
                  <button
                    type="button"
                    aria-label="تكرار الرهان السابق"
                    onClick={repeat}
                    disabled={!open || totalBet(lastBets) === 0}
                    className="farm-chip is-repeat"
                  >
                    <span className="farm-repeat-badge">
                      <RotateCcw className="w-4 h-4" />
                    </span>
                    <span className="farm-chip-label">وضع رهان</span>
                  </button>

                  {[...CHIPS].reverse().map((amount) => {
                    const isSelected = chip === amount;
                    const isChipConfirming = isSelected && placeAnimSlot !== null;
                    return (
                      <button
                        key={amount}
                        type="button"
                        aria-label={`رقاقة ${amount}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          greddyCatSound.unlock();
                          setChip(amount);
                        }}
                        className={cn(
                          'farm-chip',
                          getChipTierClass(amount),
                          isSelected && 'is-selected',
                          isChipConfirming &&
                            (placeAnimSlot === 'a' ? 'is-chip-confirm-a' : 'is-chip-confirm-b'),
                        )}
                      >
                        <img src={COIN_ART} alt="" />
                        <span className="farm-chip-label">{amount}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="farm-stats farm-table-stats" dir="rtl">
                <div
                  className={cn(
                    'farm-stat',
                    placeAnimSlot !== null &&
                      (placeAnimSlot === 'a' ? 'is-balance-confirm-a' : 'is-balance-confirm-b'),
                  )}
                >
                  <span>العملات المتبقية</span>
                  <strong>
                    <img src={COIN_ART} alt="" />
                    <bdi dir="ltr">{formatCoins(displayedCoins)}</bdi>
                  </strong>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLog(true)}
                  className="farm-stat farm-stat-log"
                >
                  <ScrollText size={15} /> سجلي
                </button>

                <div className="farm-stat">
                  <span>فائز اليوم</span>
                  <strong>
                    <img src={COIN_ART} alt="" />
                    <bdi dir="ltr">{formatCoins(todayWin)}</bdi>
                  </strong>
                </div>
              </div>
            </section>
          </div>

          {/* Royal Velvet-Crimson Stage Bottom & History Rail */}
          <section className="farm-bottom">
            <div className="farm-history" dir="rtl">
              <b>النتائج:</b>
              <div className="farm-history-items">
                {results.length ? (
                  results.slice(0, 10).map((result, index) => (
                    <span key={`${index}-${result}`} className="farm-history-item">
                      <img src={ART[result]} alt={getRoundResultMeta(result).name} />
                      {index === 0 && <small>جديد</small>}
                    </span>
                  ))
                ) : (
                  <span className="farm-empty-history">لا توجد نتائج مسجلة بعد</span>
                )}
              </div>
            </div>

            {/* Live Top 3 Winners of the Round across the entire app */}
            <div className="farm-room-winners" dir="rtl">
              <div className="farm-rw-head">
                <span className="farm-rw-title">
                  <Trophy size={12} className="text-amber-300" />
                  أفضل 3 رابحين بالجولة في التطبيق
                </span>
                <span className="farm-rw-live-badge">مباشر</span>
              </div>

              {topRoundWinners.length > 0 ? (
                <div className="farm-rw-list">
                  {topRoundWinners.slice(0, 3).map((entry, idx) => (
                    <div
                      key={entry.userId}
                      className={cn(
                        'farm-rw-row',
                        idx === 0 && 'is-first',
                        entry.isMe && 'is-me',
                      )}
                    >
                      <span className={cn('farm-rw-medal', `is-rank-${idx + 1}`)}>
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                      </span>
                      <span className="farm-rw-avatar">
                        {entry.avatarUrl ? (
                          <img src={entry.avatarUrl} alt={entry.displayName} />
                        ) : (
                          <UserRound size={12} />
                        )}
                      </span>
                      <b className="farm-rw-name">
                        {entry.displayName}
                        {entry.isMe && <small> (أنت)</small>}
                      </b>
                      <strong className="farm-rw-amount" dir="ltr">
                        <img src={COIN_ART} alt="" />+{formatCoins(entry.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="farm-rw-empty">لم يُسجَّل رابحون في الجولة الأخيرة بالتطبيق بعد — كن الأول!</p>
              )}
            </div>

            <div className="farm-rank" dir="rtl">
              <span>ملخصك</span>
              <span className="farm-rank-avatar">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.displayName} />
                ) : (
                  <UserRound size={14} />
                )}
              </span>
              <b>
                {profile.displayName}
                {stats.roundsCount > 0 && (
                  <small className="farm-rank-sub">
                    {' '}
                    · {stats.winCount}/{stats.roundsCount} فوز
                  </small>
                )}
              </b>
              <strong>{formatCoins(todayWin)}</strong>
            </div>

            <p className="farm-disclaimer">
              الجميع في الغرفة يشاركون نفس الجولة لحظياً — الأرباح الكبيرة تُعلن مباشرة في دردشة الروم.
            </p>
          </section>
        </div>

        {/* Royal Sapphire-Blue Bottom Result Celebration Sheet (Leaves Wheel Visible Above!) */}
        {showResultModal && settledRound && (
          <div
            className={cn(
              'farm-result-screen',
              isSettledWin && 'is-celebrating',
              reduceMotion && 'no-motion',
            )}
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="نتيجة الجولة"
          >
            <section
              className={cn(
                'farm-result-panel',
                isSettledWin ? 'is-win-burst' : 'is-calm',
                isSettledBigWin && 'is-big-win',
                reduceMotion && 'no-motion',
              )}
            >
              {isSettledWin && !reduceMotion && (
                <div className="farm-confetti-layer" aria-hidden="true">
                  {WIN_CONFETTI.map((piece) => (
                    <span
                      key={piece.id}
                      className={cn('farm-confetti', `is-${piece.kind}`)}
                      style={
                        {
                          left: piece.x,
                          '--c-color': piece.color,
                          '--c-delay': piece.delay,
                          '--c-dur': piece.duration,
                          '--c-drift': piece.drift,
                          '--c-rot': `${piece.rotate}deg`,
                        } as CSSProperties
                      }
                    >
                      {piece.kind === 'ribbon' ? (
                        <svg viewBox="0 0 18 38" fill="none">
                          <path
                            d="M9 1C17 7 1 13 9 19C17 25 1 31 9 37"
                            stroke={piece.color}
                            strokeWidth="4.2"
                            strokeLinecap="round"
                          />
                        </svg>
                      ) : piece.kind === 'sparkle' ? (
                        <svg viewBox="0 0 20 20" fill="none">
                          <path
                            d="M10 1L12.1 7.9L19 10L12.1 12.1L10 19L7.9 12.1L1 10L7.9 7.9L10 1Z"
                            fill={piece.color}
                          />
                        </svg>
                      ) : (
                        <span className="farm-confetti-dot" />
                      )}
                    </span>
                  ))}
                </div>
              )}

              <div className="farm-result-topline">
                <button
                  type="button"
                  className="farm-result-close-btn"
                  aria-label="إغلاق النتيجة ومتابعة الجولة التالية"
                  onClick={dismissResultOverlay}
                >
                  <X size={14} />
                </button>

                <span className="farm-result-countdown">
                  {detailsOpen ? 'التفاصيل' : `(${resultSeconds}) ثانية`}
                </span>
              </div>

              {/* Fork + Winning Dish Halo + Knife Centerpiece */}
              <div className="farm-result-centerpiece">
                <ForkIcon />
                <div className={cn('farm-result-halo-stage', isSettledWin && 'is-win')}>
                  {isSettledWin && !reduceMotion && (
                    <>
                      <span className="farm-sunburst" aria-hidden="true" />
                      <span className="farm-coin-burst" aria-hidden="true">
                        {COIN_BURST.map((c) => (
                          <img
                            key={c.id}
                            src={COIN_ART}
                            alt=""
                            style={
                              {
                                '--cb-x': c.x,
                                '--cb-y': c.y,
                                '--cb-delay': c.delay,
                                '--cb-scale': c.scale,
                              } as CSSProperties
                            }
                          />
                        ))}
                      </span>
                    </>
                  )}
                  <div className={cn('farm-result-halo', isSettledWin ? 'is-win' : 'is-calm')}>
                    <img
                      src={ART[settledRound.winner]}
                      alt={winnerMeta?.name ?? ''}
                      draggable={false}
                    />
                    <span className="farm-result-mult-pill">
                      <bdi dir={winnerMeta?.isCombo ? 'rtl' : 'ltr'}>
                        {winnerMeta?.isCombo ? 'مجموعة' : `${winnerMeta?.multiplier ?? 0}×`}
                      </bdi>
                    </span>
                  </div>
                </div>
                <KnifeIcon />
              </div>

              <ResultDivider />
              <div className="farm-result-progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${resultProgressScale})` }} />
              </div>

              {/* Clean 2-Column Round Summary + Celebrating Cat Mascot */}
              <div className="farm-result-framed">
                <div className="farm-result-details">
                  <p className="farm-result-round-row">
                    <span>
                      <bdi dir="ltr">{settledRound.roundNumber}</bdi> نتيجة الجولة
                    </span>
                    <b className="farm-result-outcome-name">
                      {winnerMeta?.name}{' '}
                      <bdi dir={winnerMeta?.isCombo ? 'rtl' : 'ltr'}>
                        {winnerMeta?.isCombo ? '(مجموعة)' : `(${winnerMeta?.multiplier ?? 0}×)`}
                      </bdi>
                    </b>
                  </p>
                  <p>
                    <span>رهانك في هذه الجولة:</span>
                    <b>
                      <bdi dir="ltr">{formatCoins(settledRound.bet)}</bdi>
                    </b>
                  </p>
                  <p className={isSettledWin ? 'is-win-row' : undefined}>
                    <span>الفائز في هذه الجولة:</span>
                    <b className={isSettledWin ? 'is-winning' : ''}>
                      <bdi dir="ltr">{isSettledWin ? `+${formatCoins(animatedWin)}` : '0'}</bdi>
                    </b>
                  </p>
                  {settledRound.bet > 0 && (
                    <p>
                      <span>الصافي:</span>
                      <b
                        className={
                          settledRound.net > 0
                            ? 'is-winning'
                            : settledRound.net < 0
                              ? 'is-losing'
                              : ''
                        }
                      >
                        <bdi dir="ltr">{formatSignedCoins(animatedNet)}</bdi>
                      </b>
                    </p>
                  )}
                </div>

                <div className="farm-result-mascot-wrap">
                  <span
                    className={cn(
                      'farm-result-mascot-frame',
                      isSettledWin && 'is-win',
                      isSettledBigWin && 'is-big',
                    )}
                  >
                    <img className="farm-result-cat" src={CAT_ART} alt="" draggable={false} />
                    {isSettledWin && (
                      <span className="farm-mascot-sparkle" aria-hidden="true">
                        {isSettledBigWin ? <Crown size={13} /> : <Sparkles size={13} />}
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Top 3 Winners Podium across the entire app */}
              <ResultDivider label="أفضل 3 فائزين في التطبيق" />
              {topRoundWinners.length > 0 ? (
                <div className="farm-result-podium">
                  {topRoundWinners.slice(0, 3).map((entry, idx) => (
                    <div
                      key={entry.userId}
                      className={cn(
                        'farm-rp-item',
                        idx === 0 && 'is-champion',
                        idx === 1 && 'is-silver',
                        idx === 2 && 'is-bronze',
                        entry.isMe && 'is-me',
                      )}
                    >
                      <span className="farm-rp-avatar-wrap">
                        <span className="farm-rp-crown">
                          {idx === 0 ? '👑' : idx === 1 ? '🥈' : '🥉'}
                        </span>
                        <span className="farm-rp-avatar">
                          {entry.avatarUrl ? (
                            <img src={entry.avatarUrl} alt={entry.displayName} />
                          ) : (
                            <UserRound size={15} />
                          )}
                        </span>
                      </span>
                      <b className="farm-rp-name">{entry.displayName}</b>
                      <strong className="farm-rp-win" dir="ltr">
                        {formatCoins(entry.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="farm-result-empty-podium">لا يوجد رابحون مسجّلون في هذه الجولة بالتطبيق</p>
              )}

              <div className="farm-result-actions">
                <button
                  type="button"
                  aria-expanded={detailsOpen}
                  onClick={() => setDetailsOpen((value) => !value)}
                >
                  {detailsOpen ? 'إخفاء التفاصيل' : 'تفاصيل رهاني'}
                </button>
                <button type="button" onClick={shareResult}>
                  <Share2 size={13} />
                  مشاركة
                </button>
                <button type="button" className="is-primary" onClick={dismissResultOverlay}>
                  متابعة
                </button>
              </div>

              {detailsOpen && (
                <div className="farm-result-bet-list">
                  {settledRound.breakdown.length > 0 ? (
                    settledRound.breakdown.map((row) => (
                      <div
                        key={row.key}
                        className={cn('farm-result-bet-row', row.isWinner && 'is-winner')}
                      >
                        <img src={ART[row.key]} alt="" />
                        <span>
                          {row.name} (<bdi dir="ltr">{row.multiplier}×</bdi>)
                        </span>
                        <b>
                          <bdi dir="ltr">{formatCoins(row.bet)}</bdi>
                        </b>
                        {row.isWinner ? (
                          <small>
                            <bdi dir="ltr">+{formatCoins(row.win)}</bdi>
                          </small>
                        ) : (
                          <em className="farm-row-miss">لم يربح</em>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="farm-result-no-bets">لم يكن لديك رهان في هذه الجولة.</p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Bet Log Sub-Sheet */}
        <GreddySubSheet
          open={showLog}
          onClose={() => setShowLog(false)}
          title="سجل رهاناتي وإحصائياتي"
        >
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 rounded-2xl border gc-border-wood-soft gc-bg-plate p-3 text-center shadow-sm">
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">الجولات</span>
                <b className="text-sm font-black">
                  <bdi dir="ltr">{stats.roundsCount}</bdi>
                </b>
              </div>
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">الرابحة</span>
                <b className="text-sm font-black text-emerald-700">
                  <bdi dir="ltr">{stats.winCount}</bdi>{' '}
                  <small className="text-[10px] font-bold opacity-75">
                    ({stats.winRatePercent}%)
                  </small>
                </b>
              </div>
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">أعلى ربح</span>
                <b className="text-sm font-black text-amber-700">
                  <bdi dir="ltr">{formatCoins(stats.bestWin)}</bdi>
                </b>
              </div>
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">إجمالي الرهان</span>
                <b className="text-sm font-black">
                  <bdi dir="ltr">{formatCoins(stats.totalBet)}</bdi>
                </b>
              </div>
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">إجمالي المكاسب</span>
                <b className="text-sm font-black text-emerald-700">
                  <bdi dir="ltr">{formatCoins(stats.totalWin)}</bdi>
                </b>
              </div>
              <div className="rounded-xl gc-bg-cream px-2 py-1.5">
                <span className="block text-[10px] font-bold opacity-70">الصافي الكلي</span>
                <b
                  className={cn(
                    'text-sm font-black',
                    stats.totalNet > 0
                      ? 'text-emerald-700'
                      : stats.totalNet < 0
                        ? 'gc-text-stage'
                        : '',
                  )}
                >
                  <bdi dir="ltr">{formatSignedCoins(stats.totalNet)}</bdi>
                </b>
              </div>
            </div>

            {stats.todayRounds > 0 && (
              <div className="flex items-center justify-between rounded-xl gc-bg-plate px-3 py-2 text-[11px] font-bold">
                <span>
                  آخر 24 ساعة: {stats.todayRounds} جولة ({stats.todayWinCount} رابحة)
                </span>
                <span dir="ltr" className={stats.todayNet >= 0 ? 'text-emerald-700' : 'gc-text-stage'}>
                  صافي {formatSignedCoins(stats.todayNet)}
                </span>
              </div>
            )}

            <div className="space-y-2">
              {history.length ? (
                history.map((item, index) => {
                  const grossGain = item.win + (item.jackpotWin ?? 0);
                  const net = calcNetProfit(item.bet, grossGain);
                  return (
                    <div
                      key={`${item.at}-${index}`}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl gc-bg-plate px-3 py-2 text-xs shadow-sm',
                        index === 0 && grossGain > 0 && 'ring-2 ring-amber-400/80',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <img
                          src={ART[item.result]}
                          alt=""
                          className="h-7 w-7 shrink-0 object-contain"
                        />
                        <span className="min-w-0">
                          <strong className="block truncate font-bold">
                            {getRoundResultMeta(item.result).name}
                          </strong>
                          {item.roundNumber ? (
                            <small className="block text-[10px] opacity-65">
                              جولة {item.roundNumber}
                            </small>
                          ) : null}
                        </span>
                      </span>
                      <div className="flex shrink-0 items-center gap-2.5 text-[11px]">
                        <span className="text-center">
                          <small className="block text-[9px] opacity-65">رهان</small>
                          <b className="font-bold">
                            <bdi dir="ltr">{formatCoins(item.bet)}</bdi>
                          </b>
                        </span>
                        <span className="text-center">
                          <small className="block text-[9px] opacity-65">ربح</small>
                          <b className={cn('font-bold', grossGain > 0 && 'text-emerald-700')}>
                            <bdi dir="ltr">{formatCoins(grossGain)}</bdi>
                          </b>
                        </span>
                        <span className="min-w-[44px] rounded-lg gc-bg-cream px-1.5 py-1 text-center">
                          <small className="block text-[9px] opacity-65">صافي</small>
                          <b
                            className={cn(
                              'font-black',
                              net > 0 ? 'text-emerald-700' : net < 0 ? 'gc-text-stage' : '',
                            )}
                          >
                            <bdi dir="ltr">{formatSignedCoins(net)}</bdi>
                          </b>
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-8 text-center text-sm opacity-70">لم تضع أي رهان بعد</p>
              )}
            </div>
          </div>
        </GreddySubSheet>

        {/* Help & Rules Sub-Sheet */}
        <GreddySubSheet
          open={showHelp}
          onClose={() => setShowHelp(false)}
          title="قواعد لعبة Greddy Cat"
        >
          <div className="space-y-3 text-xs leading-relaxed">
            <ol className="list-decimal list-inside space-y-1.5 rounded-2xl gc-bg-plate p-3">
              <li>
                اختر قيمة الرقاقة ثم اضغط على أي طبق من أطباق العجلة الثمانية لوضع رهانك قبل انتهاء
                العد التنازلي (20 ثانية).
              </li>
              <li>
                يمكنك المراهنة على حتى <b>{MAX_BET_OPTIONS} خيارات مختلفة</b> في الجولة الواحدة.
              </li>
              <li>
                إذا كانت النتيجة <b>سلطة</b> تفوز جميع رهانات <b>مجموعة الخضروات</b> (ذرة، طماطم،
                فلفل أحمر، جزر) بمضاعفاتها، ولا يوجد رهان مباشر على السلطة.
              </li>
              <li>
                إذا كانت النتيجة <b>بيتزا</b> تفوز جميع رهانات <b>مجموعة اللحوم</b> (روبيان، ماعز،
                سمك، دجاج) بمضاعفاتها، ولا يوجد رهان مباشر على البيتزا.
              </li>
            </ol>

            <div className="grid grid-cols-2 gap-2">
              {OUTCOMES.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-xl gc-bg-plate px-2.5 py-2 text-xs"
                >
                  <span className="flex items-center gap-1.5 font-bold">
                    <img src={ART[o.id]} alt="" className="h-6 w-6 object-contain" />
                    <span>
                      {o.name}
                      <small className="block text-[9px] font-normal opacity-65">
                        {o.group === 'salata' ? 'مجموعة الخضروات' : 'مجموعة اللحوم'}
                      </small>
                    </span>
                  </span>
                  <b className="gc-text-wood-dark" dir="ltr">
                    {o.multiplier}×
                  </b>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              {COMBO_KEYS.map((key) => (
                <div
                  key={key}
                  className="flex items-center gap-2.5 rounded-xl gc-bg-plate px-3 py-2 text-xs"
                >
                  <img src={ART[key]} alt="" className="h-8 w-8 object-contain" />
                  <div>
                    <b>{COMBOS[key].name} (مؤشر مجموعة)</b>
                    <p className="opacity-75">{COMBOS[key].desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="rounded-xl border gc-border-wood-soft gc-bg-bet-soft p-2.5 text-xs font-bold">
              اللعبة حصرية داخل الغرف الصوتية وتعمل مباشرة برصيد محفظتك.
            </p>
          </div>
        </GreddySubSheet>

        {/* Settings Sub-Sheet */}
        <GreddySubSheet
          open={showSettings}
          onClose={() => setShowSettings(false)}
          title="إعدادات Greddy Cat"
        >
          <div className="space-y-2.5 text-sm">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={preferences.soundEnabled}
              className="flex w-full items-center justify-between rounded-xl gc-bg-plate px-3 py-3 font-bold cursor-pointer"
            >
              <span>المؤثرات الصوتية (ومواء القط)</span>
              <span className="rounded-full gc-bg-cream px-3 py-0.5 text-xs border gc-border-wood-soft">
                {preferences.soundEnabled ? 'مفعّل' : 'مكتوم'}
              </span>
            </button>

            {preferences.soundEnabled && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => playCatAudio('meow', true)}
                  className="flex items-center justify-center gap-1 rounded-xl gc-bg-plate border gc-border-wood-soft px-2 py-2 text-[11px] font-black cursor-pointer hover:brightness-95 transition"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>مواء القط</span>
                </button>
                <button
                  type="button"
                  onClick={() => playCatAudio('win', true)}
                  className="flex items-center justify-center gap-1 rounded-xl gc-bg-plate border gc-border-wood-soft px-2 py-2 text-[11px] font-black cursor-pointer hover:brightness-95 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>فرحة الفوز</span>
                </button>
                <button
                  type="button"
                  onClick={() => playCatAudio('bigWin', true)}
                  className="flex items-center justify-center gap-1 rounded-xl gc-bg-plate border gc-border-wood-soft px-2 py-2 text-[11px] font-black cursor-pointer hover:brightness-95 transition"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>فوز كبير</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPreferences({ reduceMotion: !preferences.reduceMotion })}
              aria-pressed={reduceMotion}
              className="flex w-full items-center justify-between rounded-xl gc-bg-plate px-3 py-3 font-bold cursor-pointer"
            >
              <span>
                تقليل الحركة
                {systemReducedMotion && (
                  <small className="block text-[11px] font-normal opacity-70">
                    مفعّل تلقائيًا من إعدادات جهازك
                  </small>
                )}
              </span>
              <span className="rounded-full gc-bg-cream px-3 py-0.5 text-xs border gc-border-wood-soft">
                {reduceMotion ? 'مفعّل' : 'عادي'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isAdvancedUnlocked) {
                  setShowSettings(false);
                  setShowUnlockModal(true);
                  return;
                }
                setAdvanced((v) => !v);
              }}
              aria-pressed={advanced}
              className="flex w-full items-center justify-between rounded-xl gc-bg-plate px-3 py-3 font-bold cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                {!isAdvancedUnlocked && <Lock className="w-3.5 h-3.5 text-amber-700" />}
                <span>الوضع المتقدم (نسب الاحتمال)</span>
              </span>
              <span className="rounded-full gc-bg-cream px-3 py-0.5 text-xs border gc-border-wood-soft font-mono">
                {!isAdvancedUnlocked
                  ? `مقفل (${unlockProgress.percent}%)`
                  : advanced
                    ? 'مفعّل'
                    : 'مغلق'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAutoRepeat((v) => !v)}
              aria-pressed={autoRepeat}
              className="flex w-full items-center justify-between rounded-xl gc-bg-plate px-3 py-3 font-bold cursor-pointer"
            >
              <span>تكرار الرهان تلقائيًا</span>
              <span className="rounded-full gc-bg-cream px-3 py-0.5 text-xs border gc-border-wood-soft">
                {autoRepeat ? 'مفعّل' : 'مغلق'}
              </span>
            </button>

            {storageWarning && (
              <p className="rounded-xl bg-red-100 p-2.5 text-xs font-bold text-red-900">
                تعذر حفظ بعض البيانات المحلية على هذا المتصفح.
              </p>
            )}

            <button
              type="button"
              onClick={handleResetHistory}
              className="w-full rounded-xl bg-red-600 hover:bg-red-700 text-white py-2.5 font-black text-xs cursor-pointer transition-colors"
            >
              مسح سجل الجولات والإحصائيات
            </button>
          </div>
        </GreddySubSheet>

        {/* Unlock Advanced Mode Sub-Sheet */}
        <GreddySubSheet
          open={showUnlockModal}
          onClose={() => setShowUnlockModal(false)}
          title={
            <>
              <Lock className="w-4 h-4 text-amber-700" />
              <span>فتح «الوضع المتقدم»</span>
            </>
          }
        >
          <div className="space-y-3.5 text-xs">
            <p className="leading-relaxed text-[13px] opacity-85">
              الوضع المتقدم يتيح لك رؤية نسب الاحتمالات الرياضية النظرية لكل خيار مباشرة على العجلة.
            </p>

            <div className="rounded-2xl border-2 border-amber-500/35 gc-bg-plate p-3.5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between font-bold gc-text-wood-dark text-xs">
                <span>التقدم نحو الهدف (1,000,000 عملة)</span>
                <span className="text-amber-800 font-black text-sm">{unlockProgress.percent}%</span>
              </div>
              <div className="w-full h-3.5 bg-amber-900/15 rounded-full overflow-hidden p-0.5 border border-amber-600/30">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-400 to-emerald-500 transition-all duration-300"
                  style={{ width: `${unlockProgress.percent}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="rounded-xl gc-bg-cream p-2.5 border gc-border-wood-soft">
                  <div className="opacity-70">المكاسب المسجلة:</div>
                  <div className="font-black text-emerald-700 text-sm mt-0.5" dir="ltr">
                    {formatCoins(unlockProgress.current)}
                  </div>
                </div>
                <div className="rounded-xl gc-bg-cream p-2.5 border gc-border-wood-soft">
                  <div className="opacity-70">المتبقي للفتح:</div>
                  <div className="font-black text-amber-700 text-sm mt-0.5" dir="ltr">
                    {formatCoins(unlockProgress.remaining)}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="w-full gc-bg-wood text-white font-black py-2.5 rounded-xl text-sm cursor-pointer transition-colors"
              onClick={() => setShowUnlockModal(false)}
            >
              فهمت، متابعة اللعب
            </button>
          </div>
        </GreddySubSheet>

        {/* Odds Table Sub-Sheet */}
        <GreddySubSheet
          open={showOddsTable}
          onClose={() => setShowOddsTable(false)}
          title={
            <>
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>جدول احتمالات ومضاعفات العجلة</span>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <p className="opacity-80 leading-relaxed">
              تعتمد العجلة على أوزان ثابتة ({TOTAL_WEIGHT} وزن إجمالي). يوضح الجدول النسبة النظرية
              والمضاعف لكل خيار:
            </p>
            <div className="overflow-x-auto rounded-xl border gc-border-wood-soft gc-bg-plate">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="bg-amber-900/10 gc-text-wood-dark font-black border-b gc-border-wood-soft">
                    <th className="p-2">الخيار</th>
                    <th className="p-2">المجموعة</th>
                    <th className="p-2 text-center">المضاعف</th>
                    <th className="p-2 text-center">الوزن</th>
                    <th className="p-2 text-center">النسبة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-900/10">
                  {OUTCOMES.map((o) => (
                    <tr key={o.id}>
                      <td className="p-2 font-bold flex items-center gap-1.5">
                        <img src={ART[o.id]} alt="" className="w-5 h-5 object-contain" />
                        <span>{o.name}</span>
                      </td>
                      <td className="p-2 opacity-75">
                        {o.group === 'pizza' ? '🍕 بيتزا' : '🥗 سلطة'}
                      </td>
                      <td className="p-2 text-center font-black text-amber-700" dir="ltr">
                        {o.multiplier}×
                      </td>
                      <td className="p-2 text-center font-mono">
                        {o.weight}/{TOTAL_WEIGHT}
                      </td>
                      <td className="p-2 text-center font-black text-emerald-700" dir="ltr">
                        {getOutcomeChancePercent(o.id)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              className="w-full gc-bg-wood text-white font-black py-2.5 rounded-xl cursor-pointer transition-colors"
              onClick={() => setShowOddsTable(false)}
            >
              إغلاق
            </button>
          </div>
        </GreddySubSheet>
      </div>
    </div>
  );
};

export const GreddyCatRoomModal: React.FC<GreddyCatRoomModalProps> = ({
  open,
  onClose,
  roomId,
  roomTitle,
  profile,
  wallet,
}) => {
  if (!open) return null;

  return (
    <GreddyCatGameInner
      onClose={onClose}
      roomId={roomId}
      roomTitle={roomTitle}
      profile={profile}
      wallet={wallet}
    />
  );
};
