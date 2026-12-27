/**
 * Exact 5-screen track geometry requested by the user:
 * - Total field length = 5x screen width (5000 logical meters, 1000m per screen)
 * - Screen 1: 0 .. 1000m (starting gate at 180m)
 * - Screen 2: 1000 .. 2000m
 * - Screen 3: 2000 .. 3000m
 * - Screen 4: 3000 .. 4000m
 * - Screen 5: 4000 .. 5000m
 *   - Finish line (GOAL) sits at 4500m (exact midpoint of Screen 5)
 *   - Remaining 4500 .. 5000m = 0.5x screen width dedicated to animals arriving & stopping past the finish line
 */
import type { RaceModeId, RaceModeSpec } from './types';

export const TRACK_SCREENS = 5;
export const SCREEN_WORLD_WIDTH = 1000;
export const WORLD_LENGTH = TRACK_SCREENS * SCREEN_WORLD_WIDTH; // 5000

export const START_LINE_X = 178;
export const START_GATE_X = 246;

export const FINISH_LINE_SCREEN = 4.5;
export const FINISH_LINE_X = FINISH_LINE_SCREEN * SCREEN_WORLD_WIDTH; // 4500
export const FINISH_RUNOFF_WIDTH = WORLD_LENGTH - FINISH_LINE_X; // 500 (0.5x screen)

export const CAMERA_VIEW_WIDTH = SCREEN_WORLD_WIDTH; // 1000 (1.0x screen)
export const CAMERA_MIN_X = 0;
export const CAMERA_MAX_X = WORLD_LENGTH - CAMERA_VIEW_WIDTH; // 4000 (Screen 5 = 4000..5000)

export const DISTANCE_MARKERS = [4000, 3000, 2000, 1000] as const;

export const DEFAULT_RACE_MODE_ID: RaceModeId = 'menengah';
export const SOLO_MODE_ID: RaceModeId = 'solo';
export const LOMBA_MODE_ID: RaceModeId = 'lomba';
export const TROPHY_SCHEMA_VERSION = 2;

export const SOLO_WIN_COINS = 250;
export const SOLO_LOSE_COINS = 100;
export const SOLO_OUTCOME_CYCLE = ['win', 'win', 'lose', 'win', 'lose'] as const;

export const REGULAR_RACE_MODES: readonly RaceModeSpec[] = [
  {
    id: 'ringan',
    name: 'Balapan Ringan',
    screens: 1,
    badge: '1 LAYAR',
    desc: 'Sprint kilat 1 layar',
    accentColor: '#38BDF8',
  },
  {
    id: 'pendek',
    name: 'Balapan Jarak Pendek',
    screens: 2,
    badge: '2 LAYAR',
    desc: 'Adu cepat 2 layar',
    accentColor: '#4ADE80',
  },
  {
    id: 'pendek_1',
    name: 'Balapan Jarak Pendek 1',
    screens: 3,
    badge: '3 LAYAR',
    desc: 'Lintasan cepat 3 layar',
    accentColor: '#A3E635',
  },
  {
    id: 'pendek_2',
    name: 'Balapan Jarak Pendek 2',
    screens: 4,
    badge: '4 LAYAR',
    desc: 'Duel ketat 4 layar',
    accentColor: '#FACC15',
  },
  {
    id: 'menengah',
    name: 'Balapan Menengah',
    screens: 5,
    badge: '5 LAYAR',
    desc: 'Standar 5 layar',
    accentColor: '#FB923C',
  },
  {
    id: 'jarak_jauh',
    name: 'Balapan Jarak Jauh',
    screens: 7,
    badge: '7 LAYAR',
    desc: 'Maraton 7 layar',
    accentColor: '#F43F5E',
  },
  {
    id: 'sangat_panjang',
    name: 'Balapan Sangat Panjang',
    screens: 20,
    badge: '20 LAYAR',
    desc: 'Ultra maraton 20 layar untuk hewan Evolusi Elite & Master',
    accentColor: '#C084FC',
  },
] as const;

export const SOLO_RACE_MODE: RaceModeSpec = {
  id: 'solo',
  name: 'Lintasan Solo',
  screens: 3,
  badge: 'SOLO · 3 LAYAR',
  desc: 'Duel 1v1 lawan Hewan Putih polos (Menang +250, Kalah +100)',
  accentColor: '#F8FAFC',
  isSolo: true,
};

export const LOMBA_RACE_MODE: RaceModeSpec = {
  id: 'lomba',
  name: 'Lintasan Lomba',
  screens: 5,
  badge: 'LOMBA · 5x LARI',
  desc: 'Lomba resmi 5x lari berhadiah Piala',
  accentColor: '#FACC15',
  isLomba: true,
};

export const RACE_MODES: readonly RaceModeSpec[] = [
  ...REGULAR_RACE_MODES,
  SOLO_RACE_MODE,
  LOMBA_RACE_MODE,
] as const;

export const RACE_MODE_BY_ID: Record<RaceModeId, RaceModeSpec> = RACE_MODES.reduce(
  (acc, mode) => {
    acc[mode.id] = mode;
    return acc;
  },
  {} as Record<RaceModeId, RaceModeSpec>,
);

export interface TrackConfig {
  screens: number;
  worldLength: number;
  finishLineX: number;
  finishRunoffWidth: number;
  cameraMaxX: number;
  raceDistance: number;
  distanceMarkers: number[];
}

export function getTrackConfig(screens: number = TRACK_SCREENS): TrackConfig {
  const safeScreens = Math.max(1, Math.round(screens));
  const worldLength = safeScreens * SCREEN_WORLD_WIDTH;
  const finishLineX = (safeScreens - 0.5) * SCREEN_WORLD_WIDTH;
  const finishRunoffWidth = worldLength - finishLineX; // Always exact 500 (0.5 screen)
  const cameraMaxX = (safeScreens - 1) * SCREEN_WORLD_WIDTH;
  const raceDistance = finishLineX - START_LINE_X;
  const distanceMarkers: number[] = [];
  for (let rem = (safeScreens - 1) * 1000; rem >= 1000; rem -= 1000) {
    if (finishLineX - rem > START_GATE_X + 60) {
      distanceMarkers.push(rem);
    }
  }
  return {
    screens: safeScreens,
    worldLength,
    finishLineX,
    finishRunoffWidth,
    cameraMaxX,
    raceDistance,
    distanceMarkers,
  };
}

export const LANE_COUNT = 8;
export const TOTAL_CUP_RACES = 5;
export const INITIAL_COINS = 1000;

export const COUNTDOWN_SECONDS = 2.6;
export const PHOTO_FINISH_GAP_THRESHOLD = 72;
export const PHOTO_FINISH_DURATION = 1.65;
export const PHOTO_FINISH_TIME_SCALE = 0.3;

export const SKILL_DURATION = 2.4;
export const SKILL_SPEED_BONUS = 92;
export const SKILL_STAMINA_RESTORE = 28;
export const POWER_NAP_DURATION = 1.35;
export const EXHAUSTED_DURATION = 2.0;

export const RANK_COIN_REWARDS: Record<number, number> = {
  1: 500,
  2: 260,
  3: 150,
  4: 80,
  5: 50,
  6: 30,
  7: 20,
  8: 10,
};

export const MAX_DELTA_TIME = 0.05;
