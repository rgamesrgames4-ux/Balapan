import {
  DEFAULT_RACE_MODE_ID,
  INITIAL_COINS,
  RACE_MODE_BY_ID,
  RACE_MODES,
  SOLO_OUTCOME_CYCLE,
  TOTAL_CUP_RACES,
  TROPHY_SCHEMA_VERSION,
} from './constants';
import {
  BABY_RENTAL_DURATION_MS,
  BABY_RENTAL_PAYOUT_COINS,
  createEmptyDopingInventory,
  DOPING_DURATIONS,
  getFirstOwnedDoping,
  MAX_BABY_ANIMALS,
  MAX_TRAINING_LEVEL,
} from './rules';
import type {
  AiCoinsMap,
  AiDiamondsMap,
  AiDopingMap,
  AnimalId,
  BabyAnimalRental,
  CupRanksMap,
  DopingDuration,
  DopingInventory,
  LombaRunRecord,
  PersistedProgress,
  RaceModeId,
  TrainingMap,
  TrophyRank,
  TrophyRecord,
} from './types';

export const STORAGE_KEY = 'derby_hewan_5layar_v4';
export const LEGACY_STORAGE_KEYS = [
  'derby_hewan_5layar_v1',
  'derby_hewan_5layar_v2',
  'derby_hewan_5layar_v3',
] as const;

const VALID_IDS: readonly AnimalId[] = [
  'dog',
  'cat',
  'rabbit',
  'hamster',
  'turtle',
  'ostrich',
  'penguin',
  'sloth',
];

const VALID_RACE_MODES: readonly RaceModeId[] = RACE_MODES.map((m) => m.id);

export const DEFAULT_PLAYER_NAME = 'Pemain 1';
export const DEFAULT_BRIGHTNESS = 100;
export const DEFAULT_VOLUME = 100;

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_PLAYER_NAME;
  const trimmed = raw.trim().slice(0, 18);
  return trimmed.length > 0 ? trimmed : DEFAULT_PLAYER_NAME;
}

export function sanitizeBrightness(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_BRIGHTNESS;
  return Math.max(50, Math.min(130, Math.round(raw)));
}

export function sanitizeVolume(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_VOLUME;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function createDefaultProgress(): PersistedProgress {
  return {
    coins: INITIAL_COINS,
    bestCoins: INITIAL_COINS,
    diamonds: 0,
    raceNumber: 1,
    totalRacesPlayed: 0,
    wins: 0,
    selectedAnimalId: 'rabbit',
    selectedRaceMode: DEFAULT_RACE_MODE_ID,
    muted: false,
    playerName: DEFAULT_PLAYER_NAME,
    brightness: DEFAULT_BRIGHTNESS,
    volume: DEFAULT_VOLUME,
    training: {},
    aiTraining: {},
    aiCoins: {},
    aiDiamonds: {},
    aiDoping: {},
    dopingInventory: createEmptyDopingInventory(),
    equippedDoping: null,
    cupRanksByMode: {},
    lombaRuns: [],
    trophies: [],
    trophyVersion: TROPHY_SCHEMA_VERSION,
    soloCycleIndex: 0,
    babyAnimalsOwned: 0,
    babyAnimalRentals: [],
  };
}

function sanitizeLombaRuns(raw: unknown): LombaRunRecord[] {
  if (!Array.isArray(raw)) return [];
  const runs: LombaRunRecord[] = [];
  for (let i = 0; i < raw.length && runs.length < TOTAL_CUP_RACES - 1; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const first = VALID_IDS.includes(r.first as AnimalId) ? (r.first as AnimalId) : null;
    const second = VALID_IDS.includes(r.second as AnimalId) ? (r.second as AnimalId) : null;
    const third = VALID_IDS.includes(r.third as AnimalId) ? (r.third as AnimalId) : null;
    const playerAnimalId = VALID_IDS.includes(r.playerAnimalId as AnimalId)
      ? (r.playerAnimalId as AnimalId)
      : 'rabbit';
    const playerRank =
      typeof r.playerRank === 'number' && Number.isFinite(r.playerRank)
        ? Math.max(1, Math.min(8, Math.round(r.playerRank)))
        : 8;
    if (!first || !second || !third) continue;
    runs.push({
      runNumber: runs.length + 1,
      first,
      second,
      third,
      playerAnimalId,
      playerRank,
    });
  }
  return runs;
}

function sanitizeCupRanks(raw: unknown): CupRanksMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: CupRanksMap = {};
  const record = raw as Record<string, unknown>;
  for (const modeId of VALID_RACE_MODES) {
    const arr = record[modeId];
    if (Array.isArray(arr)) {
      const cleaned = arr
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
        .map((v) => Math.max(1, Math.min(8, Math.round(v))))
        .slice(0, TOTAL_CUP_RACES - 1);
      if (cleaned.length > 0) {
        result[modeId] = cleaned;
      }
    }
  }
  return result;
}

function sanitizeTrophies(raw: unknown): TrophyRecord[] {
  if (!Array.isArray(raw)) return [];
  const list: TrophyRecord[] = [];
  for (let i = 0; i < raw.length && list.length < 100; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    const modeId = VALID_RACE_MODES.includes(t.raceModeId as RaceModeId)
      ? (t.raceModeId as RaceModeId)
      : null;
    const rankNum = typeof t.rank === 'number' ? Math.round(t.rank) : 0;
    const rank: TrophyRank | null =
      rankNum === 1 || rankNum === 2 || rankNum === 3 ? rankNum : null;
    const animalId = VALID_IDS.includes(t.animalId as AnimalId)
      ? (t.animalId as AnimalId)
      : 'rabbit';
    if (!modeId || !rank) continue;
    const ranksHistory = Array.isArray(t.ranksHistory)
      ? t.ranksHistory
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
          .map((v) => Math.max(1, Math.min(8, Math.round(v))))
          .slice(0, TOTAL_CUP_RACES)
      : [];
    list.push({
      id: typeof t.id === 'string' && t.id.length > 0 ? t.id : `trophy_${i}_${modeId}`,
      raceModeId: modeId,
      trophyName:
        typeof t.trophyName === 'string' && t.trophyName.length > 0
          ? t.trophyName
          : `Piala ${RACE_MODE_BY_ID[modeId].name}`,
      rank,
      animalId,
      isAi: Boolean(t.isAi),
      winCount:
        typeof t.winCount === 'number' && Number.isFinite(t.winCount) && t.winCount > 0
          ? Math.min(TOTAL_CUP_RACES, Math.round(t.winCount))
          : undefined,
      ranksHistory,
      earnedAt: typeof t.earnedAt === 'number' && Number.isFinite(t.earnedAt) ? t.earnedAt : 0,
    });
  }
  return list;
}

function sanitizeAiCoins(raw: unknown): AiCoinsMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: AiCoinsMap = {};
  const record = raw as Record<string, unknown>;
  for (const id of VALID_IDS) {
    const val = record[id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      result[id] = Math.max(0, Math.round(val));
    }
  }
  return result;
}

function sanitizeAiDiamonds(raw: unknown): AiDiamondsMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: AiDiamondsMap = {};
  const record = raw as Record<string, unknown>;
  for (const id of VALID_IDS) {
    const val = record[id];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      result[id] = Math.min(999, Math.floor(val));
    }
  }
  return result;
}

function sanitizeAiDoping(raw: unknown): AiDopingMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: AiDopingMap = {};
  const record = raw as Record<string, unknown>;
  for (const id of VALID_IDS) {
    const entry = record[id];
    if (!entry || typeof entry !== 'object') continue;
    const inv = sanitizeDopingInventory(entry);
    const hasAny = DOPING_DURATIONS.some((d) => inv[d] > 0);
    if (hasAny) {
      result[id] = inv;
    }
  }
  return result;
}

function sanitizeTraining(raw: unknown): TrainingMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: TrainingMap = {};
  const record = raw as Record<string, unknown>;
  for (const id of VALID_IDS) {
    const entry = record[id];
    if (entry && typeof entry === 'object') {
      const e = entry as Record<string, unknown>;
      const clampLvl = (v: unknown) =>
        typeof v === 'number' && Number.isFinite(v)
          ? Math.max(0, Math.min(MAX_TRAINING_LEVEL, Math.round(v)))
          : 0;
      const speed = clampLvl(e.speed);
      const stamina = clampLvl(e.stamina);
      const burst = clampLvl(e.burst);
      const evoRaw =
        typeof e.evolution === 'number' && Number.isFinite(e.evolution)
          ? Math.max(0, Math.min(4, Math.round(e.evolution)))
          : 0;
      const evolution = evoRaw as 0 | 1 | 2 | 3 | 4;
      if (speed > 0 || stamina > 0 || burst > 0 || evolution > 0) {
        result[id] =
          evolution > 0
            ? { speed, stamina, burst, evolution }
            : { speed, stamina, burst };
      }
    }
  }
  return result;
}

function sanitizeDopingInventory(raw: unknown): DopingInventory {
  const base = createEmptyDopingInventory();
  if (!raw || typeof raw !== 'object') return base;
  const record = raw as Record<string, unknown>;
  for (const dur of DOPING_DURATIONS) {
    const val = record[String(dur)];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      base[dur] = Math.min(99, Math.floor(val));
    }
  }
  return base;
}

function sanitizeEquippedDoping(
  raw: unknown,
  inventory: DopingInventory,
): DopingDuration | null {
  if (
    typeof raw === 'number' &&
    DOPING_DURATIONS.includes(raw as DopingDuration) &&
    inventory[raw as DopingDuration] > 0
  ) {
    return raw as DopingDuration;
  }
  return getFirstOwnedDoping(inventory);
}

function sanitizeBabyAnimalRentals(raw: unknown): BabyAnimalRental[] {
  if (!Array.isArray(raw)) return [];
  const list: BabyAnimalRental[] = [];
  for (let i = 0; i < raw.length && list.length < MAX_BABY_ANIMALS; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const renterAiId = VALID_IDS.includes(r.renterAiId as AnimalId)
      ? (r.renterAiId as AnimalId)
      : 'dog';
    const rentedAt =
      typeof r.rentedAt === 'number' && Number.isFinite(r.rentedAt) && r.rentedAt > 0
        ? Math.floor(r.rentedAt)
        : Date.now();
    const durationMs =
      typeof r.durationMs === 'number' && Number.isFinite(r.durationMs) && r.durationMs > 0
        ? Math.floor(r.durationMs)
        : BABY_RENTAL_DURATION_MS;
    const payoutCoins =
      typeof r.payoutCoins === 'number' && Number.isFinite(r.payoutCoins) && r.payoutCoins > 0
        ? Math.round(r.payoutCoins)
        : BABY_RENTAL_PAYOUT_COINS;
    const id =
      typeof r.id === 'string' && r.id.length > 0 ? r.id : `baby_rent_${rentedAt}_${i + 1}`;
    list.push({ id, renterAiId, rentedAt, durationMs, payoutCoins });
  }
  return list;
}

function clearLegacyKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }
  } catch {
    // Ignore restricted sandbox storage errors
  }
}

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  clearLegacyKeys();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const defaults = createDefaultProgress();
    const selectedAnimalId = VALID_IDS.includes(parsed.selectedAnimalId as AnimalId)
      ? (parsed.selectedAnimalId as AnimalId)
      : defaults.selectedAnimalId;
    const selectedRaceMode = VALID_RACE_MODES.includes(parsed.selectedRaceMode as RaceModeId)
      ? (parsed.selectedRaceMode as RaceModeId)
      : defaults.selectedRaceMode;
    const dopingInventory = sanitizeDopingInventory(parsed.dopingInventory);
    const hasCurrentTrophySchema = parsed.trophyVersion === TROPHY_SCHEMA_VERSION;
    const babyAnimalRentals = sanitizeBabyAnimalRentals(parsed.babyAnimalRentals);
    const maxOwnedLeft = Math.max(0, MAX_BABY_ANIMALS - babyAnimalRentals.length);
    const babyAnimalsOwned =
      typeof parsed.babyAnimalsOwned === 'number' && Number.isFinite(parsed.babyAnimalsOwned)
        ? Math.max(0, Math.min(maxOwnedLeft, Math.floor(parsed.babyAnimalsOwned)))
        : 0;
    const soloCycleIndex =
      typeof parsed.soloCycleIndex === 'number' && Number.isFinite(parsed.soloCycleIndex)
        ? ((Math.floor(parsed.soloCycleIndex) % SOLO_OUTCOME_CYCLE.length) +
            SOLO_OUTCOME_CYCLE.length) %
          SOLO_OUTCOME_CYCLE.length
        : 0;
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.round(parsed.coins)) : INITIAL_COINS,
      bestCoins: typeof parsed.bestCoins === 'number' && Number.isFinite(parsed.bestCoins) ? Math.max(INITIAL_COINS, Math.round(parsed.bestCoins)) : INITIAL_COINS,
      diamonds: typeof parsed.diamonds === 'number' && Number.isFinite(parsed.diamonds) ? Math.max(0, Math.floor(parsed.diamonds)) : 0,
      raceNumber: typeof parsed.raceNumber === 'number' && parsed.raceNumber >= 1 && parsed.raceNumber <= 5 ? Math.round(parsed.raceNumber) : 1,
      totalRacesPlayed: typeof parsed.totalRacesPlayed === 'number' && Number.isFinite(parsed.totalRacesPlayed) ? Math.max(0, Math.floor(parsed.totalRacesPlayed)) : 0,
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.round(parsed.wins) : 0,
      selectedAnimalId,
      selectedRaceMode,
      muted: Boolean(parsed.muted),
      playerName: sanitizePlayerName(parsed.playerName),
      brightness: sanitizeBrightness(parsed.brightness),
      volume: sanitizeVolume(parsed.volume),
      training: sanitizeTraining(parsed.training),
      aiTraining: sanitizeTraining(parsed.aiTraining),
      aiCoins: sanitizeAiCoins(parsed.aiCoins),
      aiDiamonds: sanitizeAiDiamonds(parsed.aiDiamonds),
      aiDoping: sanitizeAiDoping(parsed.aiDoping),
      dopingInventory,
      equippedDoping: sanitizeEquippedDoping(parsed.equippedDoping, dopingInventory),
      cupRanksByMode: hasCurrentTrophySchema ? sanitizeCupRanks(parsed.cupRanksByMode) : {},
      lombaRuns: hasCurrentTrophySchema ? sanitizeLombaRuns(parsed.lombaRuns) : [],
      trophies: hasCurrentTrophySchema ? sanitizeTrophies(parsed.trophies) : [],
      trophyVersion: TROPHY_SCHEMA_VERSION,
      soloCycleIndex,
      babyAnimalsOwned,
      babyAnimalRentals,
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PersistedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function resetProgress(): PersistedProgress {
  const fresh = createDefaultProgress();
  if (typeof window !== 'undefined') {
    try {
      clearLegacyKeys();
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }
  return fresh;
}
