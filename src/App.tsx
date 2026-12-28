/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BroadcastBooth } from './components/BroadcastBooth';
import { PauseModal, ResultModal } from './components/GameModals';
import { HomeScreen } from './components/HomeScreen';
import { MarketScreen } from './components/MarketScreen';
import { LombaTopScoreboard, RaceControlDock, RaceTopBar } from './components/RaceHud';
import { RaceSelectScreen } from './components/RaceSelectScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { TitleScreen } from './components/TitleScreen';
import { TrainingScreen } from './components/TrainingScreen';
import { ANIMAL_BY_ID, SOLO_WHITE_RIVAL } from './game/animals';
import { audioEngine } from './game/audio';
import {
  getDopingMessage,
  getFinalStretchMessage,
  getFinishWinnerMessage,
  getGateCountdownMessage,
  getLeadChangeMessage,
  getNapWakeMessage,
  getPhotoFinishMessage,
  getPowerNapMessage,
  getRaceStartMessage,
  getSkillMessage,
} from './game/commentary';
import {
  COUNTDOWN_SECONDS,
  getTrackConfig,
  MAX_DELTA_TIME,
  PHOTO_FINISH_DURATION,
  PHOTO_FINISH_TIME_SCALE,
  RACE_MODE_BY_ID,
  TOTAL_CUP_RACES,
} from './game/constants';
import { ParticlePool, renderRaceCanvas } from './game/renderer';
import {
  activateRunnerDoping,
  activateRunnerSkill,
  advanceSoloCycleIndex,
  applyTrainingUpgrade,
  awardAiRaceRewards,
  buyBabyAnimal,
  buyDopingWithDiamonds,
  calculateCoinReward,
  calculateSoloCoinReward,
  claimBabyAnimalRental,
  computeRankings,
  computeRemainingMeters,
  computeTargetCameraX,
  consumeDopingItem,
  createInitialRunners,
  createSoloRunners,
  evaluateAiDecision,
  exchangeBurstBarForDiamonds,
  exchangeCoinsForDiamonds,
  exchangeSpeedBarForCoins,
  exchangeStaminaBarForCoins,
  getAiDopingInventory,
  getLombaRunNumber,
  isClosePhotoFinish,
  recordLombaRunResult,
  rentBabyAnimalToAi,
  runPostRaceAiStrategy,
  stepAutonomousAiTraining,
  stepRunnerPhysics,
  triggerPowerNap,
} from './game/rules';
import { loadProgress, saveProgress } from './game/storage';
import type {
  AnimalId,
  BroadcastMessage,
  CameraMode,
  DopingDuration,
  EvolutionTier,
  GameShellState,
  PersistedProgress,
  RaceModeId,
  RacePhase,
  RaceResultSummary,
  RaceSnapshot,
  RunnerState,
  TrainingStat,
} from './game/types';

interface SimState {
  shellState: GameShellState;
  phase: RacePhase;
  raceNumber: number;
  raceModeId: RaceModeId;
  isLomba: boolean;
  isSolo: boolean;
  trackScreens: number;
  playerId: AnimalId;
  cameraMode: CameraMode;
  runners: RunnerState[];
  cameraX: number;
  countdownTimer: number;
  lastCountdownDigit: number;
  gateOpenProgress: number;
  elapsedTime: number;
  finishingGraceTimer: number;
  finishCount: number;
  winnerId: AnimalId | null;
  wasPhotoFinish: boolean;
  photoFinishTimer: number;
  photoFlashAlpha: number;
  finalStretchAnnounced: boolean;
  lastLeaderId: AnimalId;
  leadAnnounceCooldown: number;
  hitstopTimer: number;
  shakeTrauma: number;
  sprintAudioCooldown: number;
  dustSpawnAccum: number;
  titleTime: number;
  broadcast: BroadcastMessage;
  sprintHeld: boolean;
  touchSprintHeld: boolean;
  skillQueued: boolean;
  dopingQueued: boolean;
  resultEmitted: boolean;
}

function buildSnapshot(sim: SimState): RaceSnapshot {
  const player = sim.runners.find((r) => r.isHuman) ?? sim.runners[0];
  let leader = sim.runners[0];
  for (let i = 1; i < sim.runners.length; i++) {
    if (sim.runners[i].x > leader.x) leader = sim.runners[i];
  }

  return {
    raceNumber: sim.raceNumber,
    totalRaces: TOTAL_CUP_RACES,
    trackScreens: sim.trackScreens,
    raceModeId: sim.raceModeId,
    raceModeName: RACE_MODE_BY_ID[sim.raceModeId].name,
    isLomba: sim.isLomba,
    isSolo: sim.isSolo,
    phase: sim.phase,
    countdownValue:
      sim.phase === 'gate_countdown'
        ? Math.max(1, Math.ceil(sim.countdownTimer))
        : 0,
    elapsedTime: sim.elapsedTime,
    cameraX: sim.cameraX,
    cameraMode: sim.cameraMode,
    leaderId: leader.id,
    playerId: sim.playerId,
    playerRank: player.rank,
    playerStamina: player.stamina,
    playerStaminaMax: player.staminaMax,
    playerSkillCharge: player.skillCharge,
    playerEffect: player.effect,
    playerIsSprinting: player.isSprinting,
    playerFinished: player.finished,
    remainingMeters: computeRemainingMeters(leader.x, sim.trackScreens),
    photoFinishActive: sim.phase === 'photo_finish',
    broadcast: sim.broadcast,
    runners: sim.runners.map((r) => ({
      id: r.id,
      lane: r.lane,
      name: r.isSoloWhite ? SOLO_WHITE_RIVAL.name : ANIMAL_BY_ID[r.id].name,
      isHuman: r.isHuman,
      isSoloWhite: r.isSoloWhite,
      isBoss: r.isBoss,
      x: r.x,
      rank: r.rank,
      finished: r.finished,
      finishTime: r.finishTime,
      laneColor: r.isSoloWhite ? SOLO_WHITE_RIVAL.laneColor : ANIMAL_BY_ID[r.id].laneColor,
    })),
  };
}

function createSimState(
  progress: PersistedProgress,
  shellState: GameShellState,
): SimState {
  const mode = RACE_MODE_BY_ID[progress.selectedRaceMode];
  const isLomba = Boolean(mode.isLomba);
  const isSolo = Boolean(mode.isSolo) && shellState === 'playing';
  const lombaLapNum = isLomba ? getLombaRunNumber(progress.lombaRuns) : 1;
  const runners = isSolo
    ? createSoloRunners(
        progress.selectedAnimalId,
        progress.soloCycleIndex,
        progress.training,
        mode.screens,
      )
    : createInitialRunners(
        progress.selectedAnimalId,
        Math.random,
        progress.training,
        progress.aiTraining,
        shellState === 'playing' ? progress.totalRacesPlayed : 0,
        shellState === 'playing' ? progress.wins : 0,
      );
  const bossRunner =
    shellState === 'playing' && !isSolo ? runners.find((r) => r.isBoss) : undefined;
  return {
    shellState,
    phase: 'gate_countdown',
    raceNumber: lombaLapNum,
    raceModeId: mode.id,
    isLomba,
    isSolo,
    trackScreens: mode.screens,
    playerId: progress.selectedAnimalId,
    cameraMode: 'leader',
    runners,
    cameraX: 0,
    countdownTimer: COUNTDOWN_SECONDS,
    lastCountdownDigit: 3,
    gateOpenProgress: 0,
    elapsedTime: 0,
    finishingGraceTimer: 0,
    finishCount: 0,
    winnerId: null,
    wasPhotoFinish: false,
    photoFinishTimer: 0,
    photoFlashAlpha: 0,
    finalStretchAnnounced: false,
    lastLeaderId: runners[0].id,
    leadAnnounceCooldown: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    sprintAudioCooldown: 0,
    dustSpawnAccum: 0,
    titleTime: 0,
    broadcast: getGateCountdownMessage(
      lombaLapNum,
      mode.screens,
      mode.name,
      isSolo,
      bossRunner?.id ?? null,
    ),
    sprintHeld: false,
    touchSprintHeld: false,
    skillQueued: false,
    dopingQueued: false,
    resultEmitted: false,
  };
}

export default function App() {
  const [progress, setProgress] = useState<PersistedProgress>(() => {
    const loaded = loadProgress();
    audioEngine.setVolume(loaded.volume);
    audioEngine.setMuted(loaded.muted);
    return loaded;
  });

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initialShell: GameShellState = autostart ? 'playing' : 'title';
  const [shellState, setShellState] = useState<GameShellState>(initialShell);
  const [titleOverlay, setTitleOverlay] = useState<
    'home' | 'settings' | 'none' | 'training' | 'market' | 'race_select'
  >(autostart ? 'none' : 'home');
  const raceSelectReturnRef = useRef<'none' | 'training' | 'market'>('none');
  const [cameraMode, setCameraMode] = useState<CameraMode>('leader');
  const [resultSummary, setResultSummary] = useState<RaceResultSummary | null>(null);

  const simRef = useRef<SimState>(createSimState(progress, initialShell));
  const [hudSnapshot, setHudSnapshot] = useState<RaceSnapshot>(() =>
    buildSnapshot(simRef.current),
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ParticlePool>(new ParticlePool());
  const progressRef = useRef<PersistedProgress>(progress);
  progressRef.current = progress;
  const titleOverlayRef = useRef<
    'home' | 'settings' | 'none' | 'training' | 'market' | 'race_select'
  >(titleOverlay);
  titleOverlayRef.current = titleOverlay;

  // Sync body dataset state and adaptive BGM mode for menus vs racing
  useEffect(() => {
    document.body.dataset.state = shellState;
    simRef.current.shellState = shellState;
    if (shellState === 'title') {
      audioEngine.setMusicMode('menu');
    } else if (shellState === 'playing') {
      audioEngine.setMusicMode('race');
    } else {
      audioEngine.setMusicMode('none');
    }
  }, [shellState]);

  // Global first-gesture audio unlock & automatic pause/resume on tab/app backgrounding
  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
    };
    const onVisibilityChange = () => {
      audioEngine.setPageHidden(document.hidden);
    };

    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      audioEngine.setMusicMode('none');
    };
  }, []);

  const resetRaceSimulation = useCallback(
    (
      playerId: AnimalId,
      raceNum: number,
      targetShell: GameShellState,
      raceModeId?: RaceModeId,
    ) => {
      const resolvedModeId = raceModeId ?? progressRef.current.selectedRaceMode;
      const mode = RACE_MODE_BY_ID[resolvedModeId];
      const isSolo = Boolean(mode.isSolo);
      const runners =
        isSolo && targetShell === 'playing'
          ? createSoloRunners(
              playerId,
              progressRef.current.soloCycleIndex,
              progressRef.current.training,
              mode.screens,
            )
          : createInitialRunners(
              playerId,
              Math.random,
              progressRef.current.training,
              progressRef.current.aiTraining,
              targetShell === 'playing' ? progressRef.current.totalRacesPlayed : 0,
              targetShell === 'playing' ? progressRef.current.wins : 0,
            );
      const bossRunner =
        targetShell === 'playing' && !isSolo ? runners.find((r) => r.isBoss) : undefined;
      const sim = simRef.current;
      sim.shellState = targetShell;
      sim.phase = 'gate_countdown';
      sim.raceNumber = raceNum;
      sim.raceModeId = mode.id;
      sim.isLomba = Boolean(mode.isLomba);
      sim.isSolo = isSolo && targetShell === 'playing';
      sim.trackScreens = mode.screens;
      sim.playerId = playerId;
      sim.runners = runners;
      sim.cameraX = 0;
      sim.countdownTimer = COUNTDOWN_SECONDS;
      sim.lastCountdownDigit = 3;
      sim.gateOpenProgress = 0;
      sim.elapsedTime = 0;
      sim.finishingGraceTimer = 0;
      sim.finishCount = 0;
      sim.winnerId = null;
      sim.wasPhotoFinish = false;
      sim.photoFinishTimer = 0;
      sim.photoFlashAlpha = 0;
      sim.finalStretchAnnounced = false;
      sim.lastLeaderId = runners[0].id;
      sim.leadAnnounceCooldown = 1.6;
      sim.hitstopTimer = 0;
      sim.shakeTrauma = 0;
      sim.sprintAudioCooldown = 0;
      sim.dustSpawnAccum = 0;
      sim.broadcast = getGateCountdownMessage(
        raceNum,
        mode.screens,
        mode.name,
        sim.isSolo,
        bossRunner?.id ?? null,
      );
      sim.sprintHeld = false;
      sim.touchSprintHeld = false;
      sim.skillQueued = false;
      sim.dopingQueued = false;
      sim.resultEmitted = false;
      particlesRef.current.clear();

      setResultSummary(null);
      setHudSnapshot(buildSnapshot(sim));
    },
    [],
  );

  const handleSelectAnimal = useCallback((id: AnimalId) => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setProgress((prev) => {
      const next = { ...prev, selectedAnimalId: id };
      saveProgress(next);
      return next;
    });
    // Live preview P1 badge on the background starting gate track
    const sim = simRef.current;
    sim.playerId = id;
    sim.isSolo = false;
    sim.runners = createInitialRunners(
      id,
      Math.random,
      progressRef.current.training,
      progressRef.current.aiTraining,
    );
    setHudSnapshot(buildSnapshot(sim));
  }, []);

  const handlePlayFromHome = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('none');
  }, []);

  const handleOpenSettings = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('settings');
  }, []);

  const handleCloseSettings = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('home');
  }, []);

  const handleReturnHome = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('home');
  }, []);

  const handleUpdateSettings = useCallback(
    (next: { playerName: string; brightness: number; volume: number }) => {
      const nextMuted = next.volume <= 0;
      audioEngine.setVolume(next.volume);
      audioEngine.setMuted(nextMuted);
      if (!nextMuted) {
        audioEngine.unlock();
      }
      setProgress((prev) => {
        const updated: PersistedProgress = {
          ...prev,
          playerName: next.playerName,
          brightness: next.brightness,
          volume: next.volume,
          muted: nextMuted,
        };
        progressRef.current = updated;
        saveProgress(updated);
        return updated;
      });
    },
    [],
  );

  const handleTestSettingsSound = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playCoinChime();
  }, []);

  const handleOpenTraining = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('training');
  }, []);

  const handleCloseTraining = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('none');
  }, []);

  const handleOpenMarket = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('market');
  }, []);

  const handleCloseMarket = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay('training');
  }, []);

  const handleTrainStat = useCallback(
    (
      animalId: AnimalId,
      stat: TrainingStat,
    ): { ok: boolean; evolvedTo: EvolutionTier | null } => {
      audioEngine.unlock();
      const current = progressRef.current;
      const outcome = applyTrainingUpgrade(
        current.coins,
        current.training,
        animalId,
        stat,
      );
      if (!outcome.ok) return { ok: false, evolvedTo: null };
      const updated: PersistedProgress = {
        ...current,
        coins: outcome.coins,
        training: outcome.training,
      };
      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);
      if (outcome.evolvedTo === 1 || outcome.evolvedTo === 2) {
        audioEngine.playEvolutionFanfare(outcome.evolvedTo);
      } else {
        const nextBar = 1 + (outcome.training[animalId]?.[stat] ?? 0);
        audioEngine.playTrainUpgrade(nextBar);
      }
      return { ok: true, evolvedTo: outcome.evolvedTo };
    },
    [],
  );

  const handleStepAiTraining = useCallback(() => {
    const current = progressRef.current;
    const result = stepAutonomousAiTraining(
      current.aiTraining,
      current.aiCoins,
      current.selectedAnimalId,
      current.training,
      Math.random,
      current.aiDiamonds,
      current.aiDoping,
      Boolean(current.equippedDoping),
    );
    if (result.changed) {
      const updated: PersistedProgress = {
        ...current,
        aiTraining: result.aiTraining,
        aiCoins: result.aiCoins,
        aiDiamonds: result.aiDiamonds,
        aiDoping: result.aiDoping,
      };
      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);
    }
    return result;
  }, []);

  const handleExchangeSpeed = useCallback((animalId: AnimalId): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = exchangeSpeedBarForCoins(
      current.coins,
      current.training,
      animalId,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      coins: outcome.coins,
      bestCoins: Math.max(current.bestCoins, outcome.coins),
      training: outcome.training,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleExchangeStamina = useCallback((animalId: AnimalId): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = exchangeStaminaBarForCoins(
      current.coins,
      current.training,
      animalId,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      coins: outcome.coins,
      bestCoins: Math.max(current.bestCoins, outcome.coins),
      training: outcome.training,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleExchangeBurst = useCallback((animalId: AnimalId): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = exchangeBurstBarForDiamonds(
      current.diamonds,
      current.training,
      animalId,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      diamonds: outcome.diamonds,
      training: outcome.training,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleExchangeDiamonds = useCallback((count: number): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = exchangeCoinsForDiamonds(
      current.coins,
      current.diamonds,
      count,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      coins: outcome.coins,
      diamonds: outcome.diamonds,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleBuyDoping = useCallback((duration: DopingDuration): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = buyDopingWithDiamonds(
      current.diamonds,
      current.dopingInventory,
      duration,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      diamonds: outcome.diamonds,
      dopingInventory: outcome.inventory,
      equippedDoping: duration,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playDopingPowerup();
    return true;
  }, []);

  const handleEquipDoping = useCallback((duration: DopingDuration) => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    const current = progressRef.current;
    if ((current.dopingInventory[duration] ?? 0) <= 0) return;
    const updated: PersistedProgress = {
      ...current,
      equippedDoping: duration,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
  }, []);

  const handleGrantSecretDiamonds = useCallback((amount: number) => {
    audioEngine.unlock();
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) return;
    const current = progressRef.current;
    const updated: PersistedProgress = {
      ...current,
      diamonds: current.diamonds + safeAmount,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playDopingPowerup();
  }, []);

  const handleGrantSecretCoins = useCallback((amount: number) => {
    audioEngine.unlock();
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) return;
    const current = progressRef.current;
    const updated: PersistedProgress = {
      ...current,
      coins: current.coins + safeAmount,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
  }, []);

  const handleBuyBabyAnimal = useCallback((): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = buyBabyAnimal(
      current.coins,
      current.babyAnimalsOwned,
      current.babyAnimalRentals.length,
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      coins: outcome.coins,
      babyAnimalsOwned: outcome.babyAnimalsOwned,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleRentBabyAnimal = useCallback((): { ok: boolean; renterName?: string } => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = rentBabyAnimalToAi(
      current.babyAnimalsOwned,
      current.babyAnimalRentals,
      current.selectedAnimalId,
      Date.now(),
    );
    if (!outcome.ok || !outcome.createdRental) return { ok: false };
    const updated: PersistedProgress = {
      ...current,
      babyAnimalsOwned: outcome.babyAnimalsOwned,
      babyAnimalRentals: outcome.rentals,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playSelectClick();
    return {
      ok: true,
      renterName: ANIMAL_BY_ID[outcome.createdRental.renterAiId].name,
    };
  }, []);

  const handleClaimBabyRental = useCallback((rentalId: string): boolean => {
    audioEngine.unlock();
    const current = progressRef.current;
    const outcome = claimBabyAnimalRental(
      current.coins,
      current.babyAnimalsOwned,
      current.babyAnimalRentals,
      rentalId,
      Date.now(),
    );
    if (!outcome.ok) return false;
    const updated: PersistedProgress = {
      ...current,
      coins: outcome.coins,
      bestCoins: Math.max(current.bestCoins, outcome.coins),
      babyAnimalsOwned: outcome.babyAnimalsOwned,
      babyAnimalRentals: outcome.rentals,
    };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    audioEngine.playCoinChime();
    return true;
  }, []);

  const handleOpenRaceSelect = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const currentOverlay = titleOverlayRef.current;
    raceSelectReturnRef.current =
      currentOverlay === 'training' || currentOverlay === 'market'
        ? currentOverlay
        : 'none';
    setTitleOverlay('race_select');
  }, []);

  const handleCloseRaceSelect = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setTitleOverlay(raceSelectReturnRef.current);
  }, []);

  const handleSelectRaceMode = useCallback((modeId: RaceModeId) => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    const current = progressRef.current;
    const updated: PersistedProgress = { ...current, selectedRaceMode: modeId };
    progressRef.current = updated;
    setProgress(updated);
    saveProgress(updated);
    const mode = RACE_MODE_BY_ID[modeId];
    simRef.current.raceModeId = mode.id;
    simRef.current.isLomba = Boolean(mode.isLomba);
    simRef.current.isSolo = Boolean(mode.isSolo);
    simRef.current.trackScreens = mode.screens;
  }, []);

  const handleLaunchRace = useCallback(
    (modeId?: RaceModeId) => {
      audioEngine.unlock();
      audioEngine.playSelectClick();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const p = progressRef.current;
      const resolvedModeId = modeId ?? p.selectedRaceMode;
      const mode = RACE_MODE_BY_ID[resolvedModeId];
      if (resolvedModeId !== p.selectedRaceMode) {
        const updated: PersistedProgress = { ...p, selectedRaceMode: resolvedModeId };
        progressRef.current = updated;
        setProgress(updated);
        saveProgress(updated);
      }
      const runNum = mode.isLomba ? getLombaRunNumber(p.lombaRuns) : 1;
      setTitleOverlay('none');
      document.body.dataset.state = 'playing';
      resetRaceSimulation(p.selectedAnimalId, runNum, 'playing', resolvedModeId);
      setShellState('playing');
    },
    [resetRaceSimulation],
  );

  const handleNextRace = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const current = progressRef.current;
    const mode = RACE_MODE_BY_ID[current.selectedRaceMode];
    const nextRaceNum = mode.isLomba ? getLombaRunNumber(current.lombaRuns) : 1;
    const nextProg: PersistedProgress = { ...current, raceNumber: nextRaceNum };
    progressRef.current = nextProg;
    setProgress(nextProg);
    saveProgress(nextProg);
    document.body.dataset.state = 'playing';
    resetRaceSimulation(
      nextProg.selectedAnimalId,
      nextRaceNum,
      'playing',
      nextProg.selectedRaceMode,
    );
    setShellState('playing');
  }, [resetRaceSimulation]);

  const handleRestartCurrentRace = useCallback(() => {
    audioEngine.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const p = progressRef.current;
    document.body.dataset.state = 'playing';
    resetRaceSimulation(p.selectedAnimalId, p.raceNumber, 'playing');
    setShellState('playing');
  }, [resetRaceSimulation]);

  const handleReturnTitle = useCallback(() => {
    audioEngine.unlock();
    const p = progressRef.current;
    document.body.dataset.state = 'title';
    resetRaceSimulation(p.selectedAnimalId, p.raceNumber, 'title');
    setShellState('title');
  }, [resetRaceSimulation]);

  const handleTogglePause = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setShellState((prev) => {
      if (prev === 'playing') {
        simRef.current.sprintHeld = false;
        simRef.current.touchSprintHeld = false;
        return 'paused';
      }
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      const nextVolume = !nextMuted && prev.volume <= 0 ? 100 : prev.volume;
      audioEngine.setVolume(nextVolume);
      audioEngine.setMuted(nextMuted);
      if (!nextMuted) {
        audioEngine.unlock();
        audioEngine.playSelectClick();
      }
      const next = { ...prev, muted: nextMuted, volume: nextVolume };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleCamera = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playSelectClick();
    setCameraMode((prev) => {
      const next: CameraMode = prev === 'leader' ? 'player' : 'leader';
      simRef.current.cameraMode = next;
      return next;
    });
  }, []);

  const handleTriggerSkill = useCallback(() => {
    audioEngine.unlock();
    simRef.current.skillQueued = true;
  }, []);

  const handleTriggerDoping = useCallback(() => {
    audioEngine.unlock();
    simRef.current.dopingQueued = true;
  }, []);

  const handleSprintStart = useCallback(() => {
    audioEngine.unlock();
    simRef.current.touchSprintHeld = true;
  }, []);

  const handleSprintEnd = useCallback(() => {
    simRef.current.touchSprintHeld = false;
  }, []);

  // Unified Keyboard Input & Window Blur Hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        if (e.code === 'Escape' && titleOverlayRef.current === 'settings') {
          e.preventDefault();
          setTitleOverlay('home');
        }
        return;
      }

      const state = simRef.current.shellState;

      if (state === 'title') {
        if (titleOverlayRef.current !== 'none') {
          if (e.code === 'Escape') {
            e.preventDefault();
            setTitleOverlay((prev) => {
              if (prev === 'settings') return 'home';
              if (prev === 'market') return 'training';
              if (prev === 'race_select') return raceSelectReturnRef.current;
              if (prev === 'home') return 'home';
              return 'none';
            });
          } else if (titleOverlayRef.current === 'race_select' && e.code === 'Enter') {
            e.preventDefault();
            handleLaunchRace();
          }
          return;
        }
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleOpenRaceSelect();
        }
        return;
      }

      if (state === 'gameover') {
        if (e.code === 'Enter') {
          e.preventDefault();
          handleNextRace();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        handleTogglePause();
        return;
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (state !== 'playing') return;

      if (e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        audioEngine.unlock();
        simRef.current.sprintHeld = true;
      } else if (
        (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') &&
        !e.repeat
      ) {
        e.preventDefault();
        audioEngine.unlock();
        simRef.current.skillQueued = true;
      } else if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        audioEngine.unlock();
        simRef.current.dopingQueued = true;
      } else if (e.code === 'KeyC' && !e.repeat) {
        e.preventDefault();
        handleToggleCamera();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        simRef.current.sprintHeld = false;
      }
    };

    const clearHeld = () => {
      simRef.current.sprintHeld = false;
      simRef.current.touchSprintHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [
    handleLaunchRace,
    handleNextRace,
    handleOpenRaceSelect,
    handleToggleCamera,
    handleToggleMute,
    handleTogglePause,
  ]);

  // Isolated 60fps Canvas Loop + ResizeObserver
  useEffect(() => {
    const mount = canvasMountRef.current;
    const canvas = canvasRef.current;
    if (!mount || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewportW = mount.clientWidth || 800;
    let viewportH = mount.clientHeight || 480;

    const syncCanvasSize = () => {
      const rect = mount.getBoundingClientRect();
      viewportW = Math.max(240, Math.round(rect.width));
      viewportH = Math.max(220, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(viewportW * dpr);
      canvas.height = Math.round(viewportH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsRedraw = true;
    };

    let needsRedraw = true;
    let titleRenderAccum = 0;
    let skipNextRenderFrames = 0;
    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(mount);

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const finalizeRaceResults = (sim: SimState) => {
      if (sim.resultEmitted) return;
      sim.resultEmitted = true;
      sim.phase = 'finished';

      // Assign finish times to any remaining stragglers cleanly
      const sorted = [...sim.runners].sort((a, b) => {
        if (a.finished && b.finished) return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.x - a.x;
      });

      const track = getTrackConfig(sim.trackScreens);
      const standings = sorted.map((r, idx) => {
        const rank = idx + 1;
        const estTime =
          r.finishTime ??
          sim.elapsedTime + Math.max(0.1, (track.finishLineX - r.x) / Math.max(80, r.speed || 120));
        return {
          id: r.id,
          lane: r.lane,
          name: r.isSoloWhite ? SOLO_WHITE_RIVAL.name : ANIMAL_BY_ID[r.id].name,
          isHuman: r.isHuman,
          isSoloWhite: r.isSoloWhite,
          isBoss: r.isBoss,
          rank,
          finishTime: estTime,
          laneColor: r.isSoloWhite ? SOLO_WHITE_RIVAL.laneColor : ANIMAL_BY_ID[r.id].laneColor,
        };
      });

      const playerEntry = standings.find((e) => e.isHuman) ?? standings[0];
      const currentProg = progressRef.current;

      if (sim.isSolo) {
        // Lintasan Solo: exact +250 Koin on Win / +100 Koin on Loss, advance 3W/2L cycle,
        // and leave ZERO play records for the plain white AI opponent!
        const playerWon = playerEntry.rank === 1;
        const coinsEarned = calculateSoloCoinReward(playerWon);
        const newCoins = currentProg.coins + coinsEarned;
        const newBest = Math.max(currentProg.bestCoins, newCoins);
        const nextCycleIndex = advanceSoloCycleIndex(currentProg.soloCycleIndex);

        const updatedProg: PersistedProgress = {
          ...currentProg,
          coins: newCoins,
          bestCoins: newBest,
          soloCycleIndex: nextCycleIndex,
        };
        progressRef.current = updatedProg;
        setProgress(updatedProg);
        saveProgress(updatedProg);

        audioEngine.playFinishFanfare(playerWon);

        const summary: RaceResultSummary = {
          raceNumber: 1,
          totalRaces: 1,
          raceModeId: sim.raceModeId,
          raceModeName: RACE_MODE_BY_ID[sim.raceModeId].name,
          isLomba: false,
          isSolo: true,
          playerId: sim.playerId,
          playerRank: playerEntry.rank,
          playerTime: playerEntry.finishTime,
          wasPhotoFinish: sim.wasPhotoFinish,
          coinsEarned,
          lombaBonusCoins: 0,
          lombaBonusDiamonds: 0,
          totalCoins: newCoins,
          totalDiamonds: currentProg.diamonds,
          bestCoins: newBest,
          cupRanksHistory: [],
          lombaRunsHistory: [],
          completedCup: false,
          awardedTrophy: null,
          awardedAiTrophies: [],
          standings,
        };

        sim.shellState = 'gameover';
        document.body.dataset.state = 'gameover';
        setResultSummary(summary);
        setShellState('gameover');
        setHudSnapshot(buildSnapshot(sim));
        needsRedraw = true;
        return;
      }

      const coinsEarned = calculateCoinReward(playerEntry.rank);

      const lombaOutcome = sim.isLomba
        ? recordLombaRunResult(
            currentProg.lombaRuns,
            currentProg.trophies,
            standings,
            sim.playerId,
          )
        : null;
      const aiRewards = awardAiRaceRewards(
        currentProg.aiCoins,
        currentProg.aiDiamonds,
        standings,
        lombaOutcome?.awardedAiTrophies ?? [],
      );
      const aiPostRace = runPostRaceAiStrategy(
        currentProg.aiTraining,
        aiRewards.aiCoins,
        aiRewards.aiDiamonds,
        currentProg.aiDoping,
        sim.playerId,
        currentProg.training,
        Boolean(currentProg.equippedDoping),
        3,
      );
      const lombaBonusCoins = lombaOutcome?.lombaBonusCoins ?? 0;
      const lombaBonusDiamonds = lombaOutcome?.lombaBonusDiamonds ?? 0;
      const newCoins = currentProg.coins + coinsEarned + lombaBonusCoins;
      const newDiamonds = currentProg.diamonds + lombaBonusDiamonds;
      const newBest = Math.max(currentProg.bestCoins, newCoins);
      const newWins = currentProg.wins + (playerEntry.rank === 1 ? 1 : 0);
      const newTotalRacesPlayed = currentProg.totalRacesPlayed + 1;

      const updatedProg: PersistedProgress = {
        ...currentProg,
        coins: newCoins,
        diamonds: newDiamonds,
        bestCoins: newBest,
        wins: newWins,
        totalRacesPlayed: newTotalRacesPlayed,
        raceNumber: lombaOutcome ? lombaOutcome.nextRunNumber : 1,
        aiTraining: aiPostRace.aiTraining,
        aiCoins: aiPostRace.aiCoins,
        aiDiamonds: aiPostRace.aiDiamonds,
        aiDoping: aiPostRace.aiDoping,
        lombaRuns: lombaOutcome ? lombaOutcome.lombaRuns : currentProg.lombaRuns,
        trophies: lombaOutcome ? lombaOutcome.trophies : currentProg.trophies,
      };
      progressRef.current = updatedProg;
      setProgress(updatedProg);
      saveProgress(updatedProg);

      if (lombaOutcome?.awardedTrophy) {
        audioEngine.playTrophyUnlock();
      } else {
        audioEngine.playFinishFanfare(playerEntry.rank <= 3);
      }

      const summary: RaceResultSummary = {
        raceNumber: sim.raceNumber,
        totalRaces: TOTAL_CUP_RACES,
        raceModeId: sim.raceModeId,
        raceModeName: RACE_MODE_BY_ID[sim.raceModeId].name,
        isLomba: sim.isLomba,
        isSolo: false,
        playerId: sim.playerId,
        playerRank: playerEntry.rank,
        playerTime: playerEntry.finishTime,
        wasPhotoFinish: sim.wasPhotoFinish,
        coinsEarned,
        lombaBonusCoins,
        lombaBonusDiamonds,
        totalCoins: newCoins,
        totalDiamonds: newDiamonds,
        bestCoins: newBest,
        cupRanksHistory: lombaOutcome ? lombaOutcome.seriesPlayerRanks : [],
        lombaRunsHistory: lombaOutcome ? lombaOutcome.seriesRuns : [],
        completedCup: lombaOutcome ? lombaOutcome.completedLomba : false,
        awardedTrophy: lombaOutcome ? lombaOutcome.awardedTrophy : null,
        awardedAiTrophies: lombaOutcome ? lombaOutcome.awardedAiTrophies : [],
        standings,
      };

      sim.shellState = 'gameover';
      document.body.dataset.state = 'gameover';
      setResultSummary(summary);
      setShellState('gameover');
      setHudSnapshot(buildSnapshot(sim));
      needsRedraw = true;
    };

    const tick = (now: number) => {
      const rawDt = Math.min(Math.max((now - lastTs) / 1000, 0), MAX_DELTA_TIME);
      lastTs = now;

      const sim = simRef.current;
      const pool = particlesRef.current;
      let forceHudSync = false;
      let shouldRender = needsRedraw;

      // Always decay camera trauma & flash in real time
      sim.shakeTrauma = Math.max(0, sim.shakeTrauma - rawDt * 2.1);
      sim.photoFlashAlpha = Math.max(0, sim.photoFlashAlpha - rawDt * 2.6);

      if (sim.shellState === 'title') {
        sim.titleTime += rawDt;
        titleRenderAccum += rawDt;
        if (titleRenderAccum >= 0.08) {
          titleRenderAccum = 0;
          sim.cameraX = (Math.sin(sim.titleTime * 0.45) * 0.5 + 0.5) * 95;
          shouldRender = true;
        }
      } else if (sim.shellState === 'playing') {
        shouldRender = true;
        // Real-time hitstop freeze on heavy skill punch
        if (sim.hitstopTimer > 0) {
          sim.hitstopTimer = Math.max(0, sim.hitstopTimer - rawDt);
        } else {
          const timeScale =
            sim.phase === 'photo_finish' ? PHOTO_FINISH_TIME_SCALE : 1;
          const simDt = rawDt * timeScale;

          if (sim.phase === 'gate_countdown') {
            sim.countdownTimer -= rawDt;
            const digit = Math.max(1, Math.ceil(sim.countdownTimer));
            if (digit !== sim.lastCountdownDigit && sim.countdownTimer > 0) {
              sim.lastCountdownDigit = digit;
              audioEngine.playCountdownBeep(false);
              forceHudSync = true;
            }
            if (sim.countdownTimer <= 0) {
              sim.phase = 'racing';
              sim.shakeTrauma = 0.45;
              sim.leadAnnounceCooldown = 2.8;
              audioEngine.playCountdownBeep(true);
              audioEngine.playGateClang();
              const bossRunner = !sim.isSolo ? sim.runners.find((r) => r.isBoss) : undefined;
              sim.broadcast = getRaceStartMessage(
                sim.playerId,
                sim.isSolo,
                bossRunner?.id ?? null,
              );
              forceHudSync = true;
            }
          } else {
            // Animate starting gate swinging open
            if (sim.gateOpenProgress < 1) {
              sim.gateOpenProgress = Math.min(1, sim.gateOpenProgress + rawDt * 4.5);
            }

            sim.elapsedTime += simDt;
            sim.leadAnnounceCooldown = Math.max(0, sim.leadAnnounceCooldown - rawDt);
            sim.sprintAudioCooldown = Math.max(0, sim.sprintAudioCooldown - rawDt);

            // Photo finish timer ticks in real time so replay lasts ~1.65s
            if (sim.phase === 'photo_finish') {
              sim.photoFinishTimer -= rawDt;
              if (sim.photoFinishTimer <= 0) {
                sim.phase = 'finishing';
                if (sim.winnerId) {
                  sim.broadcast = getFinishWinnerMessage(
                    sim.winnerId,
                    sim.playerId,
                    true,
                    sim.isSolo,
                  );
                }
                forceHudSync = true;
              }
            }

            // Determine current leader X for AI decisions
            let leaderX = sim.runners[0].x;
            for (let i = 1; i < sim.runners.length; i++) {
              if (sim.runners[i].x > leaderX) leaderX = sim.runners[i].x;
            }

            // Step all 8 runners
            for (let i = 0; i < sim.runners.length; i++) {
              const r = sim.runners[i];

              // Human input vs AI archetype policy
              let wantsSprint = false;
              if (r.isHuman) {
                wantsSprint = sim.sprintHeld || sim.touchSprintHeld;
                if (sim.dopingQueued) {
                  sim.dopingQueued = false;
                  const curProg = progressRef.current;
                  const dur = curProg.equippedDoping;
                  if (dur && (curProg.dopingInventory[dur] ?? 0) > 0 && activateRunnerDoping(r, dur)) {
                    const consumed = consumeDopingItem(curProg.dopingInventory, dur);
                    if (consumed.ok) {
                      const nextProg: PersistedProgress = {
                        ...curProg,
                        dopingInventory: consumed.inventory,
                        equippedDoping: consumed.nextEquipped,
                      };
                      progressRef.current = nextProg;
                      setProgress(nextProg);
                      saveProgress(nextProg);
                    }
                    sim.hitstopTimer = 0.05;
                    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.65);
                    audioEngine.playDopingPowerup();
                    sim.broadcast = getDopingMessage(r.id, sim.playerId, dur);
                    forceHudSync = true;
                    for (let p = 0; p < 22; p++) {
                      pool.spawn(
                        'sparkle',
                        r.x - 10 + (Math.random() - 0.5) * 40,
                        r.lane - 0.5 + (Math.random() - 0.5) * 0.65,
                        -60 - Math.random() * 90,
                        (Math.random() - 0.5) * 1.6,
                        0.65 + Math.random() * 0.35,
                        5.5 + Math.random() * 4,
                        p % 2 === 0 ? '#38BDF8' : '#FACC15',
                      );
                    }
                  }
                }
                if (sim.skillQueued) {
                  sim.skillQueued = false;
                  if (activateRunnerSkill(r)) {
                    sim.hitstopTimer = 0.045;
                    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.55);
                    audioEngine.playSkillBurst();
                    sim.broadcast = getSkillMessage(r.id, sim.playerId);
                    forceHudSync = true;
                    for (let p = 0; p < 16; p++) {
                      pool.spawn(
                        'sparkle',
                        r.x - 10 + (Math.random() - 0.5) * 35,
                        r.lane - 0.5 + (Math.random() - 0.5) * 0.6,
                        -50 - Math.random() * 80,
                        (Math.random() - 0.5) * 1.4,
                        0.55 + Math.random() * 0.35,
                        5 + Math.random() * 4,
                        p % 2 === 0 ? '#FACC15' : '#FFFFFF',
                      );
                    }
                  }
                }
              } else if (!r.finished && !r.isSoloWhite) {
                r.aiDecisionTimer -= simDt;
                if (r.aiDecisionTimer <= 0) {
                  r.aiDecisionTimer = 0.16 + Math.random() * 0.14;
                  const humanRunner = sim.runners.find((rn) => rn.isHuman);
                  const curAiInv = getAiDopingInventory(progressRef.current.aiDoping, r.id);
                  const decision = evaluateAiDecision(
                    r,
                    leaderX,
                    Math.random,
                    sim.trackScreens,
                    humanRunner,
                    curAiInv,
                  );
                  r.aiWantsSprint = decision.wantSprint;
                  const suppressVisibleDoping =
                    r.isSecretPacer && r.secretTargetOutcome === 'lose';
                  if (
                    !suppressVisibleDoping &&
                    decision.triggerDoping &&
                    activateRunnerDoping(r, decision.triggerDoping)
                  ) {
                    const consumed = consumeDopingItem(curAiInv, decision.triggerDoping);
                    if (consumed.ok) {
                      const curProg = progressRef.current;
                      const nextProg: PersistedProgress = {
                        ...curProg,
                        aiDoping: {
                          ...curProg.aiDoping,
                          [r.id]: consumed.inventory,
                        },
                      };
                      progressRef.current = nextProg;
                      setProgress(nextProg);
                      saveProgress(nextProg);
                    }
                    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.45);
                    audioEngine.playDopingPowerup();
                    sim.broadcast = getDopingMessage(r.id, sim.playerId, decision.triggerDoping);
                    sim.leadAnnounceCooldown = 2.4;
                    forceHudSync = true;
                    for (let p = 0; p < 18; p++) {
                      pool.spawn(
                        'sparkle',
                        r.x - 10 + (Math.random() - 0.5) * 36,
                        r.lane - 0.5 + (Math.random() - 0.5) * 0.6,
                        -55 - Math.random() * 85,
                        (Math.random() - 0.5) * 1.5,
                        0.6 + Math.random() * 0.3,
                        5 + Math.random() * 3.5,
                        p % 2 === 0 ? '#38BDF8' : '#F43F5E',
                      );
                    }
                  } else if (decision.triggerNap) {
                    triggerPowerNap(r);
                    audioEngine.playHappening();
                    sim.broadcast = getPowerNapMessage(r.id, sim.playerId);
                    forceHudSync = true;
                  } else if (decision.triggerSkill && activateRunnerSkill(r)) {
                    audioEngine.playSkillBurst();
                    if (sim.leadAnnounceCooldown <= 0.4) {
                      sim.broadcast = getSkillMessage(r.id, sim.playerId, sim.isSolo);
                      sim.leadAnnounceCooldown = 2.0;
                      forceHudSync = true;
                    }
                    for (let p = 0; p < 10; p++) {
                      pool.spawn(
                        'sparkle',
                        r.x - 10,
                        r.lane - 0.5 + (Math.random() - 0.5) * 0.5,
                        -45 - Math.random() * 60,
                        (Math.random() - 0.5) * 1.2,
                        0.45 + Math.random() * 0.3,
                        4 + Math.random() * 3,
                        '#FACC15',
                      );
                    }
                  }
                }
                wantsSprint = r.aiWantsSprint;
              }

              const humanRef = sim.runners.find((rn) => rn.isHuman);
              const stepRes = stepRunnerPhysics(
                r,
                simDt,
                wantsSprint,
                sim.finishCount + 1,
                sim.elapsedTime,
                Math.random,
                sim.trackScreens,
                humanRef,
              );

              if (r.isHuman && r.isSprinting && sim.sprintAudioCooldown <= 0) {
                sim.sprintAudioCooldown = 0.16;
                audioEngine.playSprintTick();
              }

              if (r.isHuman && stepRes.becameExhausted) {
                audioEngine.playExhaustedSigh();
              }

              if (stepRes.wokeFromNap) {
                audioEngine.playSkillBurst();
                sim.broadcast = getNapWakeMessage(r.id, sim.playerId);
                forceHudSync = true;
              }

              if (stepRes.crossedFinish) {
                const trackCfg = getTrackConfig(sim.trackScreens);
                sim.finishCount += 1;
                // Confetti burst in the half-screen finish paddock!
                const confettiColors = ['#FACC15', '#EC4899', '#38BDF8', '#4ADE80', '#FFFFFF'];
                for (let c = 0; c < 18; c++) {
                  pool.spawn(
                    'confetti',
                    trackCfg.finishLineX + 12 + Math.random() * 60,
                    r.lane - 0.5 + (Math.random() - 0.5) * 0.6,
                    30 + Math.random() * 90,
                    -1.4 + Math.random() * 1.2,
                    1.1 + Math.random() * 0.7,
                    6 + Math.random() * 4,
                    confettiColors[c % confettiColors.length],
                  );
                }

                if (sim.finishCount === 1) {
                  sim.winnerId = r.id;
                  const close = isClosePhotoFinish(sim.runners, sim.trackScreens);
                  if (close) {
                    sim.wasPhotoFinish = true;
                    sim.phase = 'photo_finish';
                    sim.photoFinishTimer = PHOTO_FINISH_DURATION;
                    sim.photoFlashAlpha = 0.85;
                    sim.shakeTrauma = 0.6;
                    audioEngine.playPhotoShutter();
                    const ordered = [...sim.runners].sort((a, b) => b.x - a.x);
                    const runner2 = ordered[1] ?? r;
                    sim.broadcast = getPhotoFinishMessage(
                      r.id,
                      runner2.id,
                      sim.playerId,
                      sim.isSolo,
                    );
                  } else {
                    sim.phase = 'finishing';
                    sim.shakeTrauma = 0.35;
                    sim.broadcast = getFinishWinnerMessage(
                      r.id,
                      sim.playerId,
                      false,
                      sim.isSolo,
                    );
                  }
                  forceHudSync = true;
                }
              }
            }

            // Recompute live rankings & announce lead changes / final screen climax
            const newLeaderId = computeRankings(sim.runners);
            const currentLeader =
              sim.runners.find((r) => r.id === newLeaderId) ?? sim.runners[0];
            const secondRunner =
              sim.runners.find((r) => r.rank === 2) ?? sim.runners[1];
            const activeTrack = getTrackConfig(sim.trackScreens);

            if (sim.phase === 'racing') {
              if (
                activeTrack.screens > 1 &&
                !sim.finalStretchAnnounced &&
                currentLeader.x >= activeTrack.cameraMaxX - 120
              ) {
                sim.finalStretchAnnounced = true;
                sim.broadcast = getFinalStretchMessage(
                  newLeaderId,
                  sim.playerId,
                  sim.trackScreens,
                  sim.isSolo,
                );
                sim.leadAnnounceCooldown = 2.4;
                forceHudSync = true;
              } else if (
                newLeaderId !== sim.lastLeaderId &&
                sim.leadAnnounceCooldown <= 0
              ) {
                sim.broadcast = getLeadChangeMessage(
                  newLeaderId,
                  secondRunner.id,
                  sim.playerId,
                  computeRemainingMeters(currentLeader.x, sim.trackScreens),
                  sim.trackScreens,
                  sim.isSolo,
                );
                sim.leadAnnounceCooldown = 2.6;
                forceHudSync = true;
              }
            }
            sim.lastLeaderId = newLeaderId;

            // Spawn subtle dust, zzz, sweat particles
            sim.dustSpawnAccum += simDt;
            if (sim.dustSpawnAccum >= 0.085) {
              sim.dustSpawnAccum = 0;
              for (let i = 0; i < sim.runners.length; i++) {
                const r = sim.runners[i];
                if (r.effect === 'power_nap') {
                  pool.spawn(
                    'zzz',
                    r.x + 12,
                    r.lane - 0.75,
                    12,
                    -0.7,
                    0.85,
                    12,
                    '#E9D5FF',
                  );
                } else if (r.effect === 'exhausted') {
                  pool.spawn(
                    'sweat',
                    r.x + 8,
                    r.lane - 0.7,
                    -10,
                    0.6,
                    0.45,
                    4.5,
                    '#38BDF8',
                  );
                } else if (
                  !r.finished &&
                  (r.isSprinting ||
                    r.effect === 'skill_boost' ||
                    r.effect === 'doping_boost')
                ) {
                  pool.spawn(
                    'dust',
                    r.x - 16,
                    r.lane - 0.28 + (Math.random() - 0.5) * 0.18,
                    -30 - Math.random() * 25,
                    -0.15 + Math.random() * 0.3,
                    0.38,
                    4.2 + Math.random() * 2.5,
                    r.effect === 'doping_boost'
                      ? 'rgba(56, 189, 248, 0.8)'
                      : r.effect === 'skill_boost'
                        ? 'rgba(250, 204, 21, 0.7)'
                        : 'rgba(255, 255, 255, 0.55)',
                  );
                }
              }
            }

            // Smooth camera follow clamped cleanly to [0, track.cameraMaxX]
            const effectiveCamMode =
              sim.phase === 'finishing' || sim.phase === 'photo_finish'
                ? 'leader'
                : sim.cameraMode;
            const targetCamX = computeTargetCameraX(
              sim.runners,
              effectiveCamMode,
              sim.playerId,
              sim.trackScreens,
            );
            sim.cameraX += (targetCamX - sim.cameraX) * Math.min(1, rawDt * 6.5);

            // In 'finishing' phase, let animals settle into the final screen's half-screen finish space
            if (sim.phase === 'finishing') {
              sim.finishingGraceTimer += rawDt;
              const allFinished = sim.finishCount >= sim.runners.length;
              if ((allFinished && sim.finishingGraceTimer >= 1.15) || sim.finishingGraceTimer >= 3.4) {
                finalizeRaceResults(sim);
              }
            }
          }
        }
        pool.update(rawDt);
      }

      // Render Canvas2D frame with adaptive pacing on slow software renderers
      if (shouldRender) {
        if (skipNextRenderFrames > 0) {
          skipNextRenderFrames -= 1;
        } else {
          needsRedraw = false;
          const drawStart = performance.now();
          renderRaceCanvas({
            ctx,
            width: viewportW,
            height: viewportH,
            cameraX: sim.cameraX,
            runners: sim.runners,
            particles: pool,
            phase: sim.phase,
            countdownValue:
              sim.phase === 'gate_countdown'
                ? Math.max(1, Math.ceil(sim.countdownTimer))
                : 0,
            gateOpenProgress: sim.gateOpenProgress,
            time: now / 1000,
            shakeTrauma: sim.shakeTrauma,
            photoFlashAlpha: sim.photoFlashAlpha,
            isTitleMode: sim.shellState === 'title',
            trackScreens: sim.trackScreens,
            isLomba: sim.isLomba,
            isSolo: sim.isSolo,
            lombaLapNumber: sim.raceNumber,
          });
          const drawElapsed = performance.now() - drawStart;
          if (drawElapsed > 14) {
            skipNextRenderFrames = 1;
          }
        }
      }

      // Throttled React HUD sync (~12Hz or immediately on discrete events)
      hudSyncAccum += rawDt;
      if (forceHudSync || (sim.shellState === 'playing' && hudSyncAccum >= 0.085)) {
        hudSyncAccum = 0;
        setHudSnapshot(buildSnapshot(sim));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const showGameplayHud = shellState !== 'title';

  return (
    <main
      data-brightness={progress.brightness}
      style={{
        filter:
          progress.brightness !== 100
            ? `brightness(${progress.brightness / 100})`
            : undefined,
      }}
      className="w-full h-full flex flex-col bg-[#18151E] overflow-hidden"
    >
      {/* Top Status Strip & Live Broadcast Booth (hidden on Title Screen per Game Shell craft) */}
      {showGameplayHud && (
        <RaceTopBar
          raceNumber={hudSnapshot.raceNumber}
          totalRaces={hudSnapshot.totalRaces}
          raceModeName={hudSnapshot.raceModeName}
          isLomba={hudSnapshot.isLomba}
          isSolo={hudSnapshot.isSolo}
          coins={progress.coins}
          bestCoins={progress.bestCoins}
          muted={progress.muted}
          onToggleMute={handleToggleMute}
          onPause={handleTogglePause}
        />
      )}

      {showGameplayHud && hudSnapshot.isLomba && (
        <LombaTopScoreboard
          lombaRuns={progress.lombaRuns}
          currentLap={hudSnapshot.raceNumber}
        />
      )}

      {showGameplayHud && <BroadcastBooth broadcast={hudSnapshot.broadcast} />}

      {/* Isolated 8-Lane 5-Screen Grass Turf Canvas Viewport */}
      <div
        ref={canvasMountRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden touch-none"
        onPointerDown={() => {
          if (shellState === 'playing') {
            handleSprintStart();
          }
        }}
        onPointerUp={handleSprintEnd}
        onPointerLeave={handleSprintEnd}
        onPointerCancel={handleSprintEnd}
      >
        <canvas
          ref={canvasRef}
          data-testid="race-canvas"
          aria-label="Lintasan Balapan 8 Hewan 5 Layar"
          className="block w-full h-full"
        />
      </div>

      {/* Bottom P1 Human Control Dock + 5-Screen Course Minimap */}
      {showGameplayHud && (
        <RaceControlDock
          snapshot={hudSnapshot}
          cameraMode={cameraMode}
          equippedDoping={progress.equippedDoping}
          equippedDopingCount={
            progress.equippedDoping
              ? (progress.dopingInventory[progress.equippedDoping] ?? 0)
              : 0
          }
          onSprintStart={handleSprintStart}
          onSprintEnd={handleSprintEnd}
          onTriggerSkill={handleTriggerSkill}
          onTriggerDoping={handleTriggerDoping}
          onToggleCamera={handleToggleCamera}
        />
      )}

      {/* Home Screen (Cartoon Marathon Stadium: PLAY, SETTINGS, EXIT) */}
      {shellState === 'title' && titleOverlay === 'home' && (
        <HomeScreen
          playerName={progress.playerName}
          coins={progress.coins}
          onPlay={handlePlayFromHome}
          onOpenSettings={handleOpenSettings}
        />
      )}

      {/* Settings Screen (Nama Pemain, Kecerahan Layar, Volume Suara) */}
      {shellState === 'title' && titleOverlay === 'settings' && (
        <SettingsScreen
          playerName={progress.playerName}
          brightness={progress.brightness}
          volume={progress.volume}
          coins={progress.coins}
          onUpdateSettings={handleUpdateSettings}
          onTestSound={handleTestSettingsSound}
          onBack={handleCloseSettings}
        />
      )}

      {/* Title Screen & P1 Selection Overlay */}
      {shellState === 'title' && titleOverlay === 'none' && (
        <TitleScreen
          playerName={progress.playerName}
          selectedAnimalId={progress.selectedAnimalId}
          coins={progress.coins}
          bestCoins={progress.bestCoins}
          diamonds={progress.diamonds}
          wins={progress.wins}
          training={progress.training}
          aiTraining={progress.aiTraining}
          onSelectAnimal={handleSelectAnimal}
          onStartRace={handleOpenRaceSelect}
          onOpenTraining={handleOpenTraining}
          onReturnHome={handleReturnHome}
        />
      )}

      {/* Animal Training Screen (Left = Human, Swipe Left / Right = AI Auto Training) */}
      {shellState === 'title' && titleOverlay === 'training' && (
        <TrainingScreen
          selectedAnimalId={progress.selectedAnimalId}
          coins={progress.coins}
          diamonds={progress.diamonds}
          training={progress.training}
          aiTraining={progress.aiTraining}
          aiCoins={progress.aiCoins}
          aiDiamonds={progress.aiDiamonds}
          aiDoping={progress.aiDoping}
          equippedDoping={progress.equippedDoping}
          onTrain={handleTrainStat}
          onStepAiTraining={handleStepAiTraining}
          onOpenMarket={handleOpenMarket}
          onBack={handleCloseTraining}
          onStartRace={handleOpenRaceSelect}
        />
      )}

      {/* Market Screen (Baby Animal Rental, Bar Exchange, Coin -> Diamond, Doping 1-5s) */}
      {shellState === 'title' && titleOverlay === 'market' && (
        <MarketScreen
          selectedAnimalId={progress.selectedAnimalId}
          coins={progress.coins}
          diamonds={progress.diamonds}
          training={progress.training}
          dopingInventory={progress.dopingInventory}
          equippedDoping={progress.equippedDoping}
          babyAnimalsOwned={progress.babyAnimalsOwned}
          babyAnimalRentals={progress.babyAnimalRentals}
          onExchangeSpeed={handleExchangeSpeed}
          onExchangeStamina={handleExchangeStamina}
          onExchangeBurst={handleExchangeBurst}
          onExchangeDiamonds={handleExchangeDiamonds}
          onBuyDoping={handleBuyDoping}
          onEquipDoping={handleEquipDoping}
          onBuyBabyAnimal={handleBuyBabyAnimal}
          onRentBabyAnimal={handleRentBabyAnimal}
          onClaimBabyRental={handleClaimBabyRental}
          onGrantSecretDiamonds={handleGrantSecretDiamonds}
          onGrantSecretCoins={handleGrantSecretCoins}
          onBack={handleCloseMarket}
          onStartRace={handleOpenRaceSelect}
        />
      )}

      {/* Race Distance Selection Screen (Lintasan | Tab Lomba | Koleksi Piala) */}
      {shellState === 'title' && titleOverlay === 'race_select' && (
        <RaceSelectScreen
          selectedAnimalId={progress.selectedAnimalId}
          selectedRaceMode={progress.selectedRaceMode}
          coins={progress.coins}
          lombaRuns={progress.lombaRuns}
          trophies={progress.trophies}
          onSelectMode={handleSelectRaceMode}
          onLaunchRace={handleLaunchRace}
          onBack={handleCloseRaceSelect}
        />
      )}

      {/* Pause Modal */}
      {shellState === 'paused' && (
        <PauseModal
          onResume={handleTogglePause}
          onRestart={handleRestartCurrentRace}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Official Race Results / Podium Modal */}
      {shellState === 'gameover' && resultSummary && (
        <ResultModal
          summary={resultSummary}
          onNextRace={handleNextRace}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
