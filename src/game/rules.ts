import { ANIMAL_BY_ID, ANIMALS } from './animals';
import {
  CAMERA_MIN_X,
  CAMERA_VIEW_WIDTH,
  EXHAUSTED_DURATION,
  FINISH_LINE_X,
  getTrackConfig,
  INITIAL_COINS,
  LOMBA_MODE_ID,
  PHOTO_FINISH_GAP_THRESHOLD,
  POWER_NAP_DURATION,
  RACE_MODE_BY_ID,
  RANK_COIN_REWARDS,
  SKILL_DURATION,
  SKILL_STAMINA_RESTORE,
  SOLO_LOSE_COINS,
  SOLO_OUTCOME_CYCLE,
  SOLO_WIN_COINS,
  START_LINE_X,
  TOTAL_CUP_RACES,
  TRACK_SCREENS,
  TROPHY_SCHEMA_VERSION,
} from './constants';
import type {
  AiCoinsMap,
  AiDiamondsMap,
  AiDopingMap,
  AnimalId,
  AnimalSpec,
  AnimalTraining,
  BabyAnimalRental,
  CameraMode,
  CupRanksMap,
  DopingDuration,
  DopingInventory,
  DopingOffer,
  EvolutionTier,
  LombaPodiumLeader,
  LombaRunRecord,
  PersistedProgress,
  RaceModeId,
  RaceResultEntry,
  RunnerState,
  SoloOutcome,
  TrainingMap,
  TrainingStat,
  TrophyRank,
  TrophyRecord,
} from './types';

export const TOTAL_STAT_BARS = 9;
export const BASE_STAT_BARS = 1;
export const MAX_TRAINING_LEVEL = TOTAL_STAT_BARS - BASE_STAT_BARS; // 8 upgrades -> 9/9 bars
export const MAX_EVOLUTION_TIER: EvolutionTier = 4; // 0 = Normal, 1 = Elite (Perak), 2 = Master (Merah), 3 = Putih, 4 = Biru Terang
// Bar 2: 500, Bar 3: 1500, Bar 4: 2000, Bar 5: 2500, Bar 6: 3000, Bar 7: 3500, Bar 8: 4000, Bar 9: 4500
export const TRAINING_COSTS = [500, 1500, 2000, 2500, 3000, 3500, 4000, 4500] as const;

export const EVOLUTION_META: Record<
  EvolutionTier,
  {
    name: string;
    shortLabel: string;
    badgeBg: string;
    badgeText: string;
    borderColor: string;
  }
> = {
  0: {
    name: 'Normal',
    shortLabel: '',
    badgeBg: '',
    badgeText: '',
    borderColor: '#4A3F61',
  },
  1: {
    name: 'Elite (Perak)',
    shortLabel: 'ELITE',
    badgeBg: '#E2E8F0',
    badgeText: '#0F172A',
    borderColor: '#CBD5E1',
  },
  2: {
    name: 'Master (Merah)',
    shortLabel: 'MASTER',
    badgeBg: '#EF4444',
    badgeText: '#FEF08A',
    borderColor: '#FACC15',
  },
  3: {
    name: 'Legenda (Putih)',
    shortLabel: 'PUTIH',
    badgeBg: '#FFFFFF',
    badgeText: '#991B1B',
    borderColor: '#EF4444',
  },
  4: {
    name: 'Biru Terang (Max)',
    shortLabel: 'BIRU',
    badgeBg: '#38BDF8',
    badgeText: '#082F49',
    borderColor: '#FFFFFF',
  },
};

export type StatBarSlotKind = 'empty' | 'normal' | 'gold' | 'red' | 'white' | 'bright_blue';

/**
 * Computes exact bar fill styling per evolution tier:
 * - Normal (0): slots 1..9 use normal stat color
 * - Elite (1, Perak): slot 1 is GOLD (emas), slots 2..9 use normal stat color
 * - Master (2, Merah): slot 1 is RED (merah), slots 2..9 are GOLD (emas)
 * - Legenda (3, Putih): slot 1 is WHITE (putih), slots 2..9 are RED (merah)
 * - Biru Terang (4): slot 1 is BRIGHT BLUE (biru terang), slots 2..9 are WHITE (putih)
 */
export function getStatBarSlotStyle(
  evolution: EvolutionTier,
  slot: number,
  filledBars: number,
  normalColor: string,
): { kind: StatBarSlotKind; background: string; borderColor: string } {
  if (slot > filledBars) {
    return { kind: 'empty', background: '#09090B', borderColor: '#3B334D' };
  }
  if (evolution === 1) {
    if (slot === 1) {
      return {
        kind: 'gold',
        background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)',
        borderColor: '#FEF08A',
      };
    }
    return { kind: 'normal', background: normalColor, borderColor: '#3B334D' };
  }
  if (evolution === 2) {
    if (slot === 1) {
      return {
        kind: 'red',
        background: 'linear-gradient(180deg, #FCA5A5 0%, #EF4444 50%, #991B1B 100%)',
        borderColor: '#FCA5A5',
      };
    }
    return {
      kind: 'gold',
      background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)',
      borderColor: '#FEF08A',
    };
  }
  if (evolution === 3) {
    if (slot === 1) {
      return {
        kind: 'white',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 60%, #CBD5E1 100%)',
        borderColor: '#FFFFFF',
      };
    }
    return {
      kind: 'red',
      background: 'linear-gradient(180deg, #FCA5A5 0%, #EF4444 50%, #991B1B 100%)',
      borderColor: '#FCA5A5',
    };
  }
  if (evolution === 4) {
    if (slot === 1) {
      return {
        kind: 'bright_blue',
        background: 'linear-gradient(180deg, #BAE6FD 0%, #38BDF8 50%, #0284C7 100%)',
        borderColor: '#7DD3FC',
      };
    }
    return {
      kind: 'white',
      background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 60%, #CBD5E1 100%)',
      borderColor: '#FFFFFF',
    };
  }
  return { kind: 'normal', background: normalColor, borderColor: '#3B334D' };
}

export function getEvolutionTier(training: AnimalTraining | undefined): EvolutionTier {
  const raw = training?.evolution ?? 0;
  return clamp(Math.round(raw), 0, MAX_EVOLUTION_TIER) as EvolutionTier;
}

export const SPEED_BAR_COIN_VALUE = 100;
export const STAMINA_BAR_COIN_VALUE = 250;
export const BURST_BAR_DIAMOND_VALUE = 1;
export const COINS_PER_DIAMOND = 500;
export const DOPING_SPEED_BONUS = 180;
export const DOPING_SPEED_MULTIPLIER = 5; // Doping Daya Ledak = 5x kecepatan bar latihan hewan

// Exact proportional scaling: 9 bars = 100%, 1 bar = 1/9 x 100% (~11.1%)
export const RACE_DISTANCE = FINISH_LINE_X - START_LINE_X; // 4322m from start line to finish line
export const MAX_SPEED_AT_9_BARS = 450; // 1 bar = 50 m/d, 2 bar = 100 m/d, ..., 9 bar = 450 m/d (100%)
export const MAX_SPRINT_BONUS_AT_9_BARS = 144; // 1 bar = +16 m/d, ..., 9 bar = +144 m/d
export const MAX_SKILL_BONUS_AT_9_BARS = 180; // 1 bar = +20 m/d, ..., 9 bar = +180 m/d
export const MAX_STAMINA_AT_9_BARS = 225;
export const MAX_STAMINA_REGEN_AT_9_BARS = 36;

export const DOPING_DURATIONS: readonly DopingDuration[] = [1, 2, 3, 4, 5] as const;

export const DOPING_CATALOG: readonly DopingOffer[] = [
  {
    duration: 1,
    coinEquivalent: 1500,
    diamondCost: 3,
    label: 'Doping 1 Detik',
    desc: 'Ledakan daya ledak cepat 1 detik di lintasan',
  },
  {
    duration: 2,
    coinEquivalent: 3000,
    diamondCost: 6,
    label: 'Doping 2 Detik',
    desc: 'Dorongan daya ledak mantap selama 2 detik penuh',
  },
  {
    duration: 3,
    coinEquivalent: 3500,
    diamondCost: 7,
    label: 'Doping 3 Detik',
    desc: 'Turbo daya ledak 3 detik untuk menyalip barisan depan',
  },
  {
    duration: 4,
    coinEquivalent: 4500,
    diamondCost: 9,
    label: 'Doping 4 Detik',
    desc: 'Akselerasi super 4 detik menembus layar akhir',
  },
  {
    duration: 5,
    coinEquivalent: 5000,
    diamondCost: 10,
    label: 'Doping 5 Detik',
    desc: 'Daya ledak maksimal 5 detik menuju garis finish',
  },
] as const;

export function createEmptyDopingInventory(): DopingInventory {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function getFirstOwnedDoping(inventory: DopingInventory): DopingDuration | null {
  for (let i = DOPING_DURATIONS.length - 1; i >= 0; i--) {
    const dur = DOPING_DURATIONS[i];
    if ((inventory[dur] ?? 0) > 0) return dur;
  }
  return null;
}

function decrementTrainingStat(
  trainingMap: TrainingMap,
  animalId: AnimalId,
  stat: TrainingStat,
): TrainingMap | null {
  const current = getAnimalTraining(trainingMap, animalId);
  if (current[stat] <= 0) return null;
  const evolution = getEvolutionTier(current);
  const updatedAnimal: AnimalTraining =
    evolution > 0
      ? {
          speed: current.speed,
          stamina: current.stamina,
          burst: current.burst,
          evolution,
          [stat]: current[stat] - 1,
        }
      : {
          speed: current.speed,
          stamina: current.stamina,
          burst: current.burst,
          [stat]: current[stat] - 1,
        };
  const nextTraining: TrainingMap = { ...trainingMap };
  if (
    updatedAnimal.speed === 0 &&
    updatedAnimal.stamina === 0 &&
    updatedAnimal.burst === 0 &&
    evolution === 0
  ) {
    delete nextTraining[animalId];
  } else {
    nextTraining[animalId] = updatedAnimal;
  }
  return nextTraining;
}

export function exchangeSpeedBarForCoins(
  coins: number,
  trainingMap: TrainingMap,
  animalId: AnimalId,
): { ok: boolean; coins: number; training: TrainingMap; gained: number } {
  const nextTraining = decrementTrainingStat(trainingMap, animalId, 'speed');
  if (!nextTraining) {
    return { ok: false, coins, training: trainingMap, gained: 0 };
  }
  return {
    ok: true,
    coins: coins + SPEED_BAR_COIN_VALUE,
    training: nextTraining,
    gained: SPEED_BAR_COIN_VALUE,
  };
}

export function exchangeStaminaBarForCoins(
  coins: number,
  trainingMap: TrainingMap,
  animalId: AnimalId,
): { ok: boolean; coins: number; training: TrainingMap; gained: number } {
  const nextTraining = decrementTrainingStat(trainingMap, animalId, 'stamina');
  if (!nextTraining) {
    return { ok: false, coins, training: trainingMap, gained: 0 };
  }
  return {
    ok: true,
    coins: coins + STAMINA_BAR_COIN_VALUE,
    training: nextTraining,
    gained: STAMINA_BAR_COIN_VALUE,
  };
}

export function exchangeBurstBarForDiamonds(
  diamonds: number,
  trainingMap: TrainingMap,
  animalId: AnimalId,
): { ok: boolean; diamonds: number; training: TrainingMap; gained: number } {
  const nextTraining = decrementTrainingStat(trainingMap, animalId, 'burst');
  if (!nextTraining) {
    return { ok: false, diamonds, training: trainingMap, gained: 0 };
  }
  return {
    ok: true,
    diamonds: diamonds + BURST_BAR_DIAMOND_VALUE,
    training: nextTraining,
    gained: BURST_BAR_DIAMOND_VALUE,
  };
}

export function exchangeCoinsForDiamonds(
  coins: number,
  diamonds: number,
  diamondCount = 1,
): { ok: boolean; coins: number; diamonds: number; spentCoins: number } {
  const qty = Math.max(1, Math.floor(diamondCount));
  const spentCoins = qty * COINS_PER_DIAMOND;
  if (coins < spentCoins) {
    return { ok: false, coins, diamonds, spentCoins: 0 };
  }
  return {
    ok: true,
    coins: coins - spentCoins,
    diamonds: diamonds + qty,
    spentCoins,
  };
}

export function exchangeDiamondsForCoins(
  coins: number,
  diamonds: number,
  diamondCount = 1,
): { ok: boolean; coins: number; diamonds: number; gainedCoins: number; spentDiamonds: number } {
  const qty = Math.max(1, Math.floor(diamondCount));
  if (diamonds < qty) {
    return { ok: false, coins, diamonds, gainedCoins: 0, spentDiamonds: 0 };
  }
  const gainedCoins = qty * COINS_PER_DIAMOND;
  return {
    ok: true,
    coins: coins + gainedCoins,
    diamonds: diamonds - qty,
    gainedCoins,
    spentDiamonds: qty,
  };
}

export function buyDopingWithDiamonds(
  diamonds: number,
  inventory: DopingInventory,
  duration: DopingDuration,
): { ok: boolean; diamonds: number; inventory: DopingInventory; cost: number } {
  const offer = DOPING_CATALOG.find((item) => item.duration === duration);
  if (!offer || diamonds < offer.diamondCost) {
    return { ok: false, diamonds, inventory, cost: offer?.diamondCost ?? 0 };
  }
  const nextInventory: DopingInventory = {
    ...inventory,
    [duration]: (inventory[duration] ?? 0) + 1,
  };
  return {
    ok: true,
    diamonds: diamonds - offer.diamondCost,
    inventory: nextInventory,
    cost: offer.diamondCost,
  };
}

export function consumeDopingItem(
  inventory: DopingInventory,
  duration: DopingDuration,
): { ok: boolean; inventory: DopingInventory; nextEquipped: DopingDuration | null } {
  const currentCount = inventory[duration] ?? 0;
  if (currentCount <= 0) {
    return { ok: false, inventory, nextEquipped: getFirstOwnedDoping(inventory) };
  }
  const nextInventory: DopingInventory = {
    ...inventory,
    [duration]: currentCount - 1,
  };
  const nextEquipped =
    nextInventory[duration] > 0 ? duration : getFirstOwnedDoping(nextInventory);
  return { ok: true, inventory: nextInventory, nextEquipped };
}

export function getAnimalTraining(
  trainingMap: TrainingMap | undefined,
  id: AnimalId,
): AnimalTraining {
  const entry = trainingMap?.[id];
  const speed = clamp(Math.round(entry?.speed ?? 0), 0, MAX_TRAINING_LEVEL);
  const stamina = clamp(Math.round(entry?.stamina ?? 0), 0, MAX_TRAINING_LEVEL);
  const burst = clamp(Math.round(entry?.burst ?? 0), 0, MAX_TRAINING_LEVEL);
  const evolution = getEvolutionTier(entry);
  return evolution > 0 ? { speed, stamina, burst, evolution } : { speed, stamina, burst };
}

export function getTrainingCost(currentLevel: number): number | null {
  if (currentLevel < 0 || currentLevel >= MAX_TRAINING_LEVEL) return null;
  return TRAINING_COSTS[currentLevel] ?? null;
}

export function getEffectiveAnimalStats(
  spec: AnimalSpec,
  training: AnimalTraining,
  trackScreens: number = TRACK_SCREENS,
) {
  const track = getTrackConfig(trackScreens);
  const evolution = getEvolutionTier(training);
  const speedBars = clamp(spec.stats.speed + training.speed, BASE_STAT_BARS, TOTAL_STAT_BARS);
  const staminaBars = clamp(spec.stats.stamina + training.stamina, BASE_STAT_BARS, TOTAL_STAT_BARS);
  const burstBars = clamp(spec.stats.burst + training.burst, BASE_STAT_BARS, TOTAL_STAT_BARS);

  // Cumulative progression across evolutions:
  // Normal (0): 1..9 -> 11%..100%
  // Elite  (1): 10..18 -> 111%..200%
  // Master (2): 19..27 -> 211%..300%
  const totalSpeedBars = evolution * TOTAL_STAT_BARS + speedBars;
  const totalStaminaBars = evolution * TOTAL_STAT_BARS + staminaBars;
  const totalBurstBars = evolution * TOTAL_STAT_BARS + burstBars;

  const speedRatio = totalSpeedBars / TOTAL_STAT_BARS;
  const staminaRatio = totalStaminaBars / TOTAL_STAT_BARS;
  const burstRatio = totalBurstBars / TOTAL_STAT_BARS;

  const rawEndurance = track.raceDistance * Math.min(1, staminaRatio);
  const minPlayableEndurance = Math.min(track.raceDistance * 0.52, 220);
  const neverExhausts = totalStaminaBars >= TOTAL_STAT_BARS;
  const enduranceDistance = neverExhausts
    ? track.raceDistance
    : Math.max(rawEndurance, minPlayableEndurance);

  return {
    evolution,
    speedBars,
    staminaBars,
    burstBars,
    totalSpeedBars,
    totalStaminaBars,
    totalBurstBars,
    speedPercent: Math.round(speedRatio * 100),
    staminaPercent: Math.round(staminaRatio * 100),
    burstPercent: Math.round(burstRatio * 100),
    enduranceDistance, // (staminaBars/9) * 100% of track (with smooth playable floor on 1-2 screen sprints)
    neverExhausts, // >= 9 total bars (Normal 9/9, Elite, Master) = anti-loyo to finish
    baseSpeed: MAX_SPEED_AT_9_BARS * speedRatio,
    staminaMax: Math.round(40 + MAX_STAMINA_AT_9_BARS * staminaRatio),
    staminaRegen: 6 + MAX_STAMINA_REGEN_AT_9_BARS * staminaRatio,
    sprintBonus: MAX_SPRINT_BONUS_AT_9_BARS * burstRatio,
    skillBonus: MAX_SKILL_BONUS_AT_9_BARS * burstRatio,
    skillChargeBonus: (evolution * MAX_TRAINING_LEVEL + training.burst) * 1.1,
  };
}

export function applyTrainingUpgrade(
  coins: number,
  trainingMap: TrainingMap,
  animalId: AnimalId,
  stat: TrainingStat,
): {
  ok: boolean;
  coins: number;
  training: TrainingMap;
  cost: number;
  evolvedTo: EvolutionTier | null;
} {
  const current = getAnimalTraining(trainingMap, animalId);
  const currentEvo = getEvolutionTier(current);
  const level = current[stat];
  const cost = getTrainingCost(level);
  if (cost === null || coins < cost) {
    return { ok: false, coins, training: trainingMap, cost: cost ?? 0, evolvedTo: null };
  }

  const nextSpeed = stat === 'speed' ? level + 1 : current.speed;
  const nextStamina = stat === 'stamina' ? level + 1 : current.stamina;
  const nextBurst = stat === 'burst' ? level + 1 : current.burst;

  // Automatic evolution once ALL 3 stats reach max (9/9):
  // Normal (0) -> Elite/Perak (1) with Bar 1 Gold
  // Elite  (1) -> Master      (2) with Bar 1 Red, Bars 2..9 Gold
  if (
    nextSpeed >= MAX_TRAINING_LEVEL &&
    nextStamina >= MAX_TRAINING_LEVEL &&
    nextBurst >= MAX_TRAINING_LEVEL &&
    currentEvo < MAX_EVOLUTION_TIER
  ) {
    const evolvedTo = (currentEvo + 1) as EvolutionTier;
    const evolvedAnimal: AnimalTraining = {
      speed: 0,
      stamina: 0,
      burst: 0,
      evolution: evolvedTo,
    };
    return {
      ok: true,
      coins: coins - cost,
      training: {
        ...trainingMap,
        [animalId]: evolvedAnimal,
      },
      cost,
      evolvedTo,
    };
  }

  const updatedAnimal: AnimalTraining =
    currentEvo > 0
      ? {
          speed: nextSpeed,
          stamina: nextStamina,
          burst: nextBurst,
          evolution: currentEvo,
        }
      : {
          speed: nextSpeed,
          stamina: nextStamina,
          burst: nextBurst,
        };

  return {
    ok: true,
    coins: coins - cost,
    training: {
      ...trainingMap,
      [animalId]: updatedAnimal,
    },
    cost,
    evolvedTo: null,
  };
}

export function getAiCoins(
  aiCoinsMap: AiCoinsMap | undefined,
  id: AnimalId,
): number {
  const val = aiCoinsMap?.[id];
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.round(val))
    : INITIAL_COINS;
}

export function getAiDiamonds(
  aiDiamondsMap: AiDiamondsMap | undefined,
  id: AnimalId,
): number {
  const val = aiDiamondsMap?.[id];
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(0, Math.floor(val))
    : 0;
}

export function getAiDopingInventory(
  aiDopingMap: AiDopingMap | undefined,
  id: AnimalId,
): DopingInventory {
  const entry = aiDopingMap?.[id];
  if (!entry) return createEmptyDopingInventory();
  return {
    1: Math.max(0, Math.floor(entry[1] ?? 0)),
    2: Math.max(0, Math.floor(entry[2] ?? 0)),
    3: Math.max(0, Math.floor(entry[3] ?? 0)),
    4: Math.max(0, Math.floor(entry[4] ?? 0)),
    5: Math.max(0, Math.floor(entry[5] ?? 0)),
  };
}

export function countTotalDoping(inventory: DopingInventory | undefined): number {
  if (!inventory) return 0;
  let total = 0;
  for (const dur of DOPING_DURATIONS) {
    total += Math.max(0, Math.floor(inventory[dur] ?? 0));
  }
  return total;
}

export function awardAiRaceCoins(
  aiCoinsMap: AiCoinsMap,
  standings: ReadonlyArray<{ id: AnimalId; isHuman: boolean; rank: number }>,
): AiCoinsMap {
  const next: AiCoinsMap = { ...aiCoinsMap };
  for (const entry of standings) {
    if (entry.isHuman) continue;
    next[entry.id] = getAiCoins(next, entry.id) + calculateCoinReward(entry.rank);
  }
  return next;
}

/**
 * Awards post-race coins & diamonds to AI competitors:
 * - Standard race coin rewards for all 7 AIs
 * - +1 Diamond bonus for an AI winning 1st place in a race
 * - Exact Lomba trophy bonus coins & diamonds (J1: 3000+3, J2: 2000+2, J3: 1000+1) for AI trophy winners
 */
export function awardAiRaceRewards(
  aiCoinsMap: AiCoinsMap,
  aiDiamondsMap: AiDiamondsMap,
  standings: ReadonlyArray<{ id: AnimalId; isHuman: boolean; rank: number }>,
  awardedAiTrophies: readonly TrophyRecord[] = [],
): { aiCoins: AiCoinsMap; aiDiamonds: AiDiamondsMap } {
  const nextCoins = awardAiRaceCoins(aiCoinsMap, standings);
  const nextDiamonds: AiDiamondsMap = { ...aiDiamondsMap };

  for (const entry of standings) {
    if (entry.isHuman) continue;
    if (entry.rank === 1) {
      nextDiamonds[entry.id] = getAiDiamonds(nextDiamonds, entry.id) + 1;
    }
  }

  for (const trophy of awardedAiTrophies) {
    if (!trophy.isAi) continue;
    const bonus = getLombaTrophyReward(trophy.rank);
    if (bonus.coins > 0) {
      nextCoins[trophy.animalId] = getAiCoins(nextCoins, trophy.animalId) + bonus.coins;
    }
    if (bonus.diamonds > 0) {
      nextDiamonds[trophy.animalId] =
        getAiDiamonds(nextDiamonds, trophy.animalId) + bonus.diamonds;
    }
  }

  return { aiCoins: nextCoins, aiDiamonds: nextDiamonds };
}

export type AiTrainingAction =
  | 'upgrade'
  | 'sell_bar'
  | 'buy_diamonds'
  | 'diamond_to_coins'
  | 'buy_doping'
  | 'earn'
  | 'none';

export interface AiTrainingStepResult {
  changed: boolean;
  action: AiTrainingAction;
  animalId: AnimalId | null;
  stat: TrainingStat | null;
  newBars: number;
  evolvedTo: EvolutionTier | null;
  costOrGain: number;
  dopingDuration: DopingDuration | null;
  detailLabel: string;
  aiTraining: TrainingMap;
  aiCoins: AiCoinsMap;
  aiDiamonds: AiDiamondsMap;
  aiDoping: AiDopingMap;
}

const ARCHETYPE_STAT_ORDER: Record<AnimalSpec['archetype'], readonly TrainingStat[]> = {
  front_runner: ['speed', 'stamina', 'burst'],
  stalker: ['speed', 'stamina', 'burst'],
  closer: ['stamina', 'speed', 'burst'],
  wildcard: ['speed', 'burst', 'stamina'],
};

const MIN_DOPING_DIAMOND_COST = DOPING_CATALOG[0].diamondCost; // 3 diamonds (1d)

function pickBestAffordableDoping(diamonds: number): DopingOffer | null {
  for (let i = DOPING_CATALOG.length - 1; i >= 0; i--) {
    if (diamonds >= DOPING_CATALOG[i].diamondCost) {
      return DOPING_CATALOG[i];
    }
  }
  return null;
}

/**
 * HARD-level autonomous AI economy & strategy step:
 * Actively looks for ways to defeat the Human player by:
 * 1) Evolving immediately when 1 upgrade away from Elite/Master
 * 2) Buying Doping with Diamonds when affordable
 * 3) Spending Diamonds to buy Coins (1 Diamond = 500 Koin) to afford crucial stat/evolution upgrades
 * 4) Selling bars (Burst -> +1 Diamond, Stamina -> +250 Koin, Speed -> +100 Koin) to raise cash/diamonds for Doping or key Speed upgrades
 * 5) Converting Coins -> Diamonds (500 Koin -> 1 Diamond) to stock up on Doping
 * 6) Upgrading Speed/Stamina/Burst aggressively to match or surpass Human Player 1
 * 7) Running Hard sparring drills (+650 Koin AI) when short on funds
 */
export function stepAutonomousAiTraining(
  aiTraining: TrainingMap,
  aiCoins: AiCoinsMap,
  playerId: AnimalId,
  humanTraining: TrainingMap,
  rng: () => number = Math.random,
  aiDiamonds: AiDiamondsMap = {},
  aiDoping: AiDopingMap = {},
  humanHasDoping = false,
): AiTrainingStepResult {
  const aiSpecs = ANIMALS.filter((a) => a.id !== playerId);
  const noop = (): AiTrainingStepResult => ({
    changed: false,
    action: 'none',
    animalId: null,
    stat: null,
    newBars: BASE_STAT_BARS,
    evolvedTo: null,
    costOrGain: 0,
    dopingDuration: null,
    detailLabel: '',
    aiTraining,
    aiCoins,
    aiDiamonds,
    aiDoping,
  });

  if (aiSpecs.length === 0) return noop();

  const humanStats = getAnimalTraining(humanTraining, playerId);
  const humanEvo = getEvolutionTier(humanStats);
  const humanTotalSpeed = humanEvo * TOTAL_STAT_BARS + humanStats.speed;
  const humanTotalScore =
    humanEvo * (TOTAL_STAT_BARS * 3) +
    humanStats.speed +
    humanStats.stamina +
    humanStats.burst;
  const humanPeakScore =
    humanEvo * TOTAL_STAT_BARS +
    Math.max(humanStats.speed, humanStats.stamina, humanStats.burst);
  // HARD AI pushes aggressively past the human (up to +4 bars ahead, all the way to Master 27/27)
  const maxTargetScore = Math.min(
    MAX_EVOLUTION_TIER * TOTAL_STAT_BARS + MAX_TRAINING_LEVEL,
    Math.max(4, humanPeakScore + 4),
  );

  // --- PRIORITY 0: Immediate Evolution Trigger (1 upgrade away from Elite / Master) ---
  for (const spec of aiSpecs) {
    const tr = getAnimalTraining(aiTraining, spec.id);
    const aiEvo = getEvolutionTier(tr);
    if (aiEvo >= MAX_EVOLUTION_TIER) continue;
    const coins = getAiCoins(aiCoins, spec.id);
    const stats: TrainingStat[] = ['speed', 'stamina', 'burst'];
    const maxedCount = stats.filter((s) => tr[s] >= MAX_TRAINING_LEVEL).length;
    if (maxedCount === 2) {
      const lastStat = stats.find((s) => tr[s] === MAX_TRAINING_LEVEL - 1);
      if (lastStat) {
        const cost = getTrainingCost(tr[lastStat]);
        if (cost !== null && coins >= cost) {
          const outcome = applyTrainingUpgrade(coins, aiTraining, spec.id, lastStat);
          if (outcome.ok) {
            const nextAiCoins: AiCoinsMap = { ...aiCoins, [spec.id]: outcome.coins };
            const updatedLevel = getAnimalTraining(outcome.training, spec.id)[lastStat];
            const evoLabel = outcome.evolvedTo
              ? `✨ ${spec.name} (AI HARD) BEREVOLUSI ke ${EVOLUTION_META[outcome.evolvedTo].name}!`
              : `${spec.name} (AI HARD) naik bar!`;
            return {
              changed: true,
              action: 'upgrade',
              animalId: spec.id,
              stat: lastStat,
              newBars: BASE_STAT_BARS + updatedLevel,
              evolvedTo: outcome.evolvedTo,
              costOrGain: outcome.cost,
              dopingDuration: null,
              detailLabel: evoLabel,
              aiTraining: outcome.training,
              aiCoins: nextAiCoins,
              aiDiamonds,
              aiDoping,
            };
          }
        }
      }
    }
  }

  // --- PRIORITY 1: Buy Doping with Diamonds when affordable ---
  const dopingBuyers: Array<{ spec: AnimalSpec; offer: DopingOffer; ownedCount: number }> = [];
  for (const spec of aiSpecs) {
    const diamonds = getAiDiamonds(aiDiamonds, spec.id);
    if (diamonds < MIN_DOPING_DIAMOND_COST) continue;
    const inv = getAiDopingInventory(aiDoping, spec.id);
    const ownedCount = countTotalDoping(inv);
    if (ownedCount >= 3) continue;
    const offer = pickBestAffordableDoping(diamonds);
    if (offer) {
      dopingBuyers.push({ spec, offer, ownedCount });
    }
  }

  if (dopingBuyers.length > 0) {
    dopingBuyers.sort((a, b) => a.ownedCount - b.ownedCount || b.offer.duration - a.offer.duration);
    const chosen = dopingBuyers[0];
    const curDiamonds = getAiDiamonds(aiDiamonds, chosen.spec.id);
    const curInv = getAiDopingInventory(aiDoping, chosen.spec.id);
    const bought = buyDopingWithDiamonds(curDiamonds, curInv, chosen.offer.duration);
    if (bought.ok) {
      return {
        changed: true,
        action: 'buy_doping',
        animalId: chosen.spec.id,
        stat: null,
        newBars: BASE_STAT_BARS,
        evolvedTo: null,
        costOrGain: bought.cost,
        dopingDuration: chosen.offer.duration,
        detailLabel: `⚡ ${chosen.spec.name} (AI HARD) beli ${chosen.offer.label} (${bought.cost} 💎) untuk mengalahkan Manusia!`,
        aiTraining,
        aiCoins,
        aiDiamonds: { ...aiDiamonds, [chosen.spec.id]: bought.diamonds },
        aiDoping: { ...aiDoping, [chosen.spec.id]: bought.inventory },
      };
    }
  }

  // --- PRIORITY 2: Spend Diamonds to Buy Coins (1 Diamond = 500 Koin) for a crucial upgrade ---
  for (const spec of aiSpecs) {
    const diamonds = getAiDiamonds(aiDiamonds, spec.id);
    if (diamonds <= 0) continue;
    const tr = getAnimalTraining(aiTraining, spec.id);
    const aiEvo = getEvolutionTier(tr);
    const coins = getAiCoins(aiCoins, spec.id);
    const ownedDoping = countTotalDoping(getAiDopingInventory(aiDoping, spec.id));
    // Prefer buying coins when AI already has doping OR doesn't have enough diamonds for doping yet & needs speed/stamina/evolution
    const shouldConvertForStats = ownedDoping > 0 || diamonds < MIN_DOPING_DIAMOND_COST;
    if (!shouldConvertForStats) continue;

    const priorityStats: TrainingStat[] =
      ownedDoping > 0 ? ['speed', 'stamina', 'burst'] : ['speed', 'stamina'];
    for (const stat of priorityStats) {
      const lvl = tr[stat];
      const statScore = aiEvo * TOTAL_STAT_BARS + lvl;
      if (lvl >= MAX_TRAINING_LEVEL || statScore >= maxTargetScore) continue;
      const cost = getTrainingCost(lvl);
      if (cost === null || coins >= cost) continue;
      const deficit = cost - coins;
      const neededDiamonds = Math.ceil(deficit / COINS_PER_DIAMOND);
      if (neededDiamonds >= 1 && neededDiamonds <= diamonds) {
        const res = exchangeDiamondsForCoins(coins, diamonds, neededDiamonds);
        if (res.ok) {
          return {
            changed: true,
            action: 'diamond_to_coins',
            animalId: spec.id,
            stat,
            newBars: BASE_STAT_BARS + lvl,
            evolvedTo: null,
            costOrGain: res.gainedCoins,
            dopingDuration: null,
            detailLabel: `💎 ${spec.name} (AI HARD) belanjakan ${res.spentDiamonds} 💎 → +${res.gainedCoins} Koin demi kejar bar!`,
            aiTraining,
            aiCoins: { ...aiCoins, [spec.id]: res.coins },
            aiDiamonds: { ...aiDiamonds, [spec.id]: res.diamonds },
            aiDoping,
          };
        }
      }
    }
  }

  // --- PRIORITY 3: Strategically Sell Bars to Raise Coins or Diamonds for Doping / Counter-Upgrades ---
  const sellCandidates: Array<{
    spec: AnimalSpec;
    stat: TrainingStat;
    reason: 'doping_diamond' | 'doping_coin' | 'speed_fund';
    urgency: number;
  }> = [];

  for (const spec of aiSpecs) {
    const tr = getAnimalTraining(aiTraining, spec.id);
    const aiEvo = getEvolutionTier(tr);
    // Do not cannibalize stats right when close to evolving!
    const nearEvolution =
      aiEvo < MAX_EVOLUTION_TIER && tr.speed >= 6 && tr.stamina >= 6 && tr.burst >= 6;
    if (nearEvolution) continue;

    const coins = getAiCoins(aiCoins, spec.id);
    const diamonds = getAiDiamonds(aiDiamonds, spec.id);
    const ownedDoping = countTotalDoping(getAiDopingInventory(aiDoping, spec.id));
    const aiTotalScore = aiEvo * (TOTAL_STAT_BARS * 3) + tr.speed + tr.stamina + tr.burst;
    const aiTotalSpeed = aiEvo * TOTAL_STAT_BARS + tr.speed;
    const trailingHuman = aiTotalScore <= humanTotalScore || humanHasDoping;

    // 3A: Sell Burst bar (+1 Diamond) to reach Doping faster
    if (
      ownedDoping === 0 &&
      tr.burst >= 1 &&
      (diamonds >= MIN_DOPING_DIAMOND_COST - 1 || (trailingHuman && tr.burst >= 2))
    ) {
      sellCandidates.push({
        spec,
        stat: 'burst',
        reason: 'doping_diamond',
        urgency: diamonds >= MIN_DOPING_DIAMOND_COST - 1 ? 100 : 75,
      });
    }

    // 3B: Sell Stamina (+250 Koin) or Speed (+100 Koin) bar to hit 500 Koin -> Diamond -> Doping
    if (ownedDoping === 0 && diamonds >= 1 && coins < COINS_PER_DIAMOND) {
      if (tr.stamina >= 2 && coins + STAMINA_BAR_COIN_VALUE >= COINS_PER_DIAMOND) {
        sellCandidates.push({
          spec,
          stat: 'stamina',
          reason: 'doping_coin',
          urgency: 85,
        });
      } else if (tr.speed >= 3 && coins + SPEED_BAR_COIN_VALUE >= COINS_PER_DIAMOND) {
        sellCandidates.push({
          spec,
          stat: 'speed',
          reason: 'doping_coin',
          urgency: 70,
        });
      }
    }

    // 3C: Sell spare Stamina bar (+250 Koin) when trailing Human Speed and 250 Koin unlocks Speed upgrade!
    if (aiTotalSpeed < humanTotalSpeed && tr.stamina >= 3 && tr.speed < MAX_TRAINING_LEVEL) {
      const speedCost = getTrainingCost(tr.speed);
      if (speedCost !== null && coins < speedCost && coins + STAMINA_BAR_COIN_VALUE >= speedCost) {
        sellCandidates.push({
          spec,
          stat: 'stamina',
          reason: 'speed_fund',
          urgency: 80,
        });
      }
    }
  }

  if (sellCandidates.length > 0) {
    sellCandidates.sort((a, b) => b.urgency - a.urgency);
    const pick = sellCandidates[0];
    const curCoins = getAiCoins(aiCoins, pick.spec.id);
    const curDiamonds = getAiDiamonds(aiDiamonds, pick.spec.id);

    if (pick.stat === 'burst') {
      const res = exchangeBurstBarForDiamonds(curDiamonds, aiTraining, pick.spec.id);
      if (res.ok) {
        const updatedLvl = getAnimalTraining(res.training, pick.spec.id).burst;
        return {
          changed: true,
          action: 'sell_bar',
          animalId: pick.spec.id,
          stat: 'burst',
          newBars: BASE_STAT_BARS + updatedLvl,
          evolvedTo: null,
          costOrGain: res.gained,
          dopingDuration: null,
          detailLabel: `🔥 ${pick.spec.name} (AI HARD) jual 1 bar Daya Ledak → +${res.gained} 💎 untuk Doping!`,
          aiTraining: res.training,
          aiCoins,
          aiDiamonds: { ...aiDiamonds, [pick.spec.id]: res.diamonds },
          aiDoping,
        };
      }
    } else if (pick.stat === 'stamina') {
      const res = exchangeStaminaBarForCoins(curCoins, aiTraining, pick.spec.id);
      if (res.ok) {
        const updatedLvl = getAnimalTraining(res.training, pick.spec.id).stamina;
        const purpose =
          pick.reason === 'speed_fund' ? 'dana upgrade Kecepatan' : 'dana Doping';
        return {
          changed: true,
          action: 'sell_bar',
          animalId: pick.spec.id,
          stat: 'stamina',
          newBars: BASE_STAT_BARS + updatedLvl,
          evolvedTo: null,
          costOrGain: res.gained,
          dopingDuration: null,
          detailLabel: `💰 ${pick.spec.name} (AI HARD) jual 1 bar Stamina → +${res.gained} Koin (${purpose})!`,
          aiTraining: res.training,
          aiCoins: { ...aiCoins, [pick.spec.id]: res.coins },
          aiDiamonds,
          aiDoping,
        };
      }
    } else {
      const res = exchangeSpeedBarForCoins(curCoins, aiTraining, pick.spec.id);
      if (res.ok) {
        const updatedLvl = getAnimalTraining(res.training, pick.spec.id).speed;
        return {
          changed: true,
          action: 'sell_bar',
          animalId: pick.spec.id,
          stat: 'speed',
          newBars: BASE_STAT_BARS + updatedLvl,
          evolvedTo: null,
          costOrGain: res.gained,
          dopingDuration: null,
          detailLabel: `💰 ${pick.spec.name} (AI HARD) jual 1 bar Kecepatan → +${res.gained} Koin (dana Doping)!`,
          aiTraining: res.training,
          aiCoins: { ...aiCoins, [pick.spec.id]: res.coins },
          aiDiamonds,
          aiDoping,
        };
      }
    }
  }

  // --- PRIORITY 4: Convert Coins -> Diamond (500 Koin -> 1 Diamond) to Stock Doping ---
  const diamondSeekers: Array<{ spec: AnimalSpec; diamonds: number; totalScore: number }> = [];
  for (const spec of aiSpecs) {
    const tr = getAnimalTraining(aiTraining, spec.id);
    const aiEvo = getEvolutionTier(tr);
    const coins = getAiCoins(aiCoins, spec.id);
    const diamonds = getAiDiamonds(aiDiamonds, spec.id);
    const ownedDoping = countTotalDoping(getAiDopingInventory(aiDoping, spec.id));
    if (coins < COINS_PER_DIAMOND || ownedDoping >= 2) continue;

    const totalScore = aiEvo * (TOTAL_STAT_BARS * 3) + tr.speed + tr.stamina + tr.burst;
    const readyForDopingPush =
      (ownedDoping === 0 && diamonds >= 1) ||
      (ownedDoping === 0 && (tr.speed >= 2 && tr.stamina >= 2)) ||
      (ownedDoping === 0 && humanHasDoping && totalScore >= 3) ||
      aiEvo >= 1;

    if (readyForDopingPush) {
      diamondSeekers.push({ spec, diamonds, totalScore });
    }
  }

  if (diamondSeekers.length > 0 && rng() < 0.65) {
    diamondSeekers.sort((a, b) => b.diamonds - a.diamonds || b.totalScore - a.totalScore);
    const chosen = diamondSeekers[0];
    const curCoins = getAiCoins(aiCoins, chosen.spec.id);
    const curDiamonds = getAiDiamonds(aiDiamonds, chosen.spec.id);
    const res = exchangeCoinsForDiamonds(curCoins, curDiamonds, 1);
    if (res.ok) {
      return {
        changed: true,
        action: 'buy_diamonds',
        animalId: chosen.spec.id,
        stat: null,
        newBars: BASE_STAT_BARS,
        evolvedTo: null,
        costOrGain: res.spentCoins,
        dopingDuration: null,
        detailLabel: `💎 ${chosen.spec.name} (AI HARD) tukar ${res.spentCoins} Koin → +1 💎 demi beli Doping!`,
        aiTraining,
        aiCoins: { ...aiCoins, [chosen.spec.id]: res.coins },
        aiDiamonds: { ...aiDiamonds, [chosen.spec.id]: res.diamonds },
        aiDoping,
      };
    }
  }

  // --- PRIORITY 5: Aggressive Counter-Human Bar Upgrades ---
  type Candidate = {
    spec: AnimalSpec;
    stat: TrainingStat;
    cost: number;
    totalScore: number;
    statLevel: number;
    priorityBoost: number;
  };

  const affordable: Candidate[] = [];
  const needsCoins: Array<{ spec: AnimalSpec; totalScore: number }> = [];

  for (const spec of aiSpecs) {
    const tr = getAnimalTraining(aiTraining, spec.id);
    const aiEvo = getEvolutionTier(tr);
    const coins = getAiCoins(aiCoins, spec.id);
    const totalScore = aiEvo * (TOTAL_STAT_BARS * 3) + tr.speed + tr.stamina + tr.burst;
    const prefOrder = ARCHETYPE_STAT_ORDER[spec.archetype];
    let hasRoom = false;

    for (const stat of prefOrder) {
      const level = tr[stat];
      const statScore = aiEvo * TOTAL_STAT_BARS + level;
      if (level >= MAX_TRAINING_LEVEL || statScore >= maxTargetScore) continue;
      hasRoom = true;
      const cost = getTrainingCost(level);
      if (cost !== null && coins >= cost) {
        // Prioritize catching up on Speed (to outrun human) & Stamina (anti-loyo)
        let priorityBoost = 0;
        if (stat === 'speed' && aiEvo * TOTAL_STAT_BARS + tr.speed <= humanTotalSpeed) {
          priorityBoost += 3;
        }
        if (stat === 'stamina' && aiEvo === 0 && tr.stamina < 4) {
          priorityBoost += 2;
        }
        affordable.push({ spec, stat, cost, totalScore, statLevel: level, priorityBoost });
      }
    }

    if (hasRoom) {
      needsCoins.push({ spec, totalScore });
    }
  }

  if (affordable.length > 0) {
    affordable.sort(
      (a, b) =>
        b.priorityBoost - a.priorityBoost ||
        a.totalScore - b.totalScore ||
        a.statLevel - b.statLevel,
    );
    const poolSize = Math.min(affordable.length, 4);
    const pickIdx = Math.min(poolSize - 1, Math.floor(rng() * poolSize));
    const chosen = affordable[pickIdx];
    const currentCoins = getAiCoins(aiCoins, chosen.spec.id);
    const outcome = applyTrainingUpgrade(currentCoins, aiTraining, chosen.spec.id, chosen.stat);
    if (outcome.ok) {
      const nextAiCoins: AiCoinsMap = {
        ...aiCoins,
        [chosen.spec.id]: outcome.coins,
      };
      const updatedLevel = getAnimalTraining(outcome.training, chosen.spec.id)[chosen.stat];
      const statName =
        chosen.stat === 'speed'
          ? 'Kecepatan'
          : chosen.stat === 'stamina'
            ? 'Stamina'
            : 'Daya Ledak';
      const detailLabel = outcome.evolvedTo
        ? `✨ ${chosen.spec.name} (AI HARD) BEREVOLUSI ke ${EVOLUTION_META[outcome.evolvedTo].name}!`
        : `${chosen.spec.name} (AI HARD) melatih ${statName} → ${BASE_STAT_BARS + updatedLevel}/${TOTAL_STAT_BARS} bar!`;
      return {
        changed: true,
        action: 'upgrade',
        animalId: chosen.spec.id,
        stat: chosen.stat,
        newBars: BASE_STAT_BARS + updatedLevel,
        evolvedTo: outcome.evolvedTo,
        costOrGain: outcome.cost,
        dopingDuration: null,
        detailLabel,
        aiTraining: outcome.training,
        aiCoins: nextAiCoins,
        aiDiamonds,
        aiDoping,
      };
    }
  }

  // --- PRIORITY 6: Hard Sparring Drill to Earn Coins (+ occasional Diamond bounty) ---
  if (needsCoins.length > 0) {
    needsCoins.sort((a, b) => a.totalScore - b.totalScore);
    const poolSize = Math.min(needsCoins.length, 3);
    const chosen = needsCoins[Math.min(poolSize - 1, Math.floor(rng() * poolSize))];
    const gain = 650;
    const nextAiCoins: AiCoinsMap = {
      ...aiCoins,
      [chosen.spec.id]: getAiCoins(aiCoins, chosen.spec.id) + gain,
    };
    const bonusDiamond = rng() < 0.3 ? 1 : 0;
    const nextAiDiamonds: AiDiamondsMap =
      bonusDiamond > 0
        ? { ...aiDiamonds, [chosen.spec.id]: getAiDiamonds(aiDiamonds, chosen.spec.id) + 1 }
        : aiDiamonds;
    return {
      changed: true,
      action: 'earn',
      animalId: chosen.spec.id,
      stat: null,
      newBars: BASE_STAT_BARS,
      evolvedTo: null,
      costOrGain: gain,
      dopingDuration: null,
      detailLabel:
        bonusDiamond > 0
          ? `${chosen.spec.name} (AI HARD) sparring keras +${gain} Koin & +1 💎!`
          : `${chosen.spec.name} (AI HARD) sparring keras +${gain} Koin AI`,
      aiTraining,
      aiCoins: nextAiCoins,
      aiDiamonds: nextAiDiamonds,
      aiDoping,
    };
  }

  return noop();
}

/**
 * Runs multiple Hard AI strategic economy steps automatically after each race
 * so the 7 AI rivals continuously train, sell bars, trade diamonds/coins, and prepare doping.
 */
export function runPostRaceAiStrategy(
  aiTraining: TrainingMap,
  aiCoins: AiCoinsMap,
  aiDiamonds: AiDiamondsMap,
  aiDoping: AiDopingMap,
  playerId: AnimalId,
  humanTraining: TrainingMap,
  humanHasDoping: boolean,
  steps = 3,
  rng: () => number = Math.random,
): {
  aiTraining: TrainingMap;
  aiCoins: AiCoinsMap;
  aiDiamonds: AiDiamondsMap;
  aiDoping: AiDopingMap;
} {
  let curTraining = aiTraining;
  let curCoins = aiCoins;
  let curDiamonds = aiDiamonds;
  let curDoping = aiDoping;

  for (let i = 0; i < steps; i++) {
    const res = stepAutonomousAiTraining(
      curTraining,
      curCoins,
      playerId,
      humanTraining,
      rng,
      curDiamonds,
      curDoping,
      humanHasDoping,
    );
    if (!res.changed) break;
    curTraining = res.aiTraining;
    curCoins = res.aiCoins;
    curDiamonds = res.aiDiamonds;
    curDoping = res.aiDoping;
  }

  return {
    aiTraining: curTraining,
    aiCoins: curCoins,
    aiDiamonds: curDiamonds,
    aiDoping: curDoping,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const TARGET_WIN_RATE = 0.51; // 51% win / 49% lose long-run balance
export const BOSS_UNLOCK_RACES = 5; // Spawn 1 Boss AI once every 5th race (race 5, 10, 15, ...)
export const BOSS_SIZE_MULTIPLIER = 2; // Boss body is 2x larger
export const BOSS_SPEED_MULTIPLIER = 1.5; // Boss speed is 1.5x normal AI

/**
 * Deterministic cumulative 51% win / 49% lose outcome selector.
 * Across 100 non-Solo races produces exactly 51 wins and 49 losses,
 * self-correcting seamlessly if currentWins drifts above or below 51%.
 */
export function getMatchTargetOutcome(
  totalRacesPlayed: number,
  currentWins: number,
): SoloOutcome {
  const safePlayed = Math.max(0, Math.floor(totalRacesPlayed));
  const safeWins = Math.max(0, Math.floor(currentWins));
  const idealWinsAfterThis = (safePlayed + 1) * TARGET_WIN_RATE;
  return idealWinsAfterThis - safeWins >= 0.5 ? 'win' : 'lose';
}

export function shouldSpawnBoss(totalRacesPlayed: number): boolean {
  const safePlayed = Math.max(0, Math.floor(totalRacesPlayed));
  return (safePlayed + 1) % BOSS_UNLOCK_RACES === 0;
}

function getTrainingPowerScore(tr: AnimalTraining): number {
  const evo = getEvolutionTier(tr);
  return evo * (TOTAL_STAT_BARS * 3) + tr.speed + tr.stamina + tr.burst;
}

export function pickBossAnimalId(
  playerId: AnimalId,
  aiTrainingMap?: TrainingMap,
  seedIndex = 0,
): AnimalId | null {
  const aiSpecs = ANIMALS.filter((a) => a.id !== playerId);
  if (aiSpecs.length === 0) return null;
  let maxScore = -1;
  for (const spec of aiSpecs) {
    const score = getTrainingPowerScore(getAnimalTraining(aiTrainingMap, spec.id));
    if (score > maxScore) maxScore = score;
  }
  const topCandidates = aiSpecs.filter(
    (spec) => getTrainingPowerScore(getAnimalTraining(aiTrainingMap, spec.id)) === maxScore,
  );
  const idx = ((Math.floor(seedIndex) % topCandidates.length) + topCandidates.length) % topCandidates.length;
  return topCandidates[idx]?.id ?? aiSpecs[0].id;
}

export function createInitialRunners(
  playerId: AnimalId,
  rng: () => number = Math.random,
  trainingMap?: TrainingMap,
  aiTrainingMap?: TrainingMap,
  totalRacesPlayed = 0,
  currentWins = 0,
): RunnerState[] {
  const targetOutcome = getMatchTargetOutcome(totalRacesPlayed, currentWins);
  const bossId = shouldSpawnBoss(totalRacesPlayed)
    ? pickBossAnimalId(playerId, aiTrainingMap, totalRacesPlayed)
    : null;
  // Stealth diamond pacer is the Boss when present, otherwise 1 top AI rival
  const secretPacerId = bossId ?? pickBossAnimalId(playerId, aiTrainingMap, totalRacesPlayed);

  return ANIMALS.map((spec, idx) => {
    const isHuman = spec.id === playerId;
    const training: AnimalTraining = isHuman
      ? getAnimalTraining(trainingMap, spec.id)
      : getAnimalTraining(aiTrainingMap, spec.id);
    const effective = getEffectiveAnimalStats(spec, training);
    const isBoss = !isHuman && bossId !== null && spec.id === bossId;
    const isSecretPacer = !isHuman && secretPacerId !== null && spec.id === secretPacerId;
    return {
      id: spec.id,
      lane: spec.lane,
      isHuman,
      x: START_LINE_X,
      speed: 0,
      stamina: effective.staminaMax,
      staminaMax: effective.staminaMax,
      skillCharge: 35,
      effect: 'none',
      effectTimer: 0,
      exhaustedTimer: 0,
      isSprinting: false,
      stridePhase: idx * 0.7,
      squashX: 1,
      squashY: 1,
      rank: spec.lane,
      finished: false,
      finishOrder: null,
      finishTime: null,
      targetRestX: null,
      aiDecisionTimer: 0.16 + rng() * 0.14,
      aiWantsSprint: false,
      aiPaceBias: 1.0 + rng() * 0.04,
      happeningTriggered: false,
      hitFlashTimer: 0,
      training,
      isBoss,
      isSecretPacer,
      secretTargetOutcome: isHuman ? undefined : targetOutcome,
    };
  });
}

/**
 * Lintasan Solo (1v1 · 3 Layar) pure helpers:
 * - Deterministic 5-match cycle: 3 user wins + 2 user losses
 * - Plain solid white AI rival NOT in the 8-animal roster and with zero play records
 * - Exact payouts: +250 Koin on Win, +100 Koin on Loss
 */
export function getSoloExpectedOutcome(soloCycleIndex: number): SoloOutcome {
  const len = SOLO_OUTCOME_CYCLE.length;
  const idx = ((Math.floor(soloCycleIndex) % len) + len) % len;
  return SOLO_OUTCOME_CYCLE[idx];
}

export function advanceSoloCycleIndex(soloCycleIndex: number): number {
  const len = SOLO_OUTCOME_CYCLE.length;
  return (((Math.floor(soloCycleIndex) % len) + len) % len + 1) % len;
}

export function calculateSoloCoinReward(playerWon: boolean): number {
  return playerWon ? SOLO_WIN_COINS : SOLO_LOSE_COINS;
}

export function createSoloRunners(
  playerId: AnimalId,
  soloCycleIndex: number,
  trainingMap?: TrainingMap,
  trackScreens = 3,
): RunnerState[] {
  const playerSpec = ANIMAL_BY_ID[playerId];
  const playerTraining = getAnimalTraining(trainingMap, playerId);
  const playerEffective = getEffectiveAnimalStats(playerSpec, playerTraining, trackScreens);

  // Placeholder technical ID distinct from playerId; never rendered as roster animal or stored in records
  const soloAiFallbackId: AnimalId = playerId === 'dog' ? 'cat' : 'dog';
  const expectedOutcome = getSoloExpectedOutcome(soloCycleIndex);

  const humanRunner: RunnerState = {
    id: playerId,
    lane: 3,
    isHuman: true,
    x: START_LINE_X,
    speed: 0,
    stamina: playerEffective.staminaMax,
    staminaMax: playerEffective.staminaMax,
    skillCharge: 35,
    effect: 'none',
    effectTimer: 0,
    exhaustedTimer: 0,
    isSprinting: false,
    stridePhase: 0,
    squashX: 1,
    squashY: 1,
    rank: 1,
    finished: false,
    finishOrder: null,
    finishTime: null,
    targetRestX: null,
    aiDecisionTimer: 0.2,
    aiWantsSprint: false,
    aiPaceBias: 1,
    happeningTriggered: false,
    hitFlashTimer: 0,
    training: playerTraining,
    isSoloWhite: false,
  };

  const whiteAiRunner: RunnerState = {
    id: soloAiFallbackId,
    lane: 6,
    isHuman: false,
    x: START_LINE_X,
    speed: 0,
    stamina: 260,
    staminaMax: 260,
    skillCharge: 0,
    effect: 'none',
    effectTimer: 0,
    exhaustedTimer: 0,
    isSprinting: false,
    stridePhase: 1.4,
    squashX: 1,
    squashY: 1,
    rank: 2,
    finished: false,
    finishOrder: null,
    finishTime: null,
    targetRestX: null,
    aiDecisionTimer: 0.25,
    aiWantsSprint: false,
    aiPaceBias: 1,
    happeningTriggered: false,
    hitFlashTimer: 0,
    training: { speed: 0, stamina: 0, burst: 0 },
    isSoloWhite: true,
    soloTargetOutcome: expectedOutcome,
  };

  return [humanRunner, whiteAiRunner];
}

// --- Penyewaan Anak Hewan ke AI (Market) ---
export const BABY_ANIMAL_PRICE = 1000;
export const BABY_RENTAL_PAYOUT_COINS = 3000;
export const BABY_RENTAL_DURATION_MS = 24 * 60 * 60 * 1000; // 1 hari (24 jam)
export const MAX_BABY_ANIMALS = 10;

export function buyBabyAnimal(
  coins: number,
  babyAnimalsOwned: number,
  activeRentalsCount: number,
): { ok: boolean; coins: number; babyAnimalsOwned: number; cost: number } {
  const totalOwned = Math.max(0, Math.floor(babyAnimalsOwned)) + Math.max(0, Math.floor(activeRentalsCount));
  if (totalOwned >= MAX_BABY_ANIMALS || coins < BABY_ANIMAL_PRICE) {
    return { ok: false, coins, babyAnimalsOwned, cost: BABY_ANIMAL_PRICE };
  }
  return {
    ok: true,
    coins: coins - BABY_ANIMAL_PRICE,
    babyAnimalsOwned: babyAnimalsOwned + 1,
    cost: BABY_ANIMAL_PRICE,
  };
}

export function rentBabyAnimalToAi(
  babyAnimalsOwned: number,
  rentals: readonly BabyAnimalRental[],
  playerId: AnimalId,
  now: number = Date.now(),
  preferredAiId?: AnimalId,
  rng: () => number = Math.random,
): {
  ok: boolean;
  babyAnimalsOwned: number;
  rentals: BabyAnimalRental[];
  createdRental: BabyAnimalRental | null;
} {
  if (babyAnimalsOwned <= 0) {
    return {
      ok: false,
      babyAnimalsOwned,
      rentals: [...rentals],
      createdRental: null,
    };
  }

  const aiPool = ANIMALS.filter((a) => a.id !== playerId);
  let renterAiId: AnimalId =
    preferredAiId && preferredAiId !== playerId ? preferredAiId : aiPool[0]?.id ?? 'dog';

  if (!preferredAiId || preferredAiId === playerId) {
    const busySet = new Set(rentals.map((r) => r.renterAiId));
    const idleAis = aiPool.filter((a) => !busySet.has(a.id));
    const candidates = idleAis.length > 0 ? idleAis : aiPool;
    const pickIdx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
    renterAiId = candidates[pickIdx]?.id ?? 'dog';
  }

  const createdRental: BabyAnimalRental = {
    id: `baby_rent_${now}_${rentals.length + 1}_${Math.floor(rng() * 1000)}`,
    renterAiId,
    rentedAt: now,
    durationMs: BABY_RENTAL_DURATION_MS,
    payoutCoins: BABY_RENTAL_PAYOUT_COINS,
  };

  return {
    ok: true,
    babyAnimalsOwned: babyAnimalsOwned - 1,
    rentals: [...rentals, createdRental],
    createdRental,
  };
}

export function getBabyRentalStatus(
  rental: BabyAnimalRental,
  now: number = Date.now(),
): {
  elapsedMs: number;
  remainingMs: number;
  progress: number;
  isReady: boolean;
} {
  const duration = Math.max(1, rental.durationMs);
  const elapsedMs = Math.max(0, now - rental.rentedAt);
  const remainingMs = Math.max(0, duration - elapsedMs);
  const progress = clamp(elapsedMs / duration, 0, 1);
  return {
    elapsedMs,
    remainingMs,
    progress,
    isReady: remainingMs <= 0,
  };
}

export function claimBabyAnimalRental(
  coins: number,
  babyAnimalsOwned: number,
  rentals: readonly BabyAnimalRental[],
  rentalId: string,
  now: number = Date.now(),
): {
  ok: boolean;
  coins: number;
  babyAnimalsOwned: number;
  rentals: BabyAnimalRental[];
  earnedCoins: number;
} {
  const idx = rentals.findIndex((r) => r.id === rentalId);
  if (idx < 0) {
    return { ok: false, coins, babyAnimalsOwned, rentals: [...rentals], earnedCoins: 0 };
  }
  const target = rentals[idx];
  const status = getBabyRentalStatus(target, now);
  if (!status.isReady) {
    return { ok: false, coins, babyAnimalsOwned, rentals: [...rentals], earnedCoins: 0 };
  }
  const nextRentals = rentals.filter((r) => r.id !== rentalId);
  return {
    ok: true,
    coins: coins + target.payoutCoins,
    babyAnimalsOwned: Math.min(MAX_BABY_ANIMALS - nextRentals.length, babyAnimalsOwned + 1),
    rentals: nextRentals,
    earnedCoins: target.payoutCoins,
  };
}

export function formatRentalRemaining(remainingMs: number): string {
  if (remainingMs <= 0) return 'Siap Klaim!';
  const totalSec = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hours).padStart(2, '0')}j ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}d`;
}

/**
 * Computes a resting X coordinate inside the final screen's dedicated half-screen finish zone,
 * staggered cleanly by finish order so all 8 animals remain visible past the checkered finish line
 * without clipping past the right edge of the final screen.
 */
export function computeFinishRestX(
  finishOrder: number,
  trackScreens: number = TRACK_SCREENS,
): number {
  const track = getTrackConfig(trackScreens);
  const clampedOrder = clamp(Math.round(finishOrder), 1, 8);
  const minRestX = track.finishLineX + 90;
  const maxRestX = track.worldLength - 75;
  const t = (8 - clampedOrder) / 7; // 1st place glides furthest into the finish space
  return Math.round(minRestX + t * (maxRestX - minRestX));
}

/**
 * Computes the camera's left-edge world X, clamped to [0, track.cameraMaxX].
 * At cameraMaxX, the viewport displays the final screen with the finish line at exact 50%
 * and the right 50% dedicated to animals arriving at the finish line.
 */
export function computeTargetCameraX(
  runners: readonly RunnerState[],
  mode: CameraMode,
  playerId: AnimalId,
  trackScreens: number = TRACK_SCREENS,
): number {
  if (runners.length === 0) return CAMERA_MIN_X;
  const track = getTrackConfig(trackScreens);

  let focusX = START_LINE_X;
  if (mode === 'player') {
    const player = runners.find((r) => r.id === playerId) ?? runners[0];
    focusX = player.x;
  } else {
    let leaderX = runners[0].x;
    for (let i = 1; i < runners.length; i++) {
      if (runners[i].x > leaderX) leaderX = runners[i].x;
    }
    focusX = leaderX;
  }

  // Keep focal runner near ~62% across the screen during mid-race so upcoming turf & rivals stay clear
  const desired = focusX - CAMERA_VIEW_WIDTH * 0.62;
  return clamp(desired, CAMERA_MIN_X, track.cameraMaxX);
}

/**
 * Ranks all 8 runners: finished runners sorted by finishOrder first,
 * active runners sorted by furthest world X (tie-broken by lane).
 */
export function computeRankings(runners: RunnerState[]): AnimalId {
  const sorted = [...runners].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    if (Math.abs(b.x - a.x) > 0.01) return b.x - a.x;
    return a.lane - b.lane;
  });

  sorted.forEach((runner, index) => {
    runner.rank = index + 1;
  });

  return sorted[0]?.id ?? 'dog';
}

export function isClosePhotoFinish(
  runners: readonly RunnerState[],
  trackScreens: number = TRACK_SCREENS,
): boolean {
  const track = getTrackConfig(trackScreens);
  const sorted = [...runners].sort((a, b) => b.x - a.x);
  if (sorted.length < 2) return false;
  const first = sorted[0];
  const second = sorted[1];
  if (first.x < track.finishLineX) return false;
  const gap = track.finishLineX - second.x;
  return gap >= -10 && gap <= PHOTO_FINISH_GAP_THRESHOLD;
}

export function computeRemainingMeters(
  leaderX: number,
  trackScreens: number = TRACK_SCREENS,
): number {
  const track = getTrackConfig(trackScreens);
  return Math.max(0, Math.round(track.finishLineX - leaderX));
}

export function calculateCoinReward(playerRank: number): number {
  return RANK_COIN_REWARDS[clamp(Math.round(playerRank), 1, 8)] ?? 10;
}

export function getCupRaceNumber(
  cupRanksByMode: CupRanksMap | undefined,
  raceModeId: RaceModeId,
): number {
  const count = cupRanksByMode?.[raceModeId]?.length ?? 0;
  return clamp(count + 1, 1, TOTAL_CUP_RACES);
}

/**
 * Determines the cup trophy placement (1, 2, or 3) across a 5-race series:
 * The rank recorded most frequently during the 5 races determines the cup standing
 * (e.g. if 3rd place occurs most often -> Juara 3). Ties favor the better (lower) rank.
 * Returns null if the most frequent rank is worse than 3rd place (4..8).
 */
export function determineCupTrophyRank(ranks: readonly number[]): TrophyRank | null {
  if (ranks.length === 0) return null;
  const counts = new Map<number, number>();
  for (const rawRank of ranks) {
    const r = clamp(Math.round(rawRank), 1, 8);
    counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  let bestRank = 8;
  let bestCount = -1;
  for (let r = 1; r <= 8; r++) {
    const c = counts.get(r) ?? 0;
    if (c > bestCount) {
      bestCount = c;
      bestRank = r;
    }
  }
  if (bestRank === 1 || bestRank === 2 || bestRank === 3) {
    return bestRank;
  }
  return null;
}

export interface CupRaceRecordOutcome {
  completedCup: boolean;
  seriesRanks: number[];
  awardedTrophy: TrophyRecord | null;
  nextRaceNumber: number;
  cupRanksByMode: CupRanksMap;
  trophies: TrophyRecord[];
}

/**
 * Records a completed race into the active 5-race cup for `raceModeId`.
 * After race 5/5, awards a trophy named after the track (e.g. "Piala Balapan Ringan")
 * if the most-frequent finish rank is Juara 1, 2, or 3, and appends it to the trophy list
 * so the player can collect multiple trophies across and within tracks.
 */
export function recordCupRaceResult(
  cupRanksByMode: CupRanksMap,
  trophies: readonly TrophyRecord[],
  raceModeId: RaceModeId,
  playerRank: number,
  animalId: AnimalId,
  now: number = Date.now(),
): CupRaceRecordOutcome {
  const prev = cupRanksByMode[raceModeId] ?? [];
  const normalizedRank = clamp(Math.round(playerRank), 1, 8);
  const seriesRanks = [...prev, normalizedRank].slice(0, TOTAL_CUP_RACES);

  if (seriesRanks.length < TOTAL_CUP_RACES) {
    return {
      completedCup: false,
      seriesRanks,
      awardedTrophy: null,
      nextRaceNumber: seriesRanks.length + 1,
      cupRanksByMode: {
        ...cupRanksByMode,
        [raceModeId]: seriesRanks,
      },
      trophies: [...trophies],
    };
  }

  const trophyRank = determineCupTrophyRank(seriesRanks);
  const modeSpec = RACE_MODE_BY_ID[raceModeId];
  const awardedTrophy: TrophyRecord | null = trophyRank
    ? {
        id: `trophy_${raceModeId}_${now}_${trophies.length + 1}`,
        raceModeId,
        trophyName: `Piala ${modeSpec.name}`,
        rank: trophyRank,
        animalId,
        ranksHistory: seriesRanks,
        earnedAt: now,
      }
    : null;

  const nextCupMap: CupRanksMap = { ...cupRanksByMode };
  delete nextCupMap[raceModeId];

  return {
    completedCup: true,
    seriesRanks,
    awardedTrophy,
    nextRaceNumber: 1,
    cupRanksByMode: nextCupMap,
    trophies: awardedTrophy ? [...trophies, awardedTrophy] : [...trophies],
  };
}

export function getLombaRunNumber(lombaRuns: readonly LombaRunRecord[] | undefined): number {
  const count = lombaRuns?.length ?? 0;
  return clamp(count + 1, 1, TOTAL_CUP_RACES);
}

/**
 * Computes the top animal and win count for Juara 1, Juara 2, and Juara 3
 * across the recorded Lomba runs (1..5).
 */
export function summarizeLombaLeaders(
  runs: readonly LombaRunRecord[],
): [LombaPodiumLeader, LombaPodiumLeader, LombaPodiumLeader] {
  const pickLeader = (
    rank: TrophyRank,
    selector: (run: LombaRunRecord) => AnimalId,
  ): LombaPodiumLeader => {
    if (runs.length === 0) {
      return { rank, animalId: null, animalName: '-', count: 0 };
    }
    const counts = new Map<AnimalId, number>();
    const order: AnimalId[] = [];
    for (const run of runs) {
      const id = selector(run);
      if (!counts.has(id)) order.push(id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    let bestId: AnimalId = order[0];
    let bestCount = -1;
    for (const id of order) {
      const c = counts.get(id) ?? 0;
      if (c > bestCount) {
        bestCount = c;
        bestId = id;
      }
    }
    return {
      rank,
      animalId: bestId,
      animalName: ANIMAL_BY_ID[bestId].name,
      count: bestCount,
    };
  };

  return [
    pickLeader(1, (r) => r.first),
    pickLeader(2, (r) => r.second),
    pickLeader(3, (r) => r.third),
  ];
}

export const LOMBA_TROPHY_REWARDS: Record<
  TrophyRank,
  { coins: number; diamonds: number }
> = {
  1: { coins: 3000, diamonds: 3 },
  2: { coins: 2000, diamonds: 2 },
  3: { coins: 1000, diamonds: 1 },
};

export function getLombaTrophyReward(
  rank: TrophyRank | null | undefined,
): { coins: number; diamonds: number } {
  if (!rank) return { coins: 0, diamonds: 0 };
  return LOMBA_TROPHY_REWARDS[rank] ?? { coins: 0, diamonds: 0 };
}

export interface LombaRunOutcome {
  completedLomba: boolean;
  seriesRuns: LombaRunRecord[];
  seriesPlayerRanks: number[];
  awardedTrophy: TrophyRecord | null;
  awardedAiTrophies: TrophyRecord[];
  lombaBonusCoins: number;
  lombaBonusDiamonds: number;
  nextRunNumber: number;
  lombaRuns: LombaRunRecord[];
  trophies: TrophyRecord[];
}

/**
 * Records a completed run in Lintasan Lomba (5x Lari).
 * Tracks 1st/2nd/3rd place animals per run; after Run 5/5, awards "Piala Lintasan Lomba"
 * plus bonus coins & diamonds (Juara 1: 3000+3, Juara 2: 2000+2, Juara 3: 1000+1)
 * for Player 1, and places both P1 and AI trophies into Tab Piala.
 */
export function recordLombaRunResult(
  lombaRuns: readonly LombaRunRecord[],
  trophies: readonly TrophyRecord[],
  standings: readonly Pick<RaceResultEntry, 'id' | 'rank'>[],
  playerAnimalId: AnimalId,
  now: number = Date.now(),
): LombaRunOutcome {
  const sorted = [...standings].sort((a, b) => a.rank - b.rank);
  const first = sorted[0]?.id ?? playerAnimalId;
  const second = sorted[1]?.id ?? first;
  const third = sorted[2]?.id ?? second;
  const playerEntry = sorted.find((s) => s.id === playerAnimalId);
  const playerRank = clamp(Math.round(playerEntry?.rank ?? 8), 1, 8);

  const runRecord: LombaRunRecord = {
    runNumber: clamp(lombaRuns.length + 1, 1, TOTAL_CUP_RACES),
    first,
    second,
    third,
    playerAnimalId,
    playerRank,
  };

  const seriesRuns = [...lombaRuns, runRecord].slice(0, TOTAL_CUP_RACES);
  const seriesPlayerRanks = seriesRuns.map((r) => r.playerRank);

  if (seriesRuns.length < TOTAL_CUP_RACES) {
    return {
      completedLomba: false,
      seriesRuns,
      seriesPlayerRanks,
      awardedTrophy: null,
      awardedAiTrophies: [],
      lombaBonusCoins: 0,
      lombaBonusDiamonds: 0,
      nextRunNumber: seriesRuns.length + 1,
      lombaRuns: seriesRuns,
      trophies: [...trophies],
    };
  }

  const modeSpec = RACE_MODE_BY_ID[LOMBA_MODE_ID];
  const leaders = summarizeLombaLeaders(seriesRuns);
  const playerTrophyRank = determineCupTrophyRank(seriesPlayerRanks);

  const newlyAwarded: TrophyRecord[] = [];
  let awardedPlayerTrophy: TrophyRecord | null = null;
  const awardedAiTrophies: TrophyRecord[] = [];
  let serial = trophies.length;

  // Award trophies for each podium tier (Juara 1, 2, 3) based on the 5x Lari leaders
  for (const leader of leaders) {
    if (!leader.animalId || leader.count <= 0) continue;
    const isHumanWinner = leader.animalId === playerAnimalId;
    if (isHumanWinner && playerTrophyRank !== null && leader.rank !== playerTrophyRank) {
      // Avoid duplicate P1 trophy if P1's primary most-frequent rank is a different tier
      continue;
    }
    serial += 1;
    const rec: TrophyRecord = {
      id: `trophy_lomba_${leader.rank}_${leader.animalId}_${now}_${serial}`,
      raceModeId: LOMBA_MODE_ID,
      trophyName: `Piala ${modeSpec.name}`,
      rank: leader.rank,
      animalId: leader.animalId,
      isAi: !isHumanWinner,
      winCount: leader.count,
      ranksHistory: isHumanWinner ? seriesPlayerRanks : [],
      earnedAt: now,
    };
    newlyAwarded.push(rec);
    if (isHumanWinner) {
      awardedPlayerTrophy = rec;
    } else {
      awardedAiTrophies.push(rec);
    }
  }

  // Ensure Player 1 gets their earned trophy if P1's most-frequent rank was 1..3
  // even when another animal tied or topped that podium slot
  if (playerTrophyRank !== null && !awardedPlayerTrophy) {
    const p1WinCount = seriesPlayerRanks.filter((r) => r === playerTrophyRank).length;
    serial += 1;
    awardedPlayerTrophy = {
      id: `trophy_lomba_p1_${playerTrophyRank}_${playerAnimalId}_${now}_${serial}`,
      raceModeId: LOMBA_MODE_ID,
      trophyName: `Piala ${modeSpec.name}`,
      rank: playerTrophyRank,
      animalId: playerAnimalId,
      isAi: false,
      winCount: p1WinCount,
      ranksHistory: seriesPlayerRanks,
      earnedAt: now,
    };
    newlyAwarded.push(awardedPlayerTrophy);
  }

  const lombaReward = getLombaTrophyReward(awardedPlayerTrophy?.rank);

  return {
    completedLomba: true,
    seriesRuns,
    seriesPlayerRanks,
    awardedTrophy: awardedPlayerTrophy,
    awardedAiTrophies,
    lombaBonusCoins: lombaReward.coins,
    lombaBonusDiamonds: lombaReward.diamonds,
    nextRunNumber: 1,
    lombaRuns: [],
    trophies: [...trophies, ...newlyAwarded],
  };
}

/**
 * Resets all earned trophies and active Lomba run records while keeping coins, diamonds, and training.
 */
export function resetTrophiesAndLomba(progress: PersistedProgress): PersistedProgress {
  return {
    ...progress,
    cupRanksByMode: {},
    lombaRuns: [],
    trophies: [],
    trophyVersion: TROPHY_SCHEMA_VERSION,
  };
}

function pickTacticalAiDoping(
  inventory: DopingInventory | undefined,
  remainingMeters: number,
  urgent: boolean,
): DopingDuration | null {
  if (!inventory) return null;
  if (urgent || remainingMeters >= 650) {
    // Prefer strongest doping (5d -> 1d) to blow past the human
    return getFirstOwnedDoping(inventory);
  }
  // Short distance left: prefer 1d..3d so AI saves big doping for longer tracks if possible
  for (const dur of DOPING_DURATIONS) {
    if ((inventory[dur] ?? 0) > 0) return dur;
  }
  return null;
}

/**
 * HARD-level tactical race AI decision policy per archetype.
 * Actively hunts & defends against the Human player, avoids stamina exhaustion (loyo),
 * times Skills cleanly without overlapping boosts, and fires owned Doping at decisive moments.
 */
export function evaluateAiDecision(
  runner: RunnerState,
  leaderX: number,
  rng: () => number,
  trackScreens: number = TRACK_SCREENS,
  humanRunner?: RunnerState,
  aiDopingInventory?: DopingInventory,
): {
  wantSprint: boolean;
  triggerSkill: boolean;
  triggerNap: boolean;
  triggerDoping: DopingDuration | null;
} {
  if (runner.isSoloWhite) {
    return {
      wantSprint: false,
      triggerSkill: false,
      triggerNap: false,
      triggerDoping: null,
    };
  }
  const spec = ANIMAL_BY_ID[runner.id];
  const track = getTrackConfig(trackScreens);
  const effective = getEffectiveAnimalStats(spec, runner.training, trackScreens);
  const progress = clamp((runner.x - START_LINE_X) / Math.max(1, track.raceDistance), 0, 1);
  const remainingMeters = Math.max(0, track.finishLineX - runner.x);
  const staminaRatio = runner.stamina / Math.max(1, runner.staminaMax);
  const gapToLeader = leaderX - runner.x;
  const gapToHuman = humanRunner ? humanRunner.x - runner.x : -9999;
  const humanThreatening = humanRunner ? gapToHuman > -220 : false;
  const humanBoosting =
    humanRunner?.effect === 'doping_boost' || humanRunner?.effect === 'skill_boost';
  const alreadyBoosted =
    runner.effect === 'doping_boost' || runner.effect === 'skill_boost';

  let wantSprint = false;
  let triggerSkill = false;
  let triggerNap = false;
  let triggerDoping: DopingDuration | null = null;

  if (runner.exhaustedTimer > 0 || runner.effect === 'power_nap') {
    return {
      wantSprint: false,
      triggerSkill: false,
      triggerNap: false,
      triggerDoping: null,
    };
  }

  // Safe stamina floor: non-9/9 animals NEVER sprint into fatigue (< 38%) until the final finish push
  const finalPush = progress >= 0.78 || remainingMeters <= 420;
  const safeToSprint = effective.neverExhausts
    ? true
    : finalPush
      ? staminaRatio > 0.12
      : staminaRatio > 0.4;

  // --- 1. Tactical Doping Deployment (never wasted while already boosted) ---
  if (!alreadyBoosted && aiDopingInventory && countTotalDoping(aiDopingInventory) > 0) {
    const finalStretchKill =
      (progress >= 0.58 || remainingMeters <= 950) &&
      (gapToLeader > 15 || humanThreatening);
    const counterHumanBoost =
      humanBoosting && progress >= 0.25 && gapToHuman > -160;
    const chaseHumanHard =
      progress >= 0.32 && gapToHuman > 130;
    const antiLoyoRescue =
      !effective.neverExhausts && staminaRatio < 0.26 && progress >= 0.4;

    if (finalStretchKill || counterHumanBoost || chaseHumanHard || antiLoyoRescue) {
      triggerDoping = pickTacticalAiDoping(
        aiDopingInventory,
        remainingMeters,
        finalStretchKill || counterHumanBoost || chaseHumanHard,
      );
    }
  }

  // --- 2. Archetype Sprint & Counter-Human Pacing ---
  switch (spec.archetype) {
    case 'front_runner': {
      if (progress < 0.45 && safeToSprint) {
        wantSprint = true;
      } else if (finalPush && safeToSprint) {
        wantSprint = true;
      } else if ((gapToLeader > 45 || humanThreatening) && safeToSprint) {
        wantSprint = true;
      } else if (effective.neverExhausts) {
        wantSprint = true;
      }
      break;
    }
    case 'stalker': {
      if ((gapToLeader > 40 || humanThreatening) && safeToSprint) {
        wantSprint = true;
      } else if (progress >= 0.55 && safeToSprint) {
        wantSprint = true;
      } else if (effective.neverExhausts && progress >= 0.2) {
        wantSprint = true;
      } else if (staminaRatio > 0.72 && safeToSprint) {
        wantSprint = rng() < 0.65;
      }
      break;
    }
    case 'closer': {
      // Conserves early when comfortable, then launches devastating late surge
      if (progress < 0.48) {
        wantSprint =
          safeToSprint &&
          ((gapToHuman > 140 && staminaRatio > 0.65) ||
            (gapToLeader > 190 && staminaRatio > 0.8));
      } else if (progress >= 0.5 && safeToSprint) {
        wantSprint = true;
      }
      break;
    }
    case 'wildcard': {
      // Tactical power nap ONLY when low on stamina to dodge a 2.0s loyo stop & wake into a boost!
      if (
        !effective.neverExhausts &&
        !runner.happeningTriggered &&
        progress > 0.22 &&
        progress < 0.68 &&
        staminaRatio < 0.3 &&
        !triggerDoping
      ) {
        triggerNap = true;
      } else if (safeToSprint && (humanThreatening || gapToLeader > 35 || progress > 0.55)) {
        wantSprint = true;
      } else if (safeToSprint && staminaRatio > 0.55 && rng() < 0.75) {
        wantSprint = true;
      }
      break;
    }
  }

  // --- 3. Smart Skill Firing (no wasted overlap with Doping; saves stamina or hunts Human) ---
  if (!triggerDoping && !alreadyBoosted && !triggerNap && runner.skillCharge >= 100) {
    const needsStaminaRescue = !effective.neverExhausts && staminaRatio < 0.4;
    const isCloserWait =
      spec.archetype === 'closer' && progress < 0.5 && !humanBoosting && gapToHuman < 160;
    if (
      needsStaminaRescue ||
      humanBoosting ||
      (!isCloserWait && (progress >= 0.52 || gapToLeader > 45 || humanThreatening))
    ) {
      triggerSkill = true;
    }
  }

  return { wantSprint, triggerSkill, triggerNap, triggerDoping };
}

export function activateRunnerSkill(runner: RunnerState): boolean {
  if (runner.finished || runner.skillCharge < 100 || runner.effect === 'power_nap') {
    return false;
  }
  runner.skillCharge = 0;
  runner.effect = 'skill_boost';
  runner.effectTimer = SKILL_DURATION;
  runner.exhaustedTimer = 0;
  runner.stamina = Math.min(runner.staminaMax, runner.stamina + SKILL_STAMINA_RESTORE);
  runner.squashX = 1.24;
  runner.squashY = 0.8;
  runner.hitFlashTimer = 0.08;
  return true;
}

export function activateRunnerDoping(
  runner: RunnerState,
  duration: DopingDuration,
): boolean {
  if (runner.finished || runner.effect === 'power_nap') {
    return false;
  }
  runner.effect = 'doping_boost';
  runner.effectTimer = duration;
  runner.exhaustedTimer = 0;
  runner.stamina = Math.min(runner.staminaMax, runner.stamina + 48);
  runner.squashX = 1.28;
  runner.squashY = 0.78;
  runner.hitFlashTimer = 0.12;
  return true;
}

export function triggerPowerNap(runner: RunnerState): void {
  runner.happeningTriggered = true;
  runner.effect = 'power_nap';
  runner.effectTimer = POWER_NAP_DURATION;
  runner.isSprinting = false;
  runner.aiWantsSprint = false;
  runner.exhaustedTimer = 0;
}

/**
 * Steps a single runner's physics, stamina, skill charge, and finish run-off deceleration.
 */
export function stepRunnerPhysics(
  runner: RunnerState,
  dt: number,
  wantsSprint: boolean,
  nextFinishOrder: number,
  raceElapsedTime: number,
  rng: () => number = Math.random,
  trackScreens: number = TRACK_SCREENS,
  humanRunner?: RunnerState,
): { crossedFinish: boolean; wokeFromNap: boolean; becameExhausted: boolean } {
  const spec = ANIMAL_BY_ID[runner.id];
  const track = getTrackConfig(trackScreens);
  let crossedFinish = false;
  let wokeFromNap = false;
  let becameExhausted = false;

  // Exponentially relax squash-and-stretch back to (1, 1)
  const relax = Math.min(1, dt * 10);
  runner.squashX += (1 - runner.squashX) * relax;
  runner.squashY += (1 - runner.squashY) * relax;
  if (runner.hitFlashTimer > 0) {
    runner.hitFlashTimer = Math.max(0, runner.hitFlashTimer - dt);
  }

  // Already crossed finish line: smoothly glide into assigned spot inside the 0.5-screen finish space
  if (runner.finished) {
    runner.isSprinting = false;
    const restX =
      runner.targetRestX ?? computeFinishRestX(runner.finishOrder ?? 8, trackScreens);
    const dist = restX - runner.x;
    if (dist > 2) {
      const glideSpeed = clamp(dist * 2.4, 24, 150);
      runner.speed += (glideSpeed - runner.speed) * Math.min(1, dt * 6);
      runner.x = Math.min(restX, runner.x + runner.speed * dt);
      runner.stridePhase += runner.speed * dt * 0.065;
    } else {
      runner.speed *= Math.max(0, 1 - dt * 8);
      runner.x = Math.min(track.worldLength - 50, runner.x);
    }
    return { crossedFinish: false, wokeFromNap: false, becameExhausted: false };
  }

  // Dedicated Lintasan Solo (1v1) pacing for plain solid white opponent ("Hewan Putih")
  // Enforces the exact 3-win / 2-loss cycle reliably against any human stat/evolution/doping build
  if (runner.isSoloWhite) {
    const hX = humanRunner ? humanRunner.x : runner.x;
    const hSpeed = humanRunner ? Math.max(humanRunner.speed, 46) : 130;
    const hProgress = clamp((hX - START_LINE_X) / Math.max(1, track.raceDistance), 0, 1);
    const outcome: SoloOutcome = runner.soloTargetOutcome ?? 'win';

    runner.stamina = runner.staminaMax;
    runner.exhaustedTimer = 0;
    runner.skillCharge = 0;
    runner.effect = 'none';
    runner.effectTimer = 0;

    let desiredSpeed = hSpeed;
    if (outcome === 'win') {
      // User is scheduled to WIN: stay excitingly close early, then yield cleanly in the final stretch
      if (humanRunner?.finished) {
        desiredSpeed = Math.max(hSpeed * 0.95, 130);
        runner.isSprinting = false;
      } else {
        const waveOffset = Math.sin(raceElapsedTime * 2.3) * 16;
        const desiredX =
          hProgress < 0.62
            ? hX + waveOffset - 8
            : hX - (48 + ((hProgress - 0.62) / 0.38) * 115);
        desiredSpeed = clamp(hSpeed + (desiredX - runner.x) * 3.0, 28, hSpeed * 1.18 + 30);
        // Never accidentally cross finish ahead of the user on a scheduled user-win match
        if (runner.x >= track.finishLineX - 85) {
          desiredSpeed = Math.min(desiredSpeed, 18);
        }
        runner.isSprinting = hProgress < 0.55 && desiredX > runner.x + 12;
      }
    } else {
      // User is scheduled to LOSE: neck-and-neck early, then surge decisively ahead to finish 1st
      const waveOffset = Math.sin(raceElapsedTime * 2.5) * 14;
      const desiredLead =
        hProgress < 0.32
          ? 14 + waveOffset
          : 36 + ((hProgress - 0.32) / 0.68) * 155;
      const desiredX = hX + desiredLead;
      const minFloor = Math.max(hSpeed * 1.07, 62);
      const maxCap = Math.max(2200, hSpeed * 2.1 + 320);
      desiredSpeed = clamp(hSpeed + (desiredX - runner.x) * 4.4, minFloor, maxCap);
      runner.isSprinting = hProgress >= 0.32;
    }

    const soloAccel = outcome === 'lose' ? 12.5 : 8.5;
    runner.speed += (desiredSpeed - runner.speed) * Math.min(1, dt * soloAccel);
    runner.speed = Math.max(12, runner.speed);

    const prevX = runner.x;
    const dx = runner.speed * dt;
    runner.x += dx;

    // Hard safety cap so scheduled user-win never flips even under extreme frame spikes
    if (outcome === 'win' && !humanRunner?.finished && runner.x >= track.finishLineX - 28) {
      runner.x = Math.min(runner.x, track.finishLineX - 28);
    }

    runner.stridePhase += Math.max(0, runner.x - prevX) * 0.068;

    if (prevX < track.finishLineX && runner.x >= track.finishLineX) {
      runner.finished = true;
      runner.finishOrder = nextFinishOrder;
      runner.finishTime = raceElapsedTime;
      runner.targetRestX = computeFinishRestX(nextFinishOrder, trackScreens);
      runner.effect = 'none';
      runner.effectTimer = 0;
      runner.exhaustedTimer = 0;
      crossedFinish = true;
    }

    return { crossedFinish, wokeFromNap: false, becameExhausted: false };
  }

  const isStealthPacerActive =
    !runner.isHuman &&
    !runner.isSoloWhite &&
    humanRunner !== undefined &&
    runner.secretTargetOutcome === 'lose' &&
    runner.isSecretPacer;

  // Hidden diamond keeps the stealth pacer's stamina topped up and free from loyo/nap pauses
  if (isStealthPacerActive) {
    runner.exhaustedTimer = 0;
    runner.stamina = Math.max(runner.stamina, runner.staminaMax * 0.65);
    if (runner.effect === 'exhausted' || runner.effect === 'power_nap') {
      runner.effect = 'none';
      runner.effectTimer = 0;
    }
  }

  // Charge signature skill steadily during active race (Hard AI charges at full fair speed)
  const effective = getEffectiveAnimalStats(spec, runner.training, trackScreens);
  if (runner.effect !== 'skill_boost') {
    const chargeRate = 9.5 + effective.skillChargeBonus;
    runner.skillCharge = Math.min(100, runner.skillCharge + chargeRate * dt);
  }

  // Handle active timed effects (power nap, skill boost)
  if (runner.effectTimer > 0) {
    runner.effectTimer = Math.max(0, runner.effectTimer - dt);
    if (runner.effect === 'power_nap') {
      runner.stamina = Math.min(runner.staminaMax, runner.stamina + 48 * dt);
      runner.speed *= Math.max(0, 1 - dt * 7);
      if (runner.effectTimer <= 0) {
        runner.effect = 'skill_boost';
        runner.effectTimer = 1.65;
        runner.squashX = 1.2;
        runner.squashY = 0.82;
        wokeFromNap = true;
      }
      return { crossedFinish: false, wokeFromNap, becameExhausted: false };
    }
    if (runner.effectTimer <= 0) {
      runner.effect = 'none';
    }
  }

  // Handle exhaustion ("loyo") recovery: animal stops completely and recovers full stamina in 2 seconds
  if (runner.exhaustedTimer > 0) {
    runner.exhaustedTimer = Math.max(0, runner.exhaustedTimer - dt);
    runner.effect = 'exhausted';
    runner.isSprinting = false;
    const recoveryRate = runner.staminaMax / EXHAUSTED_DURATION;
    runner.stamina = Math.min(
      runner.staminaMax,
      runner.stamina + recoveryRate * dt,
    );
    // Brake cleanly to a full stop (0 m/s) while recovering
    runner.speed = Math.max(0, runner.speed * Math.max(0, 1 - dt * 10) - 80 * dt);
    runner.x += runner.speed * dt;
    runner.stridePhase += runner.speed * dt * 0.068;
    if (runner.exhaustedTimer <= 0) {
      runner.stamina = runner.staminaMax;
      runner.effect = 'none';
    }
    return { crossedFinish: false, wokeFromNap: false, becameExhausted: false };
  }

  // Determine sprint state & target speed
  const canSprint =
    wantsSprint &&
    runner.exhaustedTimer <= 0 &&
    runner.effect !== 'power_nap' &&
    (effective.neverExhausts || runner.stamina > 2);

  runner.isSprinting = canSprint;

  const progress = clamp((runner.x - START_LINE_X) / Math.max(1, track.raceDistance), 0, 1);
  // Subtle organic pace wave scaled proportionally to baseSpeed so 1-bar animals stay genuinely slow
  const wave = Math.sin(raceElapsedTime * 2.1 + runner.lane * 1.37) * (effective.baseSpeed * 0.03);
  // Gentle proportional archetype personality (+/- 4% of baseSpeed) — never overrides bar advantage
  const closerLateBonus =
    spec.archetype === 'closer' && progress > 0.65 ? effective.baseSpeed * 0.05 : 0;
  const frontEarlyBonus =
    spec.archetype === 'front_runner' && progress < 0.35 ? effective.baseSpeed * 0.04 : 0;

  let targetSpeed =
    (effective.baseSpeed + closerLateBonus + frontEarlyBonus) * runner.aiPaceBias + wave;

  if (runner.isHuman) {
    // Human has fair baseline without random negative bias penalty
    targetSpeed = effective.baseSpeed + closerLateBonus + frontEarlyBonus + wave * 0.5;
  }

  // Fatigue slowdown as stamina drops below 35% (for runners with < 9/9 stamina bars)
  const staminaFrac = runner.stamina / Math.max(1, runner.staminaMax);
  if (
    !effective.neverExhausts &&
    !isStealthPacerActive &&
    staminaFrac < 0.35 &&
    runner.effect !== 'doping_boost' &&
    runner.effect !== 'skill_boost'
  ) {
    // Smoothly slows down from 100% speed at 35% stamina to 30% speed just before stopping
    const fatigueFactor = 0.3 + (staminaFrac / 0.35) * 0.7;
    targetSpeed *= fatigueFactor;
  }

  if (runner.effect === 'doping_boost') {
    const burstBase = Math.max(
      effective.baseSpeed * DOPING_SPEED_MULTIPLIER,
      effective.baseSpeed + DOPING_SPEED_BONUS,
    );
    targetSpeed =
      burstBase + closerLateBonus + frontEarlyBonus + wave * 0.5 + (canSprint ? effective.sprintBonus : 0);
    if (!runner.isHuman) {
      targetSpeed *= runner.aiPaceBias;
    }
  } else if (runner.effect === 'skill_boost') {
    targetSpeed += effective.skillBonus;
  } else if (canSprint) {
    targetSpeed += effective.sprintBonus;
  }

  // Apply Boss 1.5x speed multiplier (only when runner is the single spawned Boss AI)
  const bossSpeedMult = runner.isBoss ? BOSS_SPEED_MULTIPLIER : 1;
  if (bossSpeedMult > 1) {
    targetSpeed *= bossSpeedMult;
  }

  // Tiny proportional jitter on AI only to keep races lively
  if (!runner.isHuman && rng() < 0.04) {
    targetSpeed += (rng() - 0.5) * (effective.baseSpeed * 0.06);
  }

  // Stealth AI Diamond balancing (51% win / 49% lose) — invisible to player:
  // never changes visible training bars, diamond badge, or shows a doping aura/banner!
  const applyStealthBalance =
    !runner.isHuman &&
    !runner.isSoloWhite &&
    humanRunner !== undefined &&
    runner.secretTargetOutcome !== undefined;
  const hProgress = humanRunner
    ? clamp((humanRunner.x - START_LINE_X) / Math.max(1, track.raceDistance), 0, 1)
    : 0;
  const hSpeed = humanRunner ? Math.max(humanRunner.speed, 46) : 130;

  if (applyStealthBalance && humanRunner) {
    if (runner.secretTargetOutcome === 'lose' && runner.isSecretPacer) {
      // Quiet hidden diamond boost: stay close early, then surge past P1 to win 1st
      if (!humanRunner.finished) {
        const waveOff = Math.sin(raceElapsedTime * 2.4 + runner.lane) * 14;
        const desiredLead =
          hProgress < 0.34
            ? 16 + waveOff
            : 40 + ((hProgress - 0.34) / 0.66) * 165;
        const desiredX = humanRunner.x + desiredLead;
        const minFloor = Math.max(hSpeed * 1.12, targetSpeed, 72);
        const maxCap = Math.max(2600, hSpeed * 2.5 + 600);
        targetSpeed = clamp(hSpeed + (desiredX - runner.x) * 6.0, minFloor, maxCap);
        // Prevent a single high-speed 5x Doping spike from flipping a scheduled 49% loss
        if (
          humanRunner.x >= track.finishLineX - Math.max(180, hSpeed * 0.18) &&
          runner.x <= humanRunner.x + 28
        ) {
          runner.speed = Math.max(runner.speed, hSpeed * 1.25 + 320);
          targetSpeed = Math.max(targetSpeed, runner.speed);
        }
      }
      // Hidden diamond keeps stamina topped up so pacer never gets loyo
      runner.stamina = Math.max(runner.stamina, runner.staminaMax * 0.65);
      runner.exhaustedTimer = 0;
    } else if (runner.secretTargetOutcome === 'win' && !humanRunner.finished) {
      // Preserve 51% win rule smoothly in the final stretch without looking artificial
      if (hProgress >= 0.56 && runner.x > humanRunner.x - 16) {
        const gapAhead = runner.x - (humanRunner.x - 36);
        const easeFactor = clamp(1 - gapAhead / 140, 0.28, 0.92);
        targetSpeed = Math.min(targetSpeed, hSpeed * easeFactor);
      }
      if (runner.x >= track.finishLineX - 95) {
        targetSpeed = Math.min(targetSpeed, 18);
      }
    }
  }

  const isStealthPush =
    applyStealthBalance &&
    runner.secretTargetOutcome === 'lose' &&
    runner.isSecretPacer;
  const accelRate =
    runner.effect === 'doping_boost'
      ? 18.0
      : isStealthPush
        ? 18.0
        : runner.effect === 'skill_boost'
          ? 7.5
          : 4.8;
  runner.speed += (targetSpeed - runner.speed) * Math.min(1, dt * accelRate);
  runner.speed = Math.max(8, runner.speed);

  const prevX = runner.x;
  const dx = runner.speed * dt;
  runner.x += dx;

  // Hard finish-line safety guard so scheduled 51% win never flips on a frame spike
  if (
    applyStealthBalance &&
    humanRunner &&
    runner.secretTargetOutcome === 'win' &&
    !humanRunner.finished &&
    runner.x >= track.finishLineX - 28
  ) {
    runner.x = Math.min(runner.x, track.finishLineX - 28);
  }
  runner.stridePhase += Math.max(0, runner.x - prevX) * 0.068;

  // Stamina consumption following exact (staminaBars / 9) x 100% endurance law
  if (effective.neverExhausts) {
    // 9/9 bar = 100% semangat hingga finish: never exhausts or slows down!
    if (canSprint) {
      runner.stamina = Math.max(runner.staminaMax * 0.75, runner.stamina - 4 * dt);
    } else {
      runner.stamina = Math.min(runner.staminaMax, runner.stamina + effective.staminaRegen * dt);
    }
  } else if (
    !isStealthPacerActive &&
    runner.effect !== 'doping_boost' &&
    runner.effect !== 'skill_boost'
  ) {
    // Distance-based drain: 100% of staminaMax drains over enduranceDistance = (staminaBars/9) * RACE_DISTANCE
    const baseDistDrain = (dx / Math.max(1, effective.enduranceDistance)) * runner.staminaMax;
    const sprintExtraDrain = canSprint ? spec.staminaDrain * 0.55 * dt : 0;
    runner.stamina = Math.max(0, runner.stamina - baseDistDrain - sprintExtraDrain);
    if (runner.stamina <= 0.1) {
      // Stamina depleted: animal stops and recovers full stamina in exactly 2 seconds
      runner.stamina = 0;
      runner.exhaustedTimer = EXHAUSTED_DURATION;
      runner.effect = 'exhausted';
      runner.isSprinting = false;
      becameExhausted = true;
    }
  }

  // Detect finish line crossing at midpoint of final screen
  if (prevX < track.finishLineX && runner.x >= track.finishLineX) {
    runner.finished = true;
    runner.finishOrder = nextFinishOrder;
    runner.finishTime = raceElapsedTime;
    runner.targetRestX = computeFinishRestX(nextFinishOrder, trackScreens);
    runner.effect = 'none';
    runner.effectTimer = 0;
    runner.exhaustedTimer = 0;
    crossedFinish = true;
  }

  return { crossedFinish, wokeFromNap, becameExhausted };
}

export function getFinishZoneMetrics(trackScreens: number = TRACK_SCREENS) {
  const track = getTrackConfig(trackScreens);
  return {
    screens: track.screens,
    totalWorldLength: track.worldLength,
    screenWidth: CAMERA_VIEW_WIDTH,
    finishLineX: track.finishLineX,
    finishRunoffWidth: track.finishRunoffWidth,
    cameraMaxX: track.cameraMaxX,
    finishScreenRatio: (track.finishLineX - track.cameraMaxX) / CAMERA_VIEW_WIDTH, // 0.5 (exact midpoint of final screen)
    runoffScreenRatio: track.finishRunoffWidth / CAMERA_VIEW_WIDTH, // 0.5 (exact half-screen finish space)
  };
}
