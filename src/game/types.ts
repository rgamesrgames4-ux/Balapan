export type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

export type RacePhase =
  | 'gate_countdown'
  | 'racing'
  | 'photo_finish'
  | 'finishing'
  | 'finished';

export type RaceModeId =
  | 'ringan'
  | 'pendek'
  | 'pendek_1'
  | 'pendek_2'
  | 'menengah'
  | 'jarak_jauh'
  | 'sangat_panjang'
  | 'solo'
  | 'lomba';

export interface RaceModeSpec {
  id: RaceModeId;
  name: string;
  screens: number;
  badge: string;
  desc: string;
  accentColor: string;
  isLomba?: boolean;
  isSolo?: boolean;
}

export type SoloOutcome = 'win' | 'lose';

export interface BabyAnimalRental {
  id: string;
  renterAiId: AnimalId;
  rentedAt: number;
  durationMs: number;
  payoutCoins: number;
}

export type TrophyRank = 1 | 2 | 3;

export interface TrophyRecord {
  id: string;
  raceModeId: RaceModeId;
  trophyName: string;
  rank: TrophyRank;
  animalId: AnimalId;
  isAi?: boolean;
  winCount?: number;
  ranksHistory: number[];
  earnedAt: number;
}

export type CupRanksMap = Partial<Record<RaceModeId, number[]>>;

export interface LombaRunRecord {
  runNumber: number; // 1..5
  first: AnimalId;
  second: AnimalId;
  third: AnimalId;
  playerAnimalId: AnimalId;
  playerRank: number;
}

export interface LombaPodiumLeader {
  rank: TrophyRank;
  animalId: AnimalId | null;
  animalName: string;
  count: number;
}

export type AiArchetype = 'front_runner' | 'stalker' | 'closer' | 'wildcard';

export type AnimalId =
  | 'dog'
  | 'cat'
  | 'rabbit'
  | 'hamster'
  | 'turtle'
  | 'ostrich'
  | 'penguin'
  | 'sloth';

export type EffectKind =
  | 'none'
  | 'sprint'
  | 'skill_boost'
  | 'doping_boost'
  | 'power_nap'
  | 'exhausted';

export type BroadcastMood = 'normal' | 'lead_change' | 'happening' | 'climax' | 'finish';

export type CameraMode = 'leader' | 'player';

export type TrainingStat = 'speed' | 'stamina' | 'burst';

export type EvolutionTier = 0 | 1 | 2 | 3 | 4; // 0 = Normal, 1 = Elite (Perak), 2 = Master (Merah), 3 = Putih, 4 = Biru Terang

export interface AnimalTraining {
  speed: number; // 0..8 (1..9 bars in current tier)
  stamina: number; // 0..8 (1..9 bars in current tier)
  burst: number; // 0..8 (1..9 bars in current tier)
  evolution?: EvolutionTier;
}

export type TrainingMap = Partial<Record<AnimalId, AnimalTraining>>;
export type AiCoinsMap = Partial<Record<AnimalId, number>>;
export type AiDiamondsMap = Partial<Record<AnimalId, number>>;

export type DopingDuration = 1 | 2 | 3 | 4 | 5;

export type DopingInventory = Record<DopingDuration, number>;
export type AiDopingMap = Partial<Record<AnimalId, DopingInventory>>;

export interface DopingOffer {
  duration: DopingDuration;
  coinEquivalent: number;
  diamondCost: number;
  label: string;
  desc: string;
}

export interface AnimalSpec {
  id: AnimalId;
  lane: number; // 1..8
  name: string;
  shortName: string;
  laneColor: string;
  bodyColor: string;
  accentColor: string;
  archetype: AiArchetype;
  archetypeLabel: string;
  skillName: string;
  skillDesc: string;
  baseSpeed: number; // units per second at cruise
  sprintBonus: number; // extra units per second while sprinting
  staminaMax: number;
  staminaDrain: number; // per second while sprinting
  staminaRegen: number; // per second while cruising
  stats: {
    speed: number; // 1..5
    stamina: number; // 1..5
    burst: number; // 1..5
  };
}

export interface RunnerState {
  id: AnimalId;
  lane: number;
  isHuman: boolean;
  x: number; // world x in [0, WORLD_LENGTH]
  speed: number; // current speed units/sec
  stamina: number;
  staminaMax: number;
  skillCharge: number; // 0..100
  effect: EffectKind;
  effectTimer: number;
  exhaustedTimer: number;
  isSprinting: boolean;
  stridePhase: number;
  squashX: number;
  squashY: number;
  rank: number; // 1..8
  finished: boolean;
  finishOrder: number | null; // 1..8
  finishTime: number | null; // seconds since gate open
  targetRestX: number | null; // resting spot in the 0.5-screen finish run-off zone
  aiDecisionTimer: number;
  aiWantsSprint: boolean;
  aiPaceBias: number; // subtle per-race form variation
  happeningTriggered: boolean;
  hitFlashTimer: number;
  training: AnimalTraining;
  isSoloWhite?: boolean;
  soloTargetOutcome?: SoloOutcome;
  isBoss?: boolean;
  isSecretPacer?: boolean;
  secretTargetOutcome?: SoloOutcome;
}

export interface BroadcastMessage {
  mood: BroadcastMood;
  banner: string;
  liveText: string;
  analystText: string;
}

export interface RaceSnapshot {
  raceNumber: number;
  totalRaces: number;
  trackScreens: number;
  raceModeId: RaceModeId;
  raceModeName: string;
  isLomba: boolean;
  isSolo: boolean;
  phase: RacePhase;
  countdownValue: number; // 3, 2, 1, 0
  elapsedTime: number;
  cameraX: number;
  cameraMode: CameraMode;
  leaderId: AnimalId;
  playerId: AnimalId;
  playerRank: number;
  playerStamina: number;
  playerStaminaMax: number;
  playerSkillCharge: number;
  playerEffect: EffectKind;
  playerIsSprinting: boolean;
  playerFinished: boolean;
  remainingMeters: number;
  photoFinishActive: boolean;
  broadcast: BroadcastMessage;
  runners: Array<{
    id: AnimalId;
    lane: number;
    name: string;
    isHuman: boolean;
    isSoloWhite?: boolean;
    isBoss?: boolean;
    x: number;
    rank: number;
    finished: boolean;
    finishTime: number | null;
    laneColor: string;
  }>;
}

export interface RaceResultEntry {
  id: AnimalId;
  lane: number;
  name: string;
  isHuman: boolean;
  isSoloWhite?: boolean;
  isBoss?: boolean;
  rank: number;
  finishTime: number;
  laneColor: string;
}

export interface RaceResultSummary {
  raceNumber: number;
  totalRaces: number;
  raceModeId: RaceModeId;
  raceModeName: string;
  isLomba: boolean;
  isSolo: boolean;
  playerId: AnimalId;
  playerRank: number;
  playerTime: number;
  wasPhotoFinish: boolean;
  coinsEarned: number;
  lombaBonusCoins: number;
  lombaBonusDiamonds: number;
  totalCoins: number;
  totalDiamonds: number;
  bestCoins: number;
  cupRanksHistory: number[];
  lombaRunsHistory: LombaRunRecord[];
  completedCup: boolean;
  awardedTrophy: TrophyRecord | null;
  awardedAiTrophies: TrophyRecord[];
  standings: RaceResultEntry[];
}

export interface PersistedProgress {
  coins: number;
  bestCoins: number;
  diamonds: number;
  raceNumber: number;
  totalRacesPlayed: number;
  wins: number;
  selectedAnimalId: AnimalId;
  selectedRaceMode: RaceModeId;
  muted: boolean;
  playerName: string;
  brightness: number; // 50..130 (%)
  volume: number; // 0..100 (%)
  training: TrainingMap;
  aiTraining: TrainingMap;
  aiCoins: AiCoinsMap;
  aiDiamonds: AiDiamondsMap;
  aiDoping: AiDopingMap;
  dopingInventory: DopingInventory;
  equippedDoping: DopingDuration | null;
  cupRanksByMode: CupRanksMap;
  lombaRuns: LombaRunRecord[];
  trophies: TrophyRecord[];
  trophyVersion: number;
  soloCycleIndex: number;
  babyAnimalsOwned: number;
  babyAnimalRentals: BabyAnimalRental[];
}
