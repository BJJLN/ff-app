// Pure wheel-game logic for Greddy Cat.
export type OutcomeId = "corn" | "tomato" | "pepper" | "carrot" | "shrimp" | "goat" | "fish" | "chicken";
export type ComboKey = "salata" | "pizza";
export type BetKey = OutcomeId;
export type RoundResult = OutcomeId | ComboKey;

export interface Outcome {
  id: OutcomeId;
  name: string;
  emoji: string;
  multiplier: number;
  weight: number;
  group: ComboKey;
}

// Order = clockwise around the board, starting at the top.
export const OUTCOMES: Outcome[] = [
  { id: "chicken", name: "دجاج", emoji: "🐔", multiplier: 45, weight: 5, group: "pizza" },
  { id: "pepper", name: "فلفل أحمر", emoji: "🌶️", multiplier: 5, weight: 18, group: "salata" },
  { id: "goat", name: "ماعز", emoji: "🐐", multiplier: 15, weight: 7, group: "pizza" },
  { id: "tomato", name: "طماطم", emoji: "🍅", multiplier: 5, weight: 18, group: "salata" },
  { id: "fish", name: "سمك", emoji: "🐟", multiplier: 25, weight: 6, group: "pizza" },
  { id: "corn", name: "ذرة", emoji: "🌽", multiplier: 5, weight: 18, group: "salata" },
  { id: "shrimp", name: "روبيان", emoji: "🦐", multiplier: 10, weight: 10, group: "pizza" },
  { id: "carrot", name: "جزر", emoji: "🥕", multiplier: 5, weight: 18, group: "salata" },
];

export const COMBOS = {
  salata: { name: "سلطة", emoji: "🥗", desc: "مجموعة الخضروات: ذرة، طماطم، فلفل أحمر، جزر" },
  pizza: { name: "بيتزا", emoji: "🍕", desc: "مجموعة اللحوم: روبيان، ماعز، سمك، دجاج" },
} as const;

export const COMBO_KEYS: readonly ComboKey[] = ["salata", "pizza"];

export const CHIPS = [10, 500, 6000, 30000, 100000];
export const ROUND_SECONDS = 20;
export const DRAW_SECONDS = 5;
export const REVEAL_SECONDS = 1;
export const RESULT_SECONDS = 5;
export const CYCLE_SECONDS = ROUND_SECONDS + DRAW_SECONDS + REVEAL_SECONDS + RESULT_SECONDS;
export const BASE_ROUND_NUMBER = 361577;

/** Convert monotonic completed-round count into the displayed round number. */
export function getRoundNumber(totalRounds: number): number {
  const safeRounds = Number.isFinite(totalRounds) ? Math.max(0, Math.floor(totalRounds)) : 0;
  return BASE_ROUND_NUMBER + safeRounds;
}

export type RoomCyclePhase = "betting" | "drawing" | "revealing" | "result";

export interface RoomCycleSnapshot {
  cycleId: number;
  roundNumber: number;
  phase: RoomCyclePhase;
  bettingLeft: number;
  drawLeft: number;
  resultRemainingMs: number;
  elapsedInCycleMs: number;
}

const CYCLE_EPOCH_MS = 1_735_689_600_000; // 2025-01-01T00:00:00Z

/**
 * Derive a room-synchronized round phase and countdown purely from wall-clock time
 * so every player inside the same Voice Room experiences the exact same round together.
 */
export function getRoomCycleSnapshot(nowMs: number = Date.now()): RoomCycleSnapshot {
  const cycleMs = CYCLE_SECONDS * 1000;
  const safeDelta = Math.max(0, nowMs - CYCLE_EPOCH_MS);
  const cycleId = Math.floor(safeDelta / cycleMs);
  const elapsedInCycleMs = safeDelta % cycleMs;

  const bettingEndMs = ROUND_SECONDS * 1000;
  const drawEndMs = bettingEndMs + DRAW_SECONDS * 1000;
  const revealEndMs = drawEndMs + REVEAL_SECONDS * 1000;

  let phase: RoomCyclePhase;
  let bettingLeft = 0;
  let drawLeft = 0;
  let resultRemainingMs = RESULT_SECONDS * 1000;

  if (elapsedInCycleMs < bettingEndMs) {
    phase = "betting";
    bettingLeft = Math.max(1, Math.ceil((bettingEndMs - elapsedInCycleMs) / 1000));
    drawLeft = DRAW_SECONDS;
  } else if (elapsedInCycleMs < drawEndMs) {
    phase = "drawing";
    drawLeft = Math.max(1, Math.ceil((drawEndMs - elapsedInCycleMs) / 1000));
  } else if (elapsedInCycleMs < revealEndMs) {
    phase = "revealing";
  } else {
    phase = "result";
    resultRemainingMs = Math.max(0, cycleMs - elapsedInCycleMs);
  }

  return {
    cycleId,
    roundNumber: BASE_ROUND_NUMBER + (cycleId % 900_000),
    phase,
    bettingLeft,
    drawLeft,
    resultRemainingMs,
    elapsedInCycleMs,
  };
}

/** Deterministic seeded RNG (FNV-1a + splitmix) so all members in the same room land on the same dish. */
export function pickDeterministicRoomResult(roomId: string, cycleId: number): RoundResult {
  const seed = `${roomId}::${cycleId}::greddy_cat_room_v1`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  const rand = (h >>> 0) / 4294967296;
  return pickOutcome(rand);
}

/**
 * Centralized provisional jackpot & pool configuration.
 * All numeric rates/formulas/thresholds marked `null` are NOT defined in the
 * original repository or reference rules image and require explicit user
 * confirmation before being activated. No fabricated odds or pot amounts are used.
 */
export interface JackpotConfig {
  /** Provisional label indicating unconfirmed backend/game-design constants. */
  status: "provisional_pending_confirmation";
  /** Starting balance for the prize pool. */
  initialLocalPot: number;
  /** Fraction of each placed bet contributed to the pool (e.g. 0.02 = 2%). Needs confirmation. */
  contributionRate: number | null;
  /** Base jackpot win probability per individual bet/chip entry (0..1). Needs confirmation. */
  baseChancePerChip: number | null;
  /** Multiplier applied per coin of stake when scaling jackpot reward share. Needs confirmation. */
  rewardShareRatio: number | null;
  /** Minimum pool amount required to unlock/boost salata/pizza round outcomes. Needs confirmation. */
  comboUnlockThreshold: number | null;
  /** Extra selection weight for salata/pizza once threshold is reached. Needs confirmation. */
  comboBoostWeight: number | null;
}

export const JACKPOT_CONFIG: Readonly<JackpotConfig> = {
  status: "provisional_pending_confirmation",
  initialLocalPot: 0,
  contributionRate: null,
  baseChancePerChip: null,
  rewardShareRatio: null,
  comboUnlockThreshold: null,
  comboBoostWeight: null,
};

export type Bets = Partial<Record<BetKey, number>>;

export const MAX_BET_OPTIONS = 6;
export const BET_LIMIT_MESSAGE = "وصلت الحد الأقصى، تقدر تراهن على 6 خيارات فقط";

const OUTCOME_ID_SET = new Set<string>(OUTCOMES.map((o) => o.id));
const COMBO_KEY_SET = new Set<string>(COMBO_KEYS);
const BET_KEY_SET = new Set<string>(OUTCOMES.map((o) => o.id));

export function isOutcomeId(value: unknown): value is OutcomeId {
  return typeof value === "string" && OUTCOME_ID_SET.has(value);
}

export function isComboKey(value: unknown): value is ComboKey {
  return typeof value === "string" && COMBO_KEY_SET.has(value);
}

export function isBetKey(value: unknown): value is BetKey {
  return typeof value === "string" && BET_KEY_SET.has(value);
}

export function isRoundResult(value: unknown): value is RoundResult {
  return isOutcomeId(value) || isComboKey(value);
}

/** Total weight across all wheel outcomes (single source of truth for RNG & odds hints). */
export const TOTAL_WEIGHT = OUTCOMES.reduce((s, o) => s + o.weight, 0);

/** Approximate theoretical win probability % for display in Advanced mode. */
export function getOutcomeChancePercent(id: OutcomeId): number {
  const o = getOutcome(id);
  return Math.round((o.weight / TOTAL_WEIGHT) * 1000) / 10;
}

/** Count distinct option keys tracked in the round (including zeroed slots retained until reset). */
export function countSelectedOptions(bets: Bets): number {
  return Object.keys(bets).length;
}

/** Apply bets atomically; retain zeroed selections until the round resets. */
export function updateBets(bets: Bets, changes: Bets): Bets | null {
  const next: Bets = {};
  for (const key of Object.keys(bets) as string[]) {
    if (!isBetKey(key)) continue;
    const val = bets[key];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      next[key] = Math.floor(val);
    }
  }
  for (const key of Object.keys(changes) as string[]) {
    if (!isBetKey(key)) continue;
    const delta = changes[key] ?? 0;
    if (!Number.isFinite(delta)) continue;
    const amount = Math.max(0, Math.floor((next[key] ?? 0) + delta));
    if (amount > 0 || Object.prototype.hasOwnProperty.call(next, key)) next[key] = amount;
  }
  return Object.keys(next).length > MAX_BET_OPTIONS ? null : next;
}

/** Apply a single add/subtract bet with explicit balance, phase, and limit checks. */
export interface BetAttemptResult {
  ok: boolean;
  nextBets: Bets;
  coinDelta: number;
  reason?: "closed" | "not_bettable" | "limit" | "insufficient" | "nothing_to_remove";
  message?: string;
}

export function applyBetChange(params: {
  bets: Bets;
  key: BetKey | ComboKey;
  chip: number;
  mode: "add" | "subtract";
  coins: number;
  secondsLeft: number;
  spinning: boolean;
}): BetAttemptResult {
  const { bets, key, chip, mode, coins, secondsLeft, spinning } = params;

  if (!isBetKey(key)) {
    return {
      ok: false,
      nextBets: bets,
      coinDelta: 0,
      reason: "not_bettable",
      message: "لا يمكن الرهان على السلطة أو البيتزا مباشرة",
    };
  }

  if (!canBet(secondsLeft, spinning)) {
    return {
      ok: false,
      nextBets: bets,
      coinDelta: 0,
      reason: "closed",
      message: "تم إغلاق الرهان لهذه الجولة",
    };
  }

  const safeChip = Math.max(0, Math.floor(chip));
  const current = bets[key] ?? 0;

  if (mode === "subtract") {
    if (current <= 0) {
      return {
        ok: false,
        nextBets: bets,
        coinDelta: 0,
        reason: "nothing_to_remove",
        message: "لا يوجد رهان على هذا الخيار لتقليله",
      };
    }
    const removeAmount = Math.min(safeChip, current);
    const next = updateBets(bets, { [key]: -removeAmount });
    if (!next) {
      return {
        ok: false,
        nextBets: bets,
        coinDelta: 0,
        reason: "limit",
        message: BET_LIMIT_MESSAGE,
      };
    }
    return {
      ok: true,
      nextBets: next,
      coinDelta: -removeAmount, // negative cost => positive refund
    };
  }

  if (safeChip <= 0) {
    return { ok: false, nextBets: bets, coinDelta: 0 };
  }

  const next = updateBets(bets, { [key]: safeChip });
  if (!next) {
    return {
      ok: false,
      nextBets: bets,
      coinDelta: 0,
      reason: "limit",
      message: BET_LIMIT_MESSAGE,
    };
  }

  if (safeChip > coins) {
    return {
      ok: false,
      nextBets: bets,
      coinDelta: 0,
      reason: "insufficient",
      message: "رصيد المحفظة غير كافٍ",
    };
  }

  return {
    ok: true,
    nextBets: next,
    coinDelta: safeChip,
  };
}

/** Validate and sanitize persisted Bets objects (guards against corrupted localStorage). */
export function sanitizeBets(raw: unknown): Bets {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Bets = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isBetKey(k)) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) continue;
    const cleaned = Math.floor(v);
    if (cleaned > 0 && Object.keys(out).length < MAX_BET_OPTIONS) {
      out[k] = cleaned;
    }
  }
  return out;
}

export function getOutcome(id: OutcomeId): Outcome {
  return OUTCOMES.find((o) => o.id === id)!;
}

export function getOutcomeIndex(id: OutcomeId): number {
  return OUTCOMES.findIndex((o) => o.id === id);
}

export function getGroupOutcomes(group: ComboKey): Outcome[] {
  return OUTCOMES.filter((o) => o.group === group);
}

/** Display metadata for any round result (single food outcome OR salata/pizza group). */
export function getRoundResultMeta(result: RoundResult): {
  id: RoundResult;
  name: string;
  emoji: string;
  multiplier: number | null;
  group: ComboKey;
  isCombo: boolean;
} {
  if (isComboKey(result)) {
    const combo = COMBOS[result];
    return {
      id: result,
      name: combo.name,
      emoji: combo.emoji,
      multiplier: null,
      group: result,
      isCombo: true,
    };
  }
  const o = getOutcome(result);
  return {
    id: o.id,
    name: o.name,
    emoji: o.emoji,
    multiplier: o.multiplier,
    group: o.group,
    isCombo: false,
  };
}

/** Whether a given outcome plate is covered/winning for the round result. */
export function isOutcomeWinner(outcomeId: OutcomeId, result: RoundResult): boolean {
  if (isComboKey(result)) {
    return getOutcome(outcomeId).group === result;
  }
  return outcomeId === result;
}

/** Whether a given combo button (salata/pizza) is covered/winning for the round result. */
export function isComboWinner(comboKey: ComboKey, result: RoundResult): boolean {
  if (isComboKey(result)) {
    return comboKey === result;
  }
  return getOutcome(result).group === comboKey;
}

export function totalBet(bets: Bets): number {
  return Object.values(bets).reduce((s, v) => s + (Number.isFinite(v) ? (v ?? 0) : 0), 0);
}

/**
 * Calculate gross payout using the game's existing multipliers:
 * - Single outcome result: matching outcome bet wins bet * multiplier.
 * - "salata" result: every bet in group "salata" (veggies) wins at its own multiplier.
 * - "pizza" result: every bet in group "pizza" (meats) wins at its own multiplier.
 */
export function calcPayout(bets: Bets, result: RoundResult): number {
  let win = 0;

  if (isComboKey(result)) {
    for (const o of OUTCOMES) {
      if (o.group === result) {
        const amount = bets[o.id] ?? 0;
        if (amount > 0) win += amount * o.multiplier;
      }
    }
    return win;
  }

  const o = getOutcome(result);
  win += (bets[result] ?? 0) * o.multiplier;
  return win;
}

/** Calculate per-entry payout breakdown for the result details panel. */
export interface BetBreakdownRow {
  key: BetKey;
  name: string;
  bet: number;
  multiplier: number;
  isWinner: boolean;
  win: number;
}

export function calcPayoutBreakdown(bets: Bets, result: RoundResult): BetBreakdownRow[] {
  const rows: BetBreakdownRow[] = [];

  for (const o of OUTCOMES) {
    const bet = bets[o.id] ?? 0;
    if (bet > 0) {
      const winner = isOutcomeWinner(o.id, result);
      rows.push({
        key: o.id,
        name: o.name,
        bet,
        multiplier: o.multiplier,
        isWinner: winner,
        win: winner ? bet * o.multiplier : 0,
      });
    }
  }

  return rows;
}

export interface RoundStatsEntry {
  at: number;
  bet: number;
  win: number;
  jackpotWin?: number;
}

export interface RoundStats {
  roundsCount: number;
  winCount: number;
  winRatePercent: number;
  currentStreak: number;
  totalBet: number;
  totalWin: number;
  totalJackpotWin: number;
  totalNet: number;
  bestWin: number;
  todayRounds: number;
  todayWinCount: number;
  todayWin: number;
  todayJackpotWin: number;
  todayBet: number;
  todayNet: number;
}

const DAY_MS = 86_400_000;

/** Net gain/loss for a single settled round (gross payout minus stake). */
export function calcNetProfit(bet: number, win: number): number {
  const safeBet = Number.isFinite(bet) ? Math.max(0, Math.floor(bet)) : 0;
  const safeWin = Number.isFinite(win) ? Math.max(0, Math.floor(win)) : 0;
  return safeWin - safeBet;
}

/** Pure, deterministic aggregate statistics over recorded local rounds. */
export function calcRoundStats(
  history: readonly RoundStatsEntry[],
  nowMs: number = Date.now(),
): RoundStats {
  let roundsCount = 0;
  let winCount = 0;
  let currentStreak = 0;
  let streakOpen = true;
  let totalBetSum = 0;
  let totalWinSum = 0;
  let totalJackpotWin = 0;
  let bestWin = 0;
  let todayRounds = 0;
  let todayWinCount = 0;
  let todayWin = 0;
  let todayJackpotWin = 0;
  let todayBet = 0;

  for (const item of history) {
    if (!item || !Number.isFinite(item.at)) continue;
    const bet = Number.isFinite(item.bet) ? Math.max(0, Math.floor(item.bet)) : 0;
    const win = Number.isFinite(item.win) ? Math.max(0, Math.floor(item.win)) : 0;
    const jackpotWin =
      typeof item.jackpotWin === "number" && Number.isFinite(item.jackpotWin)
        ? Math.max(0, Math.floor(item.jackpotWin))
        : 0;
    const grossGain = win + jackpotWin;

    roundsCount += 1;
    totalBetSum += bet;
    totalWinSum += grossGain;
    totalJackpotWin += jackpotWin;
    if (grossGain > bestWin) bestWin = grossGain;
    if (grossGain > 0) {
      winCount += 1;
      if (streakOpen) currentStreak += 1;
    } else {
      streakOpen = false;
    }

    if (nowMs - item.at < DAY_MS && item.at <= nowMs + 60_000) {
      todayRounds += 1;
      todayBet += bet;
      todayWin += grossGain;
      todayJackpotWin += jackpotWin;
      if (grossGain > 0) todayWinCount += 1;
    }
  }

  return {
    roundsCount,
    winCount,
    winRatePercent: roundsCount > 0 ? Math.round((winCount / roundsCount) * 100) : 0,
    currentStreak,
    totalBet: totalBetSum,
    totalWin: totalWinSum,
    totalJackpotWin,
    totalNet: totalWinSum - totalBetSum,
    bestWin,
    todayRounds,
    todayWinCount,
    todayWin,
    todayJackpotWin,
    todayBet,
    todayNet: todayWin - todayBet,
  };
}

/** Bets can only be placed while the countdown is running. */
export function canBet(secondsLeft: number, spinning: boolean): boolean {
  return secondsLeft > 0 && !spinning;
}

/** Contribution from a placed stake to the prize pool using JACKPOT_CONFIG. */
export function calcJackpotContribution(
  betAmount: number,
  config: JackpotConfig = JACKPOT_CONFIG,
): number {
  if (config.contributionRate === null || !Number.isFinite(config.contributionRate)) return 0;
  if (!Number.isFinite(betAmount) || betAmount <= 0) return 0;
  const clampedRate = Math.max(0, Math.min(1, config.contributionRate));
  return Math.floor(betAmount * clampedRate);
}

/** Whether the prize pool has reached the documented combo unlock/boost threshold. */
export function isComboBoostActive(
  pot: number,
  config: JackpotConfig = JACKPOT_CONFIG,
): boolean {
  if (config.comboUnlockThreshold === null || !Number.isFinite(config.comboUnlockThreshold)) {
    return false;
  }
  return Number.isFinite(pot) && pot >= config.comboUnlockThreshold;
}

export interface JackpotEntryEvaluation {
  key: BetKey;
  bet: number;
  won: boolean;
  payout: number;
  potentialShare: number;
}

export interface JackpotRoundSummary {
  /** True only when all required jackpot formula fields are configured (non-null). */
  configured: boolean;
  /** Number of placed bet entries evaluated independently (wins OR losses). */
  eligibleEntries: number;
  /** Total staked amount contributing to potential jackpot reward weighting. */
  totalStake: number;
  /** True if any individual bet entry won a jackpot payout in this round. */
  won: boolean;
  /** Total jackpot payout awarded in this round. */
  payout: number;
  /** Coins added to the prize pool from this round's stake. */
  potContribution: number;
  /** Remaining prize pool after contribution minus payout. */
  nextPot: number;
  entries: JackpotEntryEvaluation[];
  missingFields: string[];
}

/**
 * Evaluate independent jackpot participation for every placed bet entry,
 * regardless of whether the regular bet won or lost.
 * Never fabricates odds/shares when JACKPOT_CONFIG fields are null.
 */
export function evaluateJackpotRound(params: {
  bets: Bets;
  currentPot: number;
  config?: JackpotConfig;
  rng?: () => number;
}): JackpotRoundSummary {
  const { bets, currentPot, config = JACKPOT_CONFIG, rng = Math.random } = params;
  const safePot = Number.isFinite(currentPot) ? Math.max(0, Math.floor(currentPot)) : 0;

  const missingFields: string[] = [];
  if (config.contributionRate === null) missingFields.push("contributionRate");
  if (config.baseChancePerChip === null) missingFields.push("baseChancePerChip");
  if (config.rewardShareRatio === null) missingFields.push("rewardShareRatio");
  if (config.comboUnlockThreshold === null) missingFields.push("comboUnlockThreshold");
  if (config.comboBoostWeight === null) missingFields.push("comboBoostWeight");

  const activeEntries: Array<{ key: BetKey; bet: number }> = [];
  let totalStake = 0;
  for (const [k, v] of Object.entries(bets)) {
    if (!isBetKey(k)) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) continue;
    const bet = Math.floor(v);
    activeEntries.push({ key: k, bet });
    totalStake += bet;
  }

  const potContribution = calcJackpotContribution(totalStake, config);
  let workingPot = safePot + potContribution;

  const canRoll =
    config.baseChancePerChip !== null &&
    Number.isFinite(config.baseChancePerChip) &&
    config.rewardShareRatio !== null &&
    Number.isFinite(config.rewardShareRatio);

  if (!canRoll || activeEntries.length === 0) {
    return {
      configured: canRoll && config.contributionRate !== null,
      eligibleEntries: activeEntries.length,
      totalStake,
      won: false,
      payout: 0,
      potContribution,
      nextPot: workingPot,
      entries: activeEntries.map(({ key, bet }) => ({
        key,
        bet,
        won: false,
        payout: 0,
        potentialShare: 0,
      })),
      missingFields,
    };
  }

  const chance = Math.max(0, Math.min(1, config.baseChancePerChip!));
  const shareRatio = Math.max(0, config.rewardShareRatio!);
  let totalJackpotPayout = 0;
  const entries: JackpotEntryEvaluation[] = [];

  for (const { key, bet } of activeEntries) {
    // Higher stake yields a strictly larger potential reward share (capped at available pool)
    const potentialShare = Math.min(workingPot, Math.floor(workingPot * Math.min(1, bet * shareRatio)));
    const roll = Math.max(0, Math.min(0.9999999, rng()));
    const won = potentialShare > 0 && roll < chance;
    const payout = won ? potentialShare : 0;
    if (won) {
      totalJackpotPayout += payout;
      workingPot -= payout;
    }
    entries.push({ key, bet, won, payout, potentialShare });
  }

  return {
    configured: config.contributionRate !== null,
    eligibleEntries: activeEntries.length,
    totalStake,
    won: totalJackpotPayout > 0,
    payout: totalJackpotPayout,
    potContribution,
    nextPot: Math.max(0, workingPot),
    entries,
    missingFields,
  };
}

export function pickOutcome(rand: number = Math.random()): OutcomeId {
  const clamped = Number.isFinite(rand) ? Math.max(0, Math.min(0.9999999, rand)) : Math.random();
  let r = clamped * TOTAL_WEIGHT;
  for (const o of OUTCOMES) {
    if (r < o.weight) return o.id;
    r -= o.weight;
  }
  return "chicken";
}

/**
 * Pick a round result from the engine.
 * When combo unlock threshold is configured AND reached in the prize pool,
 * "salata" and "pizza" enter the draw pool with `comboBoostWeight`.
 * When unconfigured (default), behaves identically to `pickOutcome`.
 */
export function pickRoundResult(params?: {
  rand?: number;
  pot?: number;
  config?: JackpotConfig;
}): RoundResult {
  const {
    rand = Math.random(),
    pot = 0,
    config = JACKPOT_CONFIG,
  } = params ?? {};

  const boostActive =
    isComboBoostActive(pot, config) &&
    config.comboBoostWeight !== null &&
    Number.isFinite(config.comboBoostWeight) &&
    config.comboBoostWeight > 0;

  if (!boostActive) {
    return pickOutcome(rand);
  }

  const comboWeight = config.comboBoostWeight!;
  const totalWithCombos = TOTAL_WEIGHT + comboWeight * COMBO_KEYS.length;
  const clamped = Number.isFinite(rand) ? Math.max(0, Math.min(0.9999999, rand)) : Math.random();
  let r = clamped * totalWithCombos;

  for (const o of OUTCOMES) {
    if (r < o.weight) return o.id;
    r -= o.weight;
  }
  for (const key of COMBO_KEYS) {
    if (r < comboWeight) return key;
    r -= comboWeight;
  }
  return "pizza";
}

export interface DrawStep {
  index: number;
  at: number;
  progress: number;
}

/**
 * Build a clockwise eased spotlight sequence lasting `totalMs` that starts
 * immediately on `startIndex`, decelerates smoothly, and always terminates
 * strictly on `targetIndex`.
 */
export function buildDrawSequence(
  targetIndex: number,
  outcomeCount: number = OUTCOMES.length,
  totalMs: number = DRAW_SECONDS * 1000,
  fullLoops: number = 3,
  startIndex: number = 0,
): DrawStep[] {
  const safeCount = Math.max(1, Math.floor(outcomeCount));
  const safeStart = ((Math.floor(startIndex) % safeCount) + safeCount) % safeCount;
  const safeTarget = ((Math.floor(targetIndex) % safeCount) + safeCount) % safeCount;
  const safeLoops = Math.max(1, Math.floor(fullLoops));
  const safeTotalMs = Math.max(100, Math.floor(totalMs));
  const offset = (safeTarget - safeStart + safeCount) % safeCount;
  const steps = safeCount * safeLoops + offset;

  const intervalWeights: number[] = [];
  let weightSum = 0;
  for (let i = 1; i <= steps; i++) {
    const progress = i / steps;
    // Fast initial spin transitioning smoothly into a clear slow-down onto the winner
    const w = 1 + Math.pow(progress, 3) * 6.5;
    intervalWeights.push(w);
    weightSum += w;
  }

  const sequence: DrawStep[] = [{ index: safeStart, at: 0, progress: 0 }];
  let elapsed = 0;
  for (let i = 1; i <= steps; i++) {
    elapsed += (intervalWeights[i - 1]! / weightSum) * safeTotalMs;
    const at = i === steps ? safeTotalMs : Math.min(safeTotalMs, Math.round(elapsed));
    sequence.push({
      index: (safeStart + i) % safeCount,
      at,
      progress: i / steps,
    });
  }
  return sequence;
}

export function formatCoins(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000_000) return `${sign}${+(abs / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `${sign}${+(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${+(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${+(abs / 1000).toFixed(1)}K`;
  return `${sign}${Math.round(abs)}`;
}

export interface SettledRound {
  roundNumber: number;
  winner: RoundResult;
  bet: number;
  win: number;
  net: number;
  breakdown: BetBreakdownRow[];
  jackpot: JackpotRoundSummary;
}

/** Pure, deterministic settlement of a finished round (0-bet, loss, or win). */
export function settleRound(params: {
  roundNumber: number;
  bets: Bets;
  result: RoundResult;
  currentPot: number;
  config?: JackpotConfig;
  rng?: () => number;
}): SettledRound {
  const {
    roundNumber,
    bets,
    result,
    currentPot,
    config = JACKPOT_CONFIG,
    rng = Math.random,
  } = params;
  const placed = sanitizeBets(bets);
  const bet = totalBet(placed);
  const win = calcPayout(placed, result);
  const jackpot = evaluateJackpotRound({
    bets: placed,
    currentPot,
    config,
    rng,
  });
  const totalAward = win + jackpot.payout;
  const net = calcNetProfit(bet, totalAward);
  const breakdown = calcPayoutBreakdown(placed, result);

  return {
    roundNumber,
    winner: result,
    bet,
    win,
    net,
    breakdown,
    jackpot,
  };
}

export type RoundFeedbackMode = "none" | "win" | "loss" | "no_bet";

export interface RoundVisualFeedback {
  mode: RoundFeedbackMode;
  hasPlayerWin: boolean;
  totalBet: number;
  totalWin: number;
  slotWins: Partial<Record<BetKey, number>>;
}

/**
 * Derive visual announcement state strictly from the engine result and actual
 * calculated payouts (never from a cosmetic or hardcoded win flag).
 */
export function getRoundVisualFeedback(params: {
  bets: Bets;
  result: RoundResult | null;
  settled?: SettledRound | null;
}): RoundVisualFeedback {
  const { bets, result, settled = null } = params;
  const activeResult = settled?.winner ?? result;

  if (!activeResult) {
    return {
      mode: "none",
      hasPlayerWin: false,
      totalBet: 0,
      totalWin: 0,
      slotWins: {},
    };
  }

  const placed = sanitizeBets(bets);
  const betAmount = settled ? settled.bet : totalBet(placed);
  const breakdown = settled ? settled.breakdown : calcPayoutBreakdown(placed, activeResult);
  const slotWins: Partial<Record<BetKey, number>> = {};

  for (const row of breakdown) {
    if (row.isWinner && row.win > 0) {
      slotWins[row.key] = row.win;
    }
  }

  const totalWin = settled
    ? settled.win + settled.jackpot.payout
    : calcPayout(placed, activeResult);
  const hasPlayerWin = totalWin > 0;
  const mode: RoundFeedbackMode = hasPlayerWin
    ? "win"
    : betAmount > 0
      ? "loss"
      : "no_bet";

  return {
    mode,
    hasPlayerWin,
    totalBet: betAmount,
    totalWin,
    slotWins,
  };
}

/**
 * Cumulative recorded gross winnings required to permanently unlock Advanced Mode.
 * Strictly 1,000,000 virtual coins or more from winning rounds (settled.win + jackpot).
 */
export const ADVANCED_MODE_UNLOCK_THRESHOLD = 1_000_000;

export function isAdvancedModeUnlocked(totalRecordedWins: number): boolean {
  return Number.isFinite(totalRecordedWins) && totalRecordedWins >= ADVANCED_MODE_UNLOCK_THRESHOLD;
}

export interface AdvancedModeProgress {
  current: number;
  target: number;
  remaining: number;
  percent: number;
  isUnlocked: boolean;
}

export function getAdvancedModeProgress(totalRecordedWins: number): AdvancedModeProgress {
  const current = Number.isFinite(totalRecordedWins) ? Math.max(0, Math.floor(totalRecordedWins)) : 0;
  const target = ADVANCED_MODE_UNLOCK_THRESHOLD;
  const remaining = Math.max(0, target - current);
  const rawRatio = target > 0 ? (current / target) * 100 : 100;
  const percent = Math.min(100, Math.max(0, Math.round(rawRatio * 10) / 10));
  const isUnlocked = current >= target;

  return {
    current,
    target,
    remaining,
    percent,
    isUnlocked,
  };
}

