import { ANIMAL_BY_ID, ANIMALS } from './animals';
import {
  CAMERA_MIN_X,
  CAMERA_VIEW_WIDTH,
  EXHAUSTED_DURATION,
  FINISH_LINE_X,
  getTrackConfig,
  INITIAL_COINS,
  PHOTO_FINISH_GAP_THRESHOLD,
  POWER_NAP_DURATION,
  RACE_MODE_BY_ID,
  RANK_COIN_REWARDS,
  SKILL_DURATION,
  SKILL_STAMINA_RESTORE,
  START_LINE_X,
  TOTAL_CUP_RACES,
  TRACK_SCREENS,
} from './constants';
import type {
  AiCoinsMap,
  AnimalId,
  AnimalSpec,
  AnimalTraining,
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
  TrainingMap,
  TrainingStat,
  TrophyRank,
  TrophyRecord,
} from './types';
import { LOMBA_MODE_ID, TROPHY_SCHEMA_VERSION } from './constants';

export const TOTAL_STAT_BARS = 9;
export const BASE_STAT_BARS = 1;
export const MAX_TRAINING_LEVEL = TOTAL_STAT_BARS - BASE_STAT_BARS; // 8 upgrades -> 9/9 bars
export const MAX_EVOLUTION_TIER: EvolutionTier = 2; // 0 = Normal, 1 = Elite (Perak), 2 = Master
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
};

export type StatBarSlotKind = 'empty' | 'normal' | 'gold' | 'red';

/**
 * Computes exact bar fill styling per evolution tier:
 * - Normal (0): slots 1..9 use normal stat color
 * - Elite (1, Perak): slot 1 is GOLD (emas), slots 2..9 use normal stat color
 * - Master (2): slot 1 is RED (merah), slots 2..9 are GOLD (emas)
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

export interface AiTrainingStepResult {
  changed: boolean;
  action: 'upgrade' | 'earn' | 'none';
  animalId: AnimalId | null;
  stat: TrainingStat | null;
  newBars: number;
  evolvedTo: EvolutionTier | null;
  costOrGain: number;
  aiTraining: TrainingMap;
  aiCoins: AiCoinsMap;
}

const ARCHETYPE_STAT_ORDER: Record<AnimalSpec['archetype'], readonly TrainingStat[]> = {
  front_runner: ['speed', 'burst', 'stamina'],
  stalker: ['speed', 'stamina', 'burst'],
  closer: ['stamina', 'speed', 'burst'],
  wildcard: ['burst', 'speed', 'stamina'],
};

/**
 * Autonomous AI training step: picks one of the 7 AI animals (never touching human Player 1)
 * and upgrades one of its bars using its own AI coins (automatically evolving to Elite/Master when all 3 stats max),
 * or runs a sparring earn cycle if short on coins.
 */
export function stepAutonomousAiTraining(
  aiTraining: TrainingMap,
  aiCoins: AiCoinsMap,
  playerId: AnimalId,
  humanTraining: TrainingMap,
  rng: () => number = Math.random,
): AiTrainingStepResult {
  const aiSpecs = ANIMALS.filter((a) => a.id !== playerId);
  if (aiSpecs.length === 0) {
    return {
      changed: false,
      action: 'none',
      animalId: null,
      stat: null,
      newBars: BASE_STAT_BARS,
      evolvedTo: null,
      costOrGain: 0,
      aiTraining,
      aiCoins,
    };
  }

  // Keep AI progression competitive with human across Normal -> Elite -> Master
  const humanStats = getAnimalTraining(humanTraining, playerId);
  const humanEvo = getEvolutionTier(humanStats);
  const humanPeakScore =
    humanEvo * TOTAL_STAT_BARS + Math.max(humanStats.speed, humanStats.stamina, humanStats.burst);
  const maxTargetScore = Math.min(
    MAX_EVOLUTION_TIER * TOTAL_STAT_BARS + MAX_TRAINING_LEVEL,
    Math.max(2, humanPeakScore + 2),
  );

  type Candidate = {
    spec: AnimalSpec;
    stat: TrainingStat;
    cost: number;
    totalScore: number;
    statLevel: number;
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
        affordable.push({ spec, stat, cost, totalScore, statLevel: level });
      }
    }

    if (hasRoom) {
      needsCoins.push({ spec, totalScore });
    }
  }

  if (affordable.length > 0) {
    // Prefer AI animals with lower total progress so all 7 AIs visibly grow together
    affordable.sort((a, b) => a.totalScore - b.totalScore || a.statLevel - b.statLevel);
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
      return {
        changed: true,
        action: 'upgrade',
        animalId: chosen.spec.id,
        stat: chosen.stat,
        newBars: BASE_STAT_BARS + updatedLevel,
        evolvedTo: outcome.evolvedTo,
        costOrGain: outcome.cost,
        aiTraining: outcome.training,
        aiCoins: nextAiCoins,
      };
    }
  }

  // If no AI can currently afford an upgrade within cap, one AI runs a sparring drill to earn +500 AI coins
  if (needsCoins.length > 0) {
    needsCoins.sort((a, b) => a.totalScore - b.totalScore);
    const poolSize = Math.min(needsCoins.length, 3);
    const chosen = needsCoins[Math.min(poolSize - 1, Math.floor(rng() * poolSize))];
    const gain = 500;
    const nextAiCoins: AiCoinsMap = {
      ...aiCoins,
      [chosen.spec.id]: getAiCoins(aiCoins, chosen.spec.id) + gain,
    };
    return {
      changed: true,
      action: 'earn',
      animalId: chosen.spec.id,
      stat: null,
      newBars: BASE_STAT_BARS,
      evolvedTo: null,
      costOrGain: gain,
      aiTraining,
      aiCoins: nextAiCoins,
    };
  }

  return {
    changed: false,
    action: 'none',
    animalId: null,
    stat: null,
    newBars: BASE_STAT_BARS,
    evolvedTo: null,
    costOrGain: 0,
    aiTraining,
    aiCoins,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialRunners(
  playerId: AnimalId,
  rng: () => number = Math.random,
  trainingMap?: TrainingMap,
  aiTrainingMap?: TrainingMap,
): RunnerState[] {
  return ANIMALS.map((spec, idx) => {
    const isHuman = spec.id === playerId;
    const training: AnimalTraining = isHuman
      ? getAnimalTraining(trainingMap, spec.id)
      : getAnimalTraining(aiTrainingMap, spec.id);
    const effective = getEffectiveAnimalStats(spec, training);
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
      aiDecisionTimer: 0.35 + rng() * 0.55,
      aiWantsSprint: false,
      aiPaceBias: 0.98 + rng() * 0.04,
      happeningTriggered: false,
      hitFlashTimer: 0,
      training,
    };
  });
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

/**
 * Distinct AI decision policy per archetype (front_runner, stalker, closer, wildcard).
 * Returns whether AI wants to sprint, activate skill, or trigger a quirky happening.
 */
export function evaluateAiDecision(
  runner: RunnerState,
  leaderX: number,
  rng: () => number,
  trackScreens: number = TRACK_SCREENS,
): { wantSprint: boolean; triggerSkill: boolean; triggerNap: boolean } {
  const spec = ANIMAL_BY_ID[runner.id];
  const track = getTrackConfig(trackScreens);
  const progress = clamp((runner.x - START_LINE_X) / Math.max(1, track.raceDistance), 0, 1);
  const staminaRatio = runner.stamina / runner.staminaMax;
  const gapToLeader = leaderX - runner.x;

  let wantSprint = false;
  let triggerSkill = false;
  let triggerNap = false;

  if (runner.exhaustedTimer > 0 || runner.effect === 'power_nap') {
    return { wantSprint: false, triggerSkill: false, triggerNap: false };
  }

  switch (spec.archetype) {
    case 'front_runner': {
      // Pushes hard early (Screens 1-2) and defends in Screen 5
      if (progress < 0.42 && staminaRatio > 0.34) {
        wantSprint = rng() < 0.72;
      } else if (progress > 0.76 && staminaRatio > 0.16) {
        wantSprint = true;
      } else if (gapToLeader > 110 && staminaRatio > 0.4) {
        wantSprint = rng() < 0.65;
      }
      if (runner.skillCharge >= 100 && (progress > 0.32 || gapToLeader > 120)) {
        triggerSkill = rng() < 0.55;
      }
      break;
    }
    case 'stalker': {
      // Stays near the front pack, surges cleanly in Screens 4-5
      if (gapToLeader > 95 && staminaRatio > 0.35) {
        wantSprint = rng() < 0.75;
      } else if (progress > 0.68 && staminaRatio > 0.22) {
        wantSprint = true;
      } else if (staminaRatio > 0.78) {
        wantSprint = rng() < 0.45;
      }
      if (runner.skillCharge >= 100 && progress > 0.52) {
        triggerSkill = rng() < 0.65;
      }
      break;
    }
    case 'closer': {
      // Conserves energy in Screens 1-3, then goes all-out in Screens 4-5
      if (progress < 0.55) {
        wantSprint = staminaRatio > 0.85 && gapToLeader > 190 && rng() < 0.4;
      } else if (progress >= 0.58 && staminaRatio > 0.15) {
        wantSprint = true;
      }
      if (runner.skillCharge >= 100 && progress > 0.64) {
        triggerSkill = rng() < 0.82;
      }
      break;
    }
    case 'wildcard': {
      // Unpredictable bursts + occasional quirky power nap in mid-race (like Screenshot 4!)
      if (
        !runner.happeningTriggered &&
        progress > 0.24 &&
        progress < 0.62 &&
        staminaRatio < 0.62 &&
        rng() < 0.14
      ) {
        triggerNap = true;
      } else if (staminaRatio > 0.45 && rng() < 0.55) {
        wantSprint = true;
      } else if (progress > 0.78 && staminaRatio > 0.14) {
        wantSprint = true;
      }
      if (runner.skillCharge >= 100 && rng() < 0.6) {
        triggerSkill = true;
      }
      break;
    }
  }

  return { wantSprint, triggerSkill, triggerNap };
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

  // Charge signature skill steadily during active race
  const effective = getEffectiveAnimalStats(spec, runner.training, trackScreens);
  if (runner.effect !== 'skill_boost') {
    const chargeRate = (runner.isHuman ? 9.5 : 8.2) + effective.skillChargeBonus;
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
    staminaFrac < 0.35 &&
    runner.effect !== 'doping_boost' &&
    runner.effect !== 'skill_boost'
  ) {
    // Smoothly slows down from 100% speed at 35% stamina to 30% speed just before stopping
    const fatigueFactor = 0.3 + (staminaFrac / 0.35) * 0.7;
    targetSpeed *= fatigueFactor;
  }

  if (runner.effect === 'doping_boost') {
    targetSpeed += DOPING_SPEED_BONUS + effective.sprintBonus * 0.5;
  } else if (runner.effect === 'skill_boost') {
    targetSpeed += effective.skillBonus;
  } else if (canSprint) {
    targetSpeed += effective.sprintBonus;
  }

  // Tiny proportional jitter on AI only to keep races lively
  if (!runner.isHuman && rng() < 0.04) {
    targetSpeed += (rng() - 0.5) * (effective.baseSpeed * 0.06);
  }

  const accelRate =
    runner.effect === 'doping_boost'
      ? 9.0
      : runner.effect === 'skill_boost'
        ? 7.5
        : 4.8;
  runner.speed += (targetSpeed - runner.speed) * Math.min(1, dt * accelRate);
  runner.speed = Math.max(8, runner.speed);

  const prevX = runner.x;
  const dx = runner.speed * dt;
  runner.x += dx;
  runner.stridePhase += dx * 0.068;

  // Stamina consumption following exact (staminaBars / 9) x 100% endurance law
  if (effective.neverExhausts) {
    // 9/9 bar = 100% semangat hingga finish: never exhausts or slows down!
    if (canSprint) {
      runner.stamina = Math.max(runner.staminaMax * 0.75, runner.stamina - 4 * dt);
    } else {
      runner.stamina = Math.min(runner.staminaMax, runner.stamina + effective.staminaRegen * dt);
    }
  } else if (runner.effect !== 'doping_boost' && runner.effect !== 'skill_boost') {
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
