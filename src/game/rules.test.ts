import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateRunnerDoping,
  activateRunnerSkill,
  advanceSoloCycleIndex,
  applyTrainingUpgrade,
  awardAiRaceCoins,
  awardAiRaceRewards,
  BABY_ANIMAL_PRICE,
  BABY_RENTAL_DURATION_MS,
  BABY_RENTAL_PAYOUT_COINS,
  BOSS_SIZE_MULTIPLIER,
  BOSS_SPEED_MULTIPLIER,
  BOSS_UNLOCK_RACES,
  BURST_BAR_DIAMOND_VALUE,
  buyBabyAnimal,
  buyDopingWithDiamonds,
  calculateCoinReward,
  calculateSoloCoinReward,
  claimBabyAnimalRental,
  COINS_PER_DIAMOND,
  computeFinishRestX,
  computeRankings,
  computeRemainingMeters,
  computeTargetCameraX,
  consumeDopingItem,
  countTotalDoping,
  createEmptyDopingInventory,
  createInitialRunners,
  createSoloRunners,
  determineCupTrophyRank,
  DOPING_CATALOG,
  DOPING_SPEED_MULTIPLIER,
  evaluateAiDecision,
  exchangeBurstBarForDiamonds,
  exchangeCoinsForDiamonds,
  exchangeDiamondsForCoins,
  exchangeSpeedBarForCoins,
  exchangeStaminaBarForCoins,
  formatRentalRemaining,
  getAiCoins,
  getAiDiamonds,
  getAiDopingInventory,
  getAnimalTraining,
  getBabyRentalStatus,
  getCupRaceNumber,
  getEffectiveAnimalStats,
  getEvolutionTier,
  getFinishZoneMetrics,
  getLombaRunNumber,
  getLombaTrophyReward,
  getMatchTargetOutcome,
  getSoloExpectedOutcome,
  getStatBarSlotStyle,
  getTrainingCost,
  isClosePhotoFinish,
  LOMBA_TROPHY_REWARDS,
  MAX_BABY_ANIMALS,
  MAX_EVOLUTION_TIER,
  MAX_SPEED_AT_9_BARS,
  MAX_TRAINING_LEVEL,
  RACE_DISTANCE,
  recordCupRaceResult,
  recordLombaRunResult,
  rentBabyAnimalToAi,
  resetTrophiesAndLomba,
  runPostRaceAiStrategy,
  shouldSpawnBoss,
  SPEED_BAR_COIN_VALUE,
  STAMINA_BAR_COIN_VALUE,
  stepAutonomousAiTraining,
  stepRunnerPhysics,
  summarizeLombaLeaders,
  TARGET_WIN_RATE,
  TRAINING_COSTS,
  triggerPowerNap,
} from './rules';
import { ANIMAL_BY_ID, ANIMALS, SOLO_WHITE_RIVAL } from './animals';
import {
  createDefaultProgress,
  DEFAULT_BRIGHTNESS,
  DEFAULT_PLAYER_NAME,
  DEFAULT_VOLUME,
  LEGACY_STORAGE_KEYS,
  loadProgress,
  resetProgress,
  sanitizeBrightness,
  sanitizePlayerName,
  sanitizeVolume,
  saveProgress,
  STORAGE_KEY,
} from './storage';
import {
  CAMERA_MAX_X,
  CAMERA_VIEW_WIDTH,
  FINISH_LINE_X,
  FINISH_RUNOFF_WIDTH,
  getTrackConfig,
  LOMBA_RACE_MODE,
  RACE_MODES,
  REGULAR_RACE_MODES,
  SCREEN_WORLD_WIDTH,
  SOLO_LOSE_COINS,
  SOLO_RACE_MODE,
  SOLO_WIN_COINS,
  START_LINE_X,
  TRACK_SCREENS,
  WORLD_LENGTH,
} from './constants';

test('track geometry is exactly 5x screen width with 0.5x screen finish run-off on screen 5', () => {
  const metrics = getFinishZoneMetrics();
  assert.equal(TRACK_SCREENS, 5);
  assert.equal(metrics.totalWorldLength, 5 * SCREEN_WORLD_WIDTH);
  assert.equal(metrics.finishLineX, 4.5 * SCREEN_WORLD_WIDTH);
  assert.equal(metrics.finishRunoffWidth, 0.5 * SCREEN_WORLD_WIDTH);
  assert.equal(metrics.cameraMaxX, 4 * SCREEN_WORLD_WIDTH);
  // On screen 5 (4000..5000), finish line sits at exact 50%, leaving 50% run-off space on the right
  assert.equal(metrics.finishScreenRatio, 0.5);
  assert.equal(metrics.runoffScreenRatio, 0.5);
});

test('initial runners have exactly 1 human (Player 1) and 7 AI competitors across 8 lanes', () => {
  const runners = createInitialRunners('rabbit', () => 0.5);
  assert.equal(runners.length, 8);
  const humans = runners.filter((r) => r.isHuman);
  const ais = runners.filter((r) => !r.isHuman);
  assert.equal(humans.length, 1);
  assert.equal(ais.length, 7);
  assert.equal(humans[0].id, 'rabbit');
  assert.deepEqual(
    runners.map((r) => r.lane),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  for (const r of runners) {
    assert.equal(r.x, START_LINE_X);
  }
});

test('finish rest positions keep all 8 arriving animals inside screen 5 half-screen finish space', () => {
  for (let order = 1; order <= 8; order++) {
    const restX = computeFinishRestX(order);
    assert.ok(
      restX > FINISH_LINE_X,
      `Order ${order} restX ${restX} must be past finish line ${FINISH_LINE_X}`,
    );
    assert.ok(
      restX < WORLD_LENGTH,
      `Order ${order} restX ${restX} must remain inside Screen 5 (${WORLD_LENGTH})`,
    );
  }
  // 1st place glides further into the finish space than 8th place
  assert.ok(computeFinishRestX(1) > computeFinishRestX(8));
});

test('camera clamps between 0 and Screen 5 start (4000) so half-screen finish area stays framed', () => {
  const runners = createInitialRunners('dog', () => 0.5);
  assert.equal(computeTargetCameraX(runners, 'leader', 'dog'), 0);

  runners[0].x = FINISH_LINE_X + 250; // Inside finish run-off zone
  const camAtFinish = computeTargetCameraX(runners, 'leader', 'dog');
  assert.equal(camAtFinish, CAMERA_MAX_X);
  assert.equal(camAtFinish + CAMERA_VIEW_WIDTH, WORLD_LENGTH);
  assert.equal(FINISH_LINE_X - camAtFinish, FINISH_RUNOFF_WIDTH);
});

test('sprinting drains stamina, exhaustion slows runner, and skill restores stamina & boosts speed', () => {
  const runners = createInitialRunners('dog', () => 0.5);
  const dog = runners[0];
  const initialStamina = dog.stamina;

  // Step while sprinting for 1 second at 1/9 bar (50 m/d base + 16 m/d burst)
  for (let i = 0; i < 20; i++) {
    stepRunnerPhysics(dog, 0.05, true, 1, i * 0.05, () => 0.5);
  }
  assert.ok(dog.stamina < initialStamina, 'Sprinting must drain stamina');
  assert.ok(dog.x > START_LINE_X + 35, '1-bar sprinting runner should advance steadily');
  assert.ok(dog.x < START_LINE_X + 85, '1-bar dog must stay slow (~11% speed) and not zoom');

  // Activate skill when fully charged
  dog.skillCharge = 100;
  const staminaBeforeSkill = dog.stamina;
  const activated = activateRunnerSkill(dog);
  assert.equal(activated, true);
  assert.equal(dog.effect, 'skill_boost');
  assert.equal(dog.skillCharge, 0);
  assert.ok(dog.stamina > staminaBeforeSkill, 'Skill should restore stamina');
});

test('crossing finish line transitions runner into finished state and glides into finish run-off zone', () => {
  const runners = createInitialRunners('ostrich', () => 0.5);
  const ostrich = runners[5];
  ostrich.x = FINISH_LINE_X - 4;
  ostrich.speed = 180;

  const res = stepRunnerPhysics(ostrich, 0.05, false, 1, 24.5, () => 0.5);
  assert.equal(res.crossedFinish, true);
  assert.equal(ostrich.finished, true);
  assert.equal(ostrich.finishOrder, 1);
  assert.ok(ostrich.targetRestX !== null && ostrich.targetRestX > FINISH_LINE_X);

  // Subsequent ticks glide ostrich into its finish paddock spot without exceeding WORLD_LENGTH
  for (let i = 0; i < 120; i++) {
    stepRunnerPhysics(ostrich, 0.05, false, 2, 24.5 + i * 0.05, () => 0.5);
  }
  assert.ok(ostrich.x > FINISH_LINE_X + 80);
  assert.ok(ostrich.x < WORLD_LENGTH);
});

test('photo finish triggers only when top two runners are within gap threshold at finish line', () => {
  const runners = createInitialRunners('rabbit', () => 0.5);
  runners[2].x = FINISH_LINE_X + 4;
  runners[6].x = FINISH_LINE_X - 25;
  assert.equal(isClosePhotoFinish(runners), true);

  runners[6].x = FINISH_LINE_X - 180;
  assert.equal(isClosePhotoFinish(runners), false);
});

test('AI archetypes behave differently across race stages (front_runner vs closer)', () => {
  const runners = createInitialRunners('dog', () => 0.5);
  const ostrich = runners.find((r) => r.id === 'ostrich')!; // front_runner
  const turtle = runners.find((r) => r.id === 'turtle')!; // closer

  // Early race (20% progress)
  ostrich.x = START_LINE_X + 800;
  turtle.x = START_LINE_X + 800;
  const ostrichEarly = evaluateAiDecision(ostrich, ostrich.x, () => 0.2);
  const turtleEarly = evaluateAiDecision(turtle, ostrich.x, () => 0.2);
  assert.equal(ostrichEarly.wantSprint, true);
  assert.equal(turtleEarly.wantSprint, false);

  // Late race (80% progress)
  turtle.x = START_LINE_X + 3500;
  turtle.skillCharge = 100;
  const turtleLate = evaluateAiDecision(turtle, turtle.x + 20, () => 0.2);
  assert.equal(turtleLate.wantSprint, true);
  assert.equal(turtleLate.triggerSkill, true);
});

test('power nap restores stamina and wakes up into a boost', () => {
  const runners = createInitialRunners('dog', () => 0.5);
  const cat = runners.find((r) => r.id === 'cat')!;
  cat.stamina = 30;
  triggerPowerNap(cat);
  assert.equal(cat.effect, 'power_nap');

  let woke = false;
  for (let i = 0; i < 40; i++) {
    const out = stepRunnerPhysics(cat, 0.05, false, 1, 10 + i * 0.05, () => 0.5);
    if (out.wokeFromNap) woke = true;
  }
  assert.equal(woke, true);
  assert.ok(
    cat.stamina > 30 && cat.stamina >= cat.staminaMax * 0.95,
    'Power nap must recharge stamina near full',
  );
  assert.equal(cat.effect, 'skill_boost');
});

test('rankings, remaining meters, and coin payouts compute deterministically', () => {
  const runners = createInitialRunners('penguin', () => 0.5);
  runners[6].x = 3200; // penguin
  runners[2].x = 3500; // rabbit
  const leader = computeRankings(runners);
  assert.equal(leader, 'rabbit');
  assert.equal(runners[2].rank, 1);
  assert.equal(runners[6].rank, 2);
  assert.equal(computeRemainingMeters(3500), 1000);
  assert.equal(computeRemainingMeters(4700), 0);
  assert.equal(calculateCoinReward(1), 500);
  assert.equal(calculateCoinReward(8), 10);
});

test('all 8 animals start at 1 bar and follow exact 500..4500 upgrade pricing through bar 9', () => {
  assert.equal(ANIMALS.length, 8);
  assert.equal(MAX_TRAINING_LEVEL, 8);
  assert.deepEqual(
    [...TRAINING_COSTS],
    [500, 1500, 2000, 2500, 3000, 3500, 4000, 4500],
  );
  for (const animal of ANIMALS) {
    assert.equal(animal.stats.speed, 1, `${animal.id} speed must start at 1 bar`);
    assert.equal(animal.stats.stamina, 1, `${animal.id} stamina must start at 1 bar`);
    assert.equal(animal.stats.burst, 1, `${animal.id} burst must start at 1 bar`);
  }

  const cost0 = getTrainingCost(0);
  assert.equal(cost0, 500); // Bar 2
  assert.equal(getTrainingCost(1), 1500); // Bar 3
  assert.equal(getTrainingCost(2), 2000); // Bar 4
  assert.equal(getTrainingCost(3), 2500); // Bar 5
  assert.equal(getTrainingCost(4), 3000); // Bar 6
  assert.equal(getTrainingCost(5), 3500); // Bar 7
  assert.equal(getTrainingCost(6), 4000); // Bar 8
  assert.equal(getTrainingCost(7), 4500); // Bar 9
  assert.equal(getTrainingCost(MAX_TRAINING_LEVEL), null);

  // Insufficient coins rejected cleanly
  const failRes = applyTrainingUpgrade(400, {}, 'ostrich', 'speed');
  assert.equal(failRes.ok, false);
  assert.equal(failRes.coins, 400);

  // Train speed, stamina, and burst to bar 2 (500 coins each)
  const r1 = applyTrainingUpgrade(2000, {}, 'ostrich', 'speed');
  assert.equal(r1.ok, true);
  assert.equal(r1.coins, 1500);
  const r2 = applyTrainingUpgrade(r1.coins, r1.training, 'ostrich', 'stamina');
  assert.equal(r2.coins, 1000);
  const r3 = applyTrainingUpgrade(r2.coins, r2.training, 'ostrich', 'burst');
  assert.equal(r3.ok, true);
  assert.equal(r3.coins, 500);

  const trained = getAnimalTraining(r3.training, 'ostrich');
  assert.deepEqual(trained, { speed: 1, stamina: 1, burst: 1 });

  // Upgrade speed all the way to max (8 upgrades -> 9/9 bars) and verify 9th upgrade is rejected
  let coins = 50000;
  let trainingMap = {};
  for (let i = 0; i < MAX_TRAINING_LEVEL; i++) {
    const step = applyTrainingUpgrade(coins, trainingMap, 'dog', 'speed');
    assert.equal(step.ok, true);
    assert.equal(step.cost, TRAINING_COSTS[i]);
    coins = step.coins;
    trainingMap = step.training;
  }
  assert.equal(getAnimalTraining(trainingMap, 'dog').speed, MAX_TRAINING_LEVEL);
  const overMax = applyTrainingUpgrade(coins, trainingMap, 'dog', 'speed');
  assert.equal(overMax.ok, false);

  // Verify real race physics bonus applies to P1 runner
  const baseEff = getEffectiveAnimalStats(ANIMAL_BY_ID.ostrich, { speed: 0, stamina: 0, burst: 0 });
  const upgradedEff = getEffectiveAnimalStats(ANIMAL_BY_ID.ostrich, trained);
  assert.ok(upgradedEff.baseSpeed > baseEff.baseSpeed);
  assert.ok(upgradedEff.staminaMax > baseEff.staminaMax);
  assert.ok(upgradedEff.sprintBonus > baseEff.sprintBonus);

  const runners = createInitialRunners('ostrich', () => 0.5, r3.training);
  const p1 = runners.find((r) => r.isHuman)!;
  assert.equal(p1.staminaMax, upgradedEff.staminaMax);
});

test('speed scales strictly by bar/9 x 100%: 1 bar = 1/9 (11%), 9 bar = 100%, and higher bars outrun 1-bar dog', () => {
  // Exact linear ratio for bars 1..9
  for (let level = 0; level <= MAX_TRAINING_LEVEL; level++) {
    const bars = level + 1;
    const eff = getEffectiveAnimalStats(ANIMAL_BY_ID.dog, {
      speed: level,
      stamina: 0,
      burst: 0,
    });
    assert.equal(eff.speedBars, bars);
    assert.equal(eff.speedPercent, Math.round((bars / 9) * 100));
    assert.ok(
      Math.abs(eff.baseSpeed - (bars / 9) * MAX_SPEED_AT_9_BARS) < 1e-6,
      `Bar ${bars} baseSpeed must equal (${bars}/9) * ${MAX_SPEED_AT_9_BARS}`,
    );
  }

  // Simulate 5 seconds: 1-bar Dog (AI) vs 3-bar Rabbit (P1) vs 9-bar Rabbit (P1)
  // Give Rabbit 9/9 stamina here to isolate pure speed scaling from 1-bar stamina exhaustion at ~480m
  const race3 = createInitialRunners('rabbit', () => 0.5, {
    rabbit: { speed: 2, stamina: 8, burst: 0 }, // 3/9 speed (33%), 9/9 stamina
  });
  const dog1 = race3.find((r) => r.id === 'dog')!; // 1/9 bar (11%)
  const rabbit3 = race3.find((r) => r.id === 'rabbit')!; // 3/9 bars (33%)

  for (let i = 0; i < 100; i++) {
    stepRunnerPhysics(dog1, 0.05, false, 1, i * 0.05, () => 0.5);
    stepRunnerPhysics(rabbit3, 0.05, false, 1, i * 0.05, () => 0.5);
  }
  const dogDist = dog1.x - START_LINE_X;
  const rabbit3Dist = rabbit3.x - START_LINE_X;
  assert.ok(
    rabbit3Dist > dogDist * 2.5,
    `3-bar runner (${rabbit3Dist.toFixed(1)}) must be ~3x ahead of 1-bar dog (${dogDist.toFixed(1)})`,
  );

  // 9-bar runner hits 100% speed (~450 m/s) and is ~9x faster than 1-bar dog
  const race9 = createInitialRunners('rabbit', () => 0.5, {
    rabbit: { speed: 8, stamina: 8, burst: 0 }, // 9/9 speed (100%), 9/9 stamina
  });
  const dog9Race = race9.find((r) => r.id === 'dog')!;
  const rabbit9 = race9.find((r) => r.id === 'rabbit')!;
  for (let i = 0; i < 100; i++) {
    stepRunnerPhysics(dog9Race, 0.05, false, 1, i * 0.05, () => 0.5);
    stepRunnerPhysics(rabbit9, 0.05, false, 1, i * 0.05, () => 0.5);
  }
  const rabbit9Dist = rabbit9.x - START_LINE_X;
  assert.ok(
    rabbit9Dist > (dog9Race.x - START_LINE_X) * 7.5,
    `9-bar runner (${rabbit9Dist.toFixed(1)}) must massively outpace 1-bar dog (${(dog9Race.x - START_LINE_X).toFixed(1)})`,
  );
});

test('stamina follows exact bar/9 x 100% law: 9/9 never gets loyo to finish, while 1/9 fatigues, slows down, and stops', () => {
  // Exact endurance distance formula for bars 1..9
  for (let level = 0; level <= MAX_TRAINING_LEVEL; level++) {
    const bars = level + 1;
    const eff = getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, {
      speed: 0,
      stamina: level,
      burst: 0,
    });
    assert.equal(eff.staminaBars, bars);
    assert.equal(eff.staminaPercent, Math.round((bars / 9) * 100));
    assert.ok(Math.abs(eff.enduranceDistance - (bars / 9) * RACE_DISTANCE) < 1e-6);
    assert.equal(eff.neverExhausts, bars === 9);
  }

  // 9/9 stamina runner runs all the way to finish (even while sprinting!) without ever getting loyo
  const raceMaxStamina = createInitialRunners('rabbit', () => 0.5, {
    rabbit: { speed: 8, stamina: 8, burst: 0 }, // 9/9 speed, 9/9 stamina
  });
  const ironRabbit = raceMaxStamina.find((r) => r.id === 'rabbit')!;
  let everExhausted = false;
  let tick = 0;
  while (!ironRabbit.finished && tick < 600) {
    const out = stepRunnerPhysics(ironRabbit, 0.05, true, 1, tick * 0.05, () => 0.5);
    if (out.becameExhausted || ironRabbit.effect === 'exhausted') {
      everExhausted = true;
    }
    tick++;
  }
  assert.equal(ironRabbit.finished, true, '9/9 stamina runner must reach finish line');
  assert.equal(everExhausted, false, '9/9 stamina runner must NEVER become loyo/exhausted');

  // 1/9 stamina runner fatigues around 1/9 of the track (~480m), stops, and recovers full stamina in 2 seconds
  const raceLowStamina = createInitialRunners('dog', () => 0.5, {
    dog: { speed: 4, stamina: 0, burst: 0 }, // 5/9 speed, 1/9 stamina
  });
  const tiredDog = raceLowStamina.find((r) => r.id === 'dog')!;
  let triggeredLoyo = false;
  let loyoStartTick = -1;
  let recoveredTick = -1;
  let staminaOnRecovery = 0;
  let minSpeedWhileLoyo = Infinity;
  let loyoDistance = 0;
  let xOnRecovery = 0;
  for (let i = 0; i < 200; i++) {
    const wasExhausted = tiredDog.effect === 'exhausted';
    const out = stepRunnerPhysics(tiredDog, 0.05, false, 1, i * 0.05, () => 0.5);
    if (out.becameExhausted && !triggeredLoyo) {
      triggeredLoyo = true;
      loyoStartTick = i;
      loyoDistance = tiredDog.x - START_LINE_X;
    }
    if (tiredDog.effect === 'exhausted') {
      minSpeedWhileLoyo = Math.min(minSpeedWhileLoyo, tiredDog.speed);
    }
    if (wasExhausted && tiredDog.effect === 'none' && recoveredTick === -1) {
      recoveredTick = i;
      staminaOnRecovery = tiredDog.stamina;
      xOnRecovery = tiredDog.x;
    }
  }
  assert.equal(triggeredLoyo, true, '1/9 stamina runner must get loyo before finish');
  assert.ok(
    loyoDistance >= RACE_DISTANCE / 9 - 40 && loyoDistance <= RACE_DISTANCE / 9 + 80,
    `1/9 stamina should get loyo near ~${Math.round(RACE_DISTANCE / 9)}m, got ${Math.round(loyoDistance)}m`,
  );
  assert.ok(
    minSpeedWhileLoyo < 1,
    `Loyo runner must slow down to a stop (<1 m/d), got ${minSpeedWhileLoyo.toFixed(2)}`,
  );
  assert.ok(recoveredTick > loyoStartTick, 'Loyo runner must recover after stopping');
  const recoverySeconds = (recoveredTick - loyoStartTick) * 0.05;
  assert.ok(
    Math.abs(recoverySeconds - 2.0) <= 0.06,
    `Stamina recovery must take exactly 2.0s, got ${recoverySeconds.toFixed(2)}s`,
  );
  assert.equal(
    staminaOnRecovery,
    tiredDog.staminaMax,
    'Stamina must recover back to 100% after 2 seconds',
  );
  assert.ok(
    tiredDog.x > xOnRecovery + 40,
    'Runner must resume running after recovering stamina',
  );
});

test('market exchanges stamina bars (250 coins/bar), converts coins to diamonds, and buys/activates 1s-5s doping', () => {
  // Exact catalog coin equivalents: 1s=1500, 2s=3000, 3s=3500, 4s=4500, 5s=5000
  assert.deepEqual(
    DOPING_CATALOG.map((d) => [d.duration, d.coinEquivalent, d.diamondCost * COINS_PER_DIAMOND]),
    [
      [1, 1500, 1500],
      [2, 3000, 3000],
      [3, 3500, 3500],
      [4, 4500, 4500],
      [5, 5000, 5000],
    ],
  );
  assert.equal(SPEED_BAR_COIN_VALUE, 100);
  assert.equal(STAMINA_BAR_COIN_VALUE, 250);
  assert.equal(BURST_BAR_DIAMOND_VALUE, 1);

  // Cannot sell speed, stamina, or burst when at base 1/9 bar
  assert.equal(exchangeSpeedBarForCoins(1000, {}, 'rabbit').ok, false);
  assert.equal(exchangeStaminaBarForCoins(1000, {}, 'rabbit').ok, false);
  assert.equal(exchangeBurstBarForDiamonds(0, {}, 'rabbit').ok, false);

  // Selling 1 trained speed bar adds +100 coins
  const soldSpeed = exchangeSpeedBarForCoins(
    1000,
    { rabbit: { speed: 2, stamina: 2, burst: 2 } },
    'rabbit',
  );
  assert.equal(soldSpeed.ok, true);
  assert.equal(soldSpeed.coins, 1100);
  assert.equal(getAnimalTraining(soldSpeed.training, 'rabbit').speed, 1);

  // Selling 1 trained stamina bar adds +250 coins and lowers stamina level by 1
  const sold = exchangeStaminaBarForCoins(
    soldSpeed.coins,
    soldSpeed.training,
    'rabbit',
  );
  assert.equal(sold.ok, true);
  assert.equal(sold.coins, 1350);
  assert.equal(getAnimalTraining(sold.training, 'rabbit').stamina, 1);

  // Selling 1 trained burst bar adds +1 diamond and lowers burst level by 1
  const soldBurst = exchangeBurstBarForDiamonds(0, sold.training, 'rabbit');
  assert.equal(soldBurst.ok, true);
  assert.equal(soldBurst.diamonds, 1);
  assert.equal(getAnimalTraining(soldBurst.training, 'rabbit').burst, 1);

  // Exchange coins -> diamonds (500 coins = 1 diamond)
  const ex = exchangeCoinsForDiamonds(5000, 0, 10);
  assert.equal(ex.ok, true);
  assert.equal(ex.coins, 0);
  assert.equal(ex.diamonds, 10);

  // Buy 5-second doping (10 diamonds = 5000 coins)
  const bought = buyDopingWithDiamonds(ex.diamonds, createEmptyDopingInventory(), 5);
  assert.equal(bought.ok, true);
  assert.equal(bought.diamonds, 0);
  assert.equal(bought.inventory[5], 1);

  // Activate & consume doping during race
  const runners = createInitialRunners('rabbit', () => 0.5);
  const rabbit = runners[2];
  assert.equal(activateRunnerDoping(rabbit, 5), true);
  assert.equal(rabbit.effect, 'doping_boost');
  assert.equal(rabbit.effectTimer, 5);
  const consumed = consumeDopingItem(bought.inventory, 5);
  assert.equal(consumed.ok, true);
  assert.equal(consumed.inventory[5], 0);
  assert.equal(consumed.nextEquipped, null);
});

test('fresh install, legacy v1 wipe, and resetProgress keep all 8 animals including penguin and ostrich at 1 bar', () => {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = mockWindow;

  try {
    // Simulate legacy v1 storage with trained penguin and ostrich
    store.set(
      LEGACY_STORAGE_KEYS[0],
      JSON.stringify({
        coins: 4500,
        training: {
          penguin: { speed: 5, stamina: 4, burst: 3 },
          ostrich: { speed: 6, stamina: 5, burst: 4 },
        },
      }),
    );

    // Loading clears legacy v1 and starts fresh at 1 bar (0 bonus training) for all 8 animals
    const migrated = loadProgress();
    assert.equal(store.has(LEGACY_STORAGE_KEYS[0]), false);
    assert.deepEqual(migrated.training, {});
    for (const animal of ANIMALS) {
      const bonus = getAnimalTraining(migrated.training, animal.id);
      assert.equal(animal.stats.speed + bonus.speed, 1);
      assert.equal(animal.stats.stamina + bonus.stamina, 1);
      assert.equal(animal.stats.burst + bonus.burst, 1);
    }

    // Save upgraded penguin & ostrich + diamonds + doping in v2, verify reload persists, then resetProgress
    const savedState = {
      ...createDefaultProgress(),
      coins: 200,
      diamonds: 7,
      wins: 4,
      training: {
        penguin: { speed: 4, stamina: 4, burst: 4 },
        ostrich: { speed: 7, stamina: 6, burst: 5 },
      },
      dopingInventory: { 1: 1, 2: 0, 3: 2, 4: 0, 5: 0 },
      equippedDoping: 3 as const,
    };
    saveProgress(savedState);
    assert.ok(store.has(STORAGE_KEY));

    const persisted = loadProgress();
    assert.equal(persisted.diamonds, 7);
    assert.equal(persisted.dopingInventory[3], 2);
    assert.equal(persisted.equippedDoping, 3);

    const reset = resetProgress();
    assert.equal(reset.coins, 1000);
    assert.equal(reset.diamonds, 0);
    assert.equal(reset.wins, 0);
    assert.deepEqual(reset.training, {});
    assert.equal(reset.equippedDoping, null);

    const reloaded = loadProgress();
    assert.deepEqual(reloaded.training, {});
    assert.deepEqual(reloaded.aiTraining, {});
    assert.deepEqual(reloaded.aiCoins, {});
    assert.equal(reloaded.diamonds, 0);
    assert.equal(getAnimalTraining(reloaded.training, 'penguin').speed, 0);
    assert.equal(getAnimalTraining(reloaded.training, 'ostrich').speed, 0);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('autonomous AI training upgrades only AI animals, persists separately, and applies to AI runners in races', () => {
  const humanTraining = { rabbit: { speed: 1, stamina: 0, burst: 0 } };
  let aiTraining = {};
  let aiCoins = {};

  // Run 5 autonomous AI steps with rabbit as Player 1 (human)
  let upgradeCount = 0;
  for (let i = 0; i < 5; i++) {
    const res = stepAutonomousAiTraining(aiTraining, aiCoins, 'rabbit', humanTraining, () => 0.1);
    assert.equal(res.changed, true);
    assert.notEqual(res.animalId, 'rabbit', 'AI training must NEVER modify human Player 1');
    if (res.action === 'upgrade' && res.animalId && res.stat) {
      upgradeCount++;
      assert.ok(res.newBars >= 2 && res.newBars <= 9);
      assert.equal(
        getAiCoins(res.aiCoins, res.animalId),
        getAiCoins(aiCoins, res.animalId) - res.costOrGain,
      );
    }
    aiTraining = res.aiTraining;
    aiCoins = res.aiCoins;
  }
  assert.ok(upgradeCount >= 3, `Expected multiple autonomous AI upgrades, got ${upgradeCount}`);
  assert.equal(
    getAnimalTraining(aiTraining, 'rabbit').speed,
    0,
    'Human animal must remain untouched in aiTraining',
  );

  // Verify AI training applies to AI runners while human training applies to P1 in createInitialRunners
  const runners = createInitialRunners('rabbit', () => 0.5, humanTraining, aiTraining);
  const p1 = runners.find((r) => r.id === 'rabbit')!;
  assert.equal(p1.training.speed, 1);
  const upgradedAi = runners.find(
    (r) => !r.isHuman && (r.training.speed > 0 || r.training.stamina > 0 || r.training.burst > 0),
  );
  assert.ok(upgradedAi, 'At least one AI runner must carry its trained bars into the race');

  // Awarding race placement coins increases AI wallets without touching human
  const beforeDogCoins = getAiCoins(aiCoins, 'dog');
  const nextCoins = awardAiRaceCoins(aiCoins, [
    { id: 'dog', isHuman: false, rank: 1 },
    { id: 'rabbit', isHuman: true, rank: 2 },
  ]);
  assert.equal(getAiCoins(nextCoins, 'dog'), beforeDogCoins + 500);
});

test('all 7 regular race modes (1, 2, 3, 4, 5, 7, 20 screens) compute exact finish zones, physics crossings, and 9/9 endurance', () => {
  assert.deepEqual(
    REGULAR_RACE_MODES.map((m) => [m.name, m.screens]),
    [
      ['Balapan Ringan', 1],
      ['Balapan Jarak Pendek', 2],
      ['Balapan Jarak Pendek 1', 3],
      ['Balapan Jarak Pendek 2', 4],
      ['Balapan Menengah', 5],
      ['Balapan Jarak Jauh', 7],
      ['Balapan Sangat Panjang', 20],
    ],
  );
  assert.equal(RACE_MODES[RACE_MODES.length - 1].id, LOMBA_RACE_MODE.id);
  assert.equal(RACE_MODES[RACE_MODES.length - 2].id, SOLO_RACE_MODE.id);
  assert.equal(RACE_MODES[RACE_MODES.length - 3].id, 'sangat_panjang');

  for (const mode of RACE_MODES) {
    const cfg = getTrackConfig(mode.screens);
    const metrics = getFinishZoneMetrics(mode.screens);
    assert.equal(cfg.worldLength, mode.screens * SCREEN_WORLD_WIDTH);
    assert.equal(cfg.finishLineX, (mode.screens - 0.5) * SCREEN_WORLD_WIDTH);
    assert.equal(cfg.finishRunoffWidth, 500);
    assert.equal(cfg.cameraMaxX, (mode.screens - 1) * SCREEN_WORLD_WIDTH);
    assert.equal(metrics.finishScreenRatio, 0.5);
    assert.equal(metrics.runoffScreenRatio, 0.5);

    for (let order = 1; order <= 8; order++) {
      const restX = computeFinishRestX(order, mode.screens);
      assert.ok(restX > cfg.finishLineX && restX < cfg.worldLength);
    }
  }

  // 1-screen race (Balapan Ringan): finish line at 500m
  const sprintRunners = createInitialRunners('rabbit', () => 0.5, {
    rabbit: { speed: 4, stamina: 0, burst: 0 },
  });
  const sprintRabbit = sprintRunners.find((r) => r.id === 'rabbit')!;
  let ticks1 = 0;
  while (!sprintRabbit.finished && ticks1 < 200) {
    stepRunnerPhysics(sprintRabbit, 0.05, false, 1, ticks1 * 0.05, () => 0.5, 1);
    ticks1++;
  }
  assert.equal(sprintRabbit.finished, true, 'Runner must finish 1-screen Balapan Ringan at 500m');
  assert.ok(sprintRabbit.x >= 500 && sprintRabbit.x < 1000);

  // 7-screen race (Balapan Jarak Jauh): 9/9 stamina finishes all 6500m without getting loyo
  const marathonRunners = createInitialRunners('rabbit', () => 0.5, {
    rabbit: { speed: 8, stamina: 8, burst: 0 },
  });
  const marathonRabbit = marathonRunners.find((r) => r.id === 'rabbit')!;
  let loyoOn7 = false;
  let ticks7 = 0;
  while (!marathonRabbit.finished && ticks7 < 800) {
    const out = stepRunnerPhysics(marathonRabbit, 0.05, true, 1, ticks7 * 0.05, () => 0.5, 7);
    if (out.becameExhausted) loyoOn7 = true;
    ticks7++;
  }
  assert.equal(marathonRabbit.finished, true, 'Runner must finish 7-screen Balapan Jarak Jauh at 6500m');
  assert.equal(loyoOn7, false, '9/9 stamina must not get loyo even on 7-screen marathon');
  assert.ok(marathonRabbit.targetRestX !== null && marathonRabbit.targetRestX > 6500 && marathonRabbit.targetRestX < 7000);
});

test('5-race cup awards track-named trophy by most frequent rank (e.g. mostly 3rd -> Juara 3) and supports multiple trophies', () => {
  // Most frequent rank rules
  assert.equal(determineCupTrophyRank([3, 3, 3, 1, 2]), 3);
  assert.equal(determineCupTrophyRank([3, 3, 1, 4, 5]), 3);
  assert.equal(determineCupTrophyRank([1, 1, 2, 3, 4]), 1);
  assert.equal(determineCupTrophyRank([2, 2, 2, 1, 5]), 2);
  assert.equal(determineCupTrophyRank([5, 5, 5, 1, 2]), null);

  // Simulate full 5-race cup on Balapan Menengah where player gets 3rd place most often
  let cupRanksByMode = {};
  let trophies: ReturnType<typeof recordCupRaceResult>['trophies'] = [];
  const series1 = [3, 1, 3, 2, 3];
  for (let i = 0; i < 5; i++) {
    assert.equal(getCupRaceNumber(cupRanksByMode, 'menengah'), i + 1);
    const out = recordCupRaceResult(cupRanksByMode, trophies, 'menengah', series1[i], 'rabbit', 1000 + i);
    cupRanksByMode = out.cupRanksByMode;
    trophies = out.trophies;
    if (i < 4) {
      assert.equal(out.completedCup, false);
      assert.equal(out.awardedTrophy, null);
    } else {
      assert.equal(out.completedCup, true);
      assert.ok(out.awardedTrophy);
      assert.equal(out.awardedTrophy.rank, 3);
      assert.equal(out.awardedTrophy.trophyName, 'Piala Balapan Menengah');
      assert.deepEqual(out.awardedTrophy.ranksHistory, series1);
    }
  }
  assert.equal(trophies.length, 1);
  assert.equal(getCupRaceNumber(cupRanksByMode, 'menengah'), 1);

  // Win a second trophy on Balapan Ringan (Juara 1) and a third trophy on Balapan Menengah (Juara 2)
  for (const r of [1, 1, 2, 1, 4]) {
    const out = recordCupRaceResult(cupRanksByMode, trophies, 'ringan', r, 'dog', 2000);
    cupRanksByMode = out.cupRanksByMode;
    trophies = out.trophies;
  }
  for (const r of [2, 2, 2, 3, 5]) {
    const out = recordCupRaceResult(cupRanksByMode, trophies, 'menengah', r, 'ostrich', 3000);
    cupRanksByMode = out.cupRanksByMode;
    trophies = out.trophies;
  }

  assert.equal(trophies.length, 3, 'Player must be able to collect multiple trophies');
  assert.equal(trophies[0].trophyName, 'Piala Balapan Menengah');
  assert.equal(trophies[0].rank, 3);
  assert.equal(trophies[1].trophyName, 'Piala Balapan Ringan');
  assert.equal(trophies[1].rank, 1);
  assert.equal(trophies[2].trophyName, 'Piala Balapan Menengah');
  assert.equal(trophies[2].rank, 2);
});

test('Lintasan Lomba 5x lari tracks Juara 1/2/3 animal tallies, awards Piala Lintasan Lomba, and supports Reset Piala', () => {
  let lombaRuns: ReturnType<typeof recordLombaRunResult>['lombaRuns'] = [];
  let trophies: ReturnType<typeof recordLombaRunResult>['trophies'] = [];

  // Before any runs: 0x for all podium tiers
  const emptyLeaders = summarizeLombaLeaders(lombaRuns);
  assert.deepEqual(
    emptyLeaders.map((l) => [l.rank, l.count, l.animalName]),
    [
      [1, 0, '-'],
      [2, 0, '-'],
      [3, 0, '-'],
    ],
  );

  // 5 runs where P1 (rabbit) finishes #3 three times, #1 once, #2 once
  // 1st place leaders: dog (3x), rabbit (1x), cat (1x)
  // 2nd place leaders: cat (2x), dog (1x), rabbit (1x), hamster (1x)
  // 3rd place leaders: rabbit (3x), penguin (2x)
  const mockStandings: Array<Array<{ id: 'dog' | 'cat' | 'rabbit' | 'hamster' | 'penguin'; rank: number }>> = [
    [
      { id: 'dog', rank: 1 },
      { id: 'cat', rank: 2 },
      { id: 'rabbit', rank: 3 },
    ],
    [
      { id: 'dog', rank: 1 },
      { id: 'rabbit', rank: 2 },
      { id: 'penguin', rank: 3 },
    ],
    [
      { id: 'rabbit', rank: 1 },
      { id: 'cat', rank: 2 },
      { id: 'penguin', rank: 3 },
    ],
    [
      { id: 'cat', rank: 1 },
      { id: 'dog', rank: 2 },
      { id: 'rabbit', rank: 3 },
    ],
    [
      { id: 'dog', rank: 1 },
      { id: 'hamster', rank: 2 },
      { id: 'rabbit', rank: 3 },
    ],
  ];

  for (let i = 0; i < 5; i++) {
    assert.equal(getLombaRunNumber(lombaRuns), i + 1);
    const out = recordLombaRunResult(lombaRuns, trophies, mockStandings[i], 'rabbit', 5000 + i);
    lombaRuns = out.lombaRuns;
    trophies = out.trophies;
    if (i === 2) {
      // Mid-series after 3 runs: dog 2x Juara 1, cat 2x Juara 2, penguin 2x Juara 3
      const mid = summarizeLombaLeaders(out.seriesRuns);
      assert.equal(mid[0].animalId, 'dog');
      assert.equal(mid[0].count, 2);
      assert.equal(mid[1].animalId, 'cat');
      assert.equal(mid[1].count, 2);
      assert.equal(mid[2].animalId, 'penguin');
      assert.equal(mid[2].count, 2);
    }
    if (i < 4) {
      assert.equal(out.completedLomba, false);
      assert.equal(out.awardedTrophy, null);
    } else {
      assert.equal(out.completedLomba, true);
      assert.ok(out.awardedTrophy);
      assert.equal(out.awardedTrophy.trophyName, 'Piala Lintasan Lomba');
      assert.equal(out.awardedTrophy.rank, 3);
      assert.equal(out.lombaBonusCoins, 1000);
      assert.equal(out.lombaBonusDiamonds, 1);
      assert.equal(out.awardedTrophy.isAi, false);
      assert.equal(out.awardedTrophy.raceModeId, 'lomba');
      assert.equal(out.awardedAiTrophies.length, 2, 'AI podium leaders (Anjing J1 & Kucing J2) must also receive trophies');
      assert.equal(out.awardedAiTrophies[0].animalId, 'dog');
      assert.equal(out.awardedAiTrophies[0].rank, 1);
      assert.equal(out.awardedAiTrophies[0].isAi, true);
      assert.equal(out.awardedAiTrophies[1].animalId, 'cat');
      assert.equal(out.awardedAiTrophies[1].rank, 2);
      assert.equal(out.awardedAiTrophies[1].isAi, true);
      const finalLeaders = summarizeLombaLeaders(out.seriesRuns);
      assert.equal(finalLeaders[0].animalName, 'Anjing');
      assert.equal(finalLeaders[0].count, 3);
      assert.equal(finalLeaders[1].animalName, 'Kucing');
      assert.equal(finalLeaders[1].count, 2);
      assert.equal(finalLeaders[2].animalName, 'Kelinci');
      assert.equal(finalLeaders[2].count, 3);
    }
  }

  assert.equal(trophies.length, 3, 'Tab Piala must contain both P1 (1) and AI (2) trophies');
  assert.equal(trophies.filter((t) => t.isAi).length, 2);
  assert.equal(trophies.filter((t) => !t.isAi).length, 1);
  assert.equal(lombaRuns.length, 0);

  // Reset Piala wipes trophies & active Lomba runs without wiping coins/training
  const withTrophy = {
    ...createDefaultProgress(),
    coins: 4200,
    training: { rabbit: { speed: 3, stamina: 2, burst: 1 } },
    trophies,
    lombaRuns: [
      {
        runNumber: 1,
        first: 'dog' as const,
        second: 'cat' as const,
        third: 'rabbit' as const,
        playerAnimalId: 'rabbit' as const,
        playerRank: 3,
      },
    ],
  };
  const cleared = resetTrophiesAndLomba(withTrophy);
  assert.equal(cleared.trophies.length, 0);
  assert.equal(cleared.lombaRuns.length, 0);
  assert.equal(cleared.coins, 4200);
  assert.equal(cleared.training.rabbit?.speed, 3);
});

test('Home & Settings screen values (playerName, brightness, volume) sanitize and persist cleanly', () => {
  assert.equal(sanitizePlayerName('   '), DEFAULT_PLAYER_NAME);
  assert.equal(sanitizePlayerName('  Raka Juara  '), 'Raka Juara');
  assert.equal(sanitizePlayerName('NamaPemainSangatPanjangSekali').length, 18);

  assert.equal(sanitizeBrightness(10), 50);
  assert.equal(sanitizeBrightness(115), 115);
  assert.equal(sanitizeBrightness(250), 130);
  assert.equal(sanitizeBrightness(Number.NaN), DEFAULT_BRIGHTNESS);

  assert.equal(sanitizeVolume(-20), 0);
  assert.equal(sanitizeVolume(65), 65);
  assert.equal(sanitizeVolume(180), 100);
  assert.equal(sanitizeVolume(Number.NaN), DEFAULT_VOLUME);

  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = mockWindow;

  try {
    const custom = {
      ...createDefaultProgress(),
      playerName: 'Raka',
      brightness: 115,
      volume: 60,
    };
    saveProgress(custom);

    const loaded = loadProgress();
    assert.equal(loaded.playerName, 'Raka');
    assert.equal(loaded.brightness, 115);
    assert.equal(loaded.volume, 60);

    const reset = resetProgress();
    assert.equal(reset.playerName, DEFAULT_PLAYER_NAME);
    assert.equal(reset.brightness, DEFAULT_BRIGHTNESS);
    assert.equal(reset.volume, DEFAULT_VOLUME);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('winning Lomba 5x lari awards exact bonus coins + diamonds (J1: 3000+3, J2: 2000+2, J3: 1000+1)', () => {
  assert.deepEqual(LOMBA_TROPHY_REWARDS[1], { coins: 3000, diamonds: 3 });
  assert.deepEqual(LOMBA_TROPHY_REWARDS[2], { coins: 2000, diamonds: 2 });
  assert.deepEqual(LOMBA_TROPHY_REWARDS[3], { coins: 1000, diamonds: 1 });
  assert.deepEqual(getLombaTrophyReward(null), { coins: 0, diamonds: 0 });

  const simulateSeries = (p1RankEachRun: number) => {
    let runs: ReturnType<typeof recordLombaRunResult>['lombaRuns'] = [];
    let trophies: ReturnType<typeof recordLombaRunResult>['trophies'] = [];
    let lastOut!: ReturnType<typeof recordLombaRunResult>;
    for (let i = 0; i < 5; i++) {
      const standings =
        p1RankEachRun === 1
          ? [
              { id: 'rabbit' as const, rank: 1 },
              { id: 'dog' as const, rank: 2 },
              { id: 'cat' as const, rank: 3 },
            ]
          : p1RankEachRun === 2
            ? [
                { id: 'dog' as const, rank: 1 },
                { id: 'rabbit' as const, rank: 2 },
                { id: 'cat' as const, rank: 3 },
              ]
            : p1RankEachRun === 3
              ? [
                  { id: 'dog' as const, rank: 1 },
                  { id: 'cat' as const, rank: 2 },
                  { id: 'rabbit' as const, rank: 3 },
                ]
              : [
                  { id: 'dog' as const, rank: 1 },
                  { id: 'cat' as const, rank: 2 },
                  { id: 'hamster' as const, rank: 3 },
                  { id: 'rabbit' as const, rank: 5 },
                ];
      lastOut = recordLombaRunResult(runs, trophies, standings, 'rabbit', 9000 + i);
      runs = lastOut.lombaRuns;
      trophies = lastOut.trophies;
      if (i < 4) {
        assert.equal(lastOut.lombaBonusCoins, 0);
        assert.equal(lastOut.lombaBonusDiamonds, 0);
      }
    }
    return lastOut;
  };

  const win1 = simulateSeries(1);
  assert.equal(win1.awardedTrophy?.rank, 1);
  assert.equal(win1.lombaBonusCoins, 3000);
  assert.equal(win1.lombaBonusDiamonds, 3);

  const win2 = simulateSeries(2);
  assert.equal(win2.awardedTrophy?.rank, 2);
  assert.equal(win2.lombaBonusCoins, 2000);
  assert.equal(win2.lombaBonusDiamonds, 2);

  const win3 = simulateSeries(3);
  assert.equal(win3.awardedTrophy?.rank, 3);
  assert.equal(win3.lombaBonusCoins, 1000);
  assert.equal(win3.lombaBonusDiamonds, 1);

  const noTrophy = simulateSeries(5);
  assert.equal(noTrophy.awardedTrophy, null);
  assert.equal(noTrophy.lombaBonusCoins, 0);
  assert.equal(noTrophy.lombaBonusDiamonds, 0);
});

test('20-screen track, v3 full data wipe, and Elite (Perak/Gold Bar 1) -> Master (Red Bar 1 + Gold Bars 2..9) evolution for Human & AI', () => {
  // 1. 20-screen Balapan Sangat Panjang geometry
  const cfg20 = getTrackConfig(20);
  assert.equal(cfg20.worldLength, 20000);
  assert.equal(cfg20.finishLineX, 19500);
  assert.equal(cfg20.finishRunoffWidth, 500);
  assert.equal(cfg20.cameraMaxX, 19000);
  assert.equal(cfg20.raceDistance, 19500 - START_LINE_X);

  // 2. Legacy v2 wipe on loadProgress resets all records/bars cleanly under v3
  assert.equal(STORAGE_KEY, 'derby_hewan_5layar_v4');
  assert.ok(LEGACY_STORAGE_KEYS.includes('derby_hewan_5layar_v2'));
  assert.ok(LEGACY_STORAGE_KEYS.includes('derby_hewan_5layar_v3'));
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  };
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = mockWindow;
  try {
    store.set(
      'derby_hewan_5layar_v2',
      JSON.stringify({
        coins: 99999,
        diamonds: 50,
        wins: 25,
        training: { rabbit: { speed: 8, stamina: 8, burst: 8 } },
        trophies: [{ id: 'old', rank: 1, raceModeId: 'lomba', trophyName: 'Piala', animalId: 'rabbit', ranksHistory: [1], earnedAt: 1 }],
      }),
    );
    const fresh = loadProgress();
    assert.equal(store.has('derby_hewan_5layar_v2'), false);
    assert.equal(fresh.coins, 1000);
    assert.equal(fresh.diamonds, 0);
    assert.equal(fresh.wins, 0);
    assert.deepEqual(fresh.training, {});
    assert.deepEqual(fresh.aiTraining, {});
    assert.deepEqual(fresh.trophies, []);
    assert.deepEqual(fresh.lombaRuns, []);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }

  // 3. Human auto-evolution: Normal 9/9 -> Elite (1) -> Master (2) -> Putih (3) -> Biru Terang (4)
  assert.equal(MAX_EVOLUTION_TIER, 4);
  let coins = 5_000_000;
  let training: Record<string, { speed: number; stamina: number; burst: number; evolution?: 0 | 1 | 2 | 3 | 4 }> = {
    rabbit: { speed: 8, stamina: 8, burst: 7 }, // 9/9 speed, 9/9 stamina, 8/9 burst
  };
  const normalMaxSpeed = getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, {
    speed: 8,
    stamina: 8,
    burst: 8,
  }).baseSpeed;
  assert.equal(normalMaxSpeed, MAX_SPEED_AT_9_BARS); // 450 m/d (100%)

  const evo1 = applyTrainingUpgrade(coins, training, 'rabbit', 'burst');
  assert.equal(evo1.ok, true);
  assert.equal(evo1.evolvedTo, 1);
  coins = evo1.coins;
  training = evo1.training;

  const afterEvo1 = getAnimalTraining(training, 'rabbit');
  assert.equal(getEvolutionTier(afterEvo1), 1);
  assert.equal(afterEvo1.speed, 0); // Bar 1 is filled (Gold), training starts adding Bar 2
  assert.equal(afterEvo1.stamina, 0);
  assert.equal(afterEvo1.burst, 0);

  // Elite bar styles: Bar 1 = gold, Bars 2..9 = normal stat color when filled
  assert.equal(getStatBarSlotStyle(1, 1, 1, '#3B82F6').kind, 'gold');
  assert.equal(getStatBarSlotStyle(1, 2, 1, '#3B82F6').kind, 'empty');
  assert.equal(getStatBarSlotStyle(1, 2, 4, '#3B82F6').kind, 'normal');
  assert.equal(getStatBarSlotStyle(1, 9, 9, '#3B82F6').kind, 'normal');

  // Cannot sell Bar 1 while at Elite 1/9, and training adds Bar 2 up to Bar 9
  assert.equal(exchangeSpeedBarForCoins(coins, training, 'rabbit').ok, false);
  const eliteBar2 = applyTrainingUpgrade(coins, training, 'rabbit', 'speed');
  assert.equal(eliteBar2.ok, true);
  assert.equal(eliteBar2.evolvedTo, null);
  assert.equal(getAnimalTraining(eliteBar2.training, 'rabbit').speed, 1); // Now 2/9 in Elite!
  assert.equal(getEvolutionTier(getAnimalTraining(eliteBar2.training, 'rabbit')), 1);

  // Selling a trained bar (Bar 2 -> Bar 1) preserves Elite evolution tier
  const soldInElite = exchangeSpeedBarForCoins(eliteBar2.coins, eliteBar2.training, 'rabbit');
  assert.equal(soldInElite.ok, true);
  assert.equal(getEvolutionTier(getAnimalTraining(soldInElite.training, 'rabbit')), 1);
  assert.equal(getAnimalTraining(soldInElite.training, 'rabbit').speed, 0);

  // Elite Bar 1 speed (111%) > Normal 9/9 speed (100%), and Elite 9/9 = 200%
  const eliteBar1Stats = getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, afterEvo1);
  assert.equal(eliteBar1Stats.speedPercent, 111);
  assert.ok(eliteBar1Stats.baseSpeed > normalMaxSpeed);
  assert.equal(eliteBar1Stats.neverExhausts, true);

  // Train all 3 stats in Elite -> auto-evolves to Master (evolution 2)
  let evo2Result: ReturnType<typeof applyTrainingUpgrade> | null = null;
  for (const stat of ['speed', 'stamina', 'burst'] as const) {
    for (let step = 0; step < MAX_TRAINING_LEVEL; step++) {
      const r = applyTrainingUpgrade(coins, training, 'rabbit', stat);
      assert.equal(r.ok, true);
      coins = r.coins;
      training = r.training;
      if (r.evolvedTo !== null) evo2Result = r;
    }
  }
  assert.ok(evo2Result);
  assert.equal(evo2Result.evolvedTo, 2);
  const afterEvo2 = getAnimalTraining(training, 'rabbit');
  assert.equal(getEvolutionTier(afterEvo2), 2);
  assert.equal(afterEvo2.speed, 0); // Bar 1 Red, ready to train Bar 2..9 Gold

  // Master bar styles: Bar 1 = red, Bars 2..9 = gold when filled
  assert.equal(getStatBarSlotStyle(2, 1, 1, '#3B82F6').kind, 'red');
  assert.equal(getStatBarSlotStyle(2, 2, 1, '#3B82F6').kind, 'empty');
  assert.equal(getStatBarSlotStyle(2, 2, 5, '#3B82F6').kind, 'gold');
  assert.equal(getStatBarSlotStyle(2, 9, 9, '#3B82F6').kind, 'gold');

  // Train Master Bar 2..9 speed -> 300%
  let prevSpeed = getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, afterEvo2).baseSpeed;
  assert.equal(getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, afterEvo2).speedPercent, 211);
  for (let step = 0; step < MAX_TRAINING_LEVEL; step++) {
    const r = applyTrainingUpgrade(coins, training, 'rabbit', 'speed');
    assert.equal(r.ok, true);
    assert.equal(r.evolvedTo, null);
    coins = r.coins;
    training = r.training;
    const curSpeed = getEffectiveAnimalStats(
      ANIMAL_BY_ID.rabbit,
      getAnimalTraining(training, 'rabbit'),
    ).baseSpeed;
    assert.ok(curSpeed > prevSpeed, 'Master speed must strictly increase with every bar 2..9');
    prevSpeed = curSpeed;
  }
  assert.equal(
    getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, getAnimalTraining(training, 'rabbit')).speedPercent,
    300,
  );

  // Train remaining Master stats (stamina, burst) -> auto-evolves to Legenda Putih (evolution 3)
  let evo3Result: ReturnType<typeof applyTrainingUpgrade> | null = null;
  for (const stat of ['stamina', 'burst'] as const) {
    for (let step = 0; step < MAX_TRAINING_LEVEL; step++) {
      const r = applyTrainingUpgrade(coins, training, 'rabbit', stat);
      assert.equal(r.ok, true);
      coins = r.coins;
      training = r.training;
      if (r.evolvedTo !== null) evo3Result = r;
    }
  }
  assert.ok(evo3Result);
  assert.equal(evo3Result.evolvedTo, 3);
  const afterEvo3 = getAnimalTraining(training, 'rabbit');
  assert.equal(getEvolutionTier(afterEvo3), 3);
  assert.equal(getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, afterEvo3).speedPercent, 311);
  // Tier 3 (Putih) bar styles: Bar 1 = white, Bars 2..9 = red
  assert.equal(getStatBarSlotStyle(3, 1, 1, '#3B82F6').kind, 'white');
  assert.equal(getStatBarSlotStyle(3, 2, 1, '#3B82F6').kind, 'empty');
  assert.equal(getStatBarSlotStyle(3, 2, 5, '#3B82F6').kind, 'red');
  assert.equal(getStatBarSlotStyle(3, 9, 9, '#3B82F6').kind, 'red');

  // Train all 3 stats in Putih -> auto-evolves to Biru Terang (evolution 4)
  let evo4Result: ReturnType<typeof applyTrainingUpgrade> | null = null;
  for (const stat of ['speed', 'stamina', 'burst'] as const) {
    for (let step = 0; step < MAX_TRAINING_LEVEL; step++) {
      const r = applyTrainingUpgrade(coins, training, 'rabbit', stat);
      assert.equal(r.ok, true);
      coins = r.coins;
      training = r.training;
      if (r.evolvedTo !== null) evo4Result = r;
    }
  }
  assert.ok(evo4Result);
  assert.equal(evo4Result.evolvedTo, 4);
  const afterEvo4 = getAnimalTraining(training, 'rabbit');
  assert.equal(getEvolutionTier(afterEvo4), 4);
  assert.equal(getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, afterEvo4).speedPercent, 411);
  // Tier 4 (Biru Terang) bar styles: Bar 1 = bright_blue, Bars 2..9 = white
  assert.equal(getStatBarSlotStyle(4, 1, 1, '#3B82F6').kind, 'bright_blue');
  assert.equal(getStatBarSlotStyle(4, 2, 1, '#3B82F6').kind, 'empty');
  assert.equal(getStatBarSlotStyle(4, 2, 5, '#3B82F6').kind, 'white');
  assert.equal(getStatBarSlotStyle(4, 9, 9, '#3B82F6').kind, 'white');

  // Train Biru Terang speed to 9/9 -> 500% and capped
  for (let step = 0; step < MAX_TRAINING_LEVEL; step++) {
    const r = applyTrainingUpgrade(coins, training, 'rabbit', 'speed');
    assert.equal(r.ok, true);
    assert.equal(r.evolvedTo, null);
    coins = r.coins;
    training = r.training;
  }
  assert.equal(
    getEffectiveAnimalStats(ANIMAL_BY_ID.rabbit, getAnimalTraining(training, 'rabbit')).speedPercent,
    500,
  );
  // Cannot train past 9/9 in final tier (Biru Terang)
  assert.equal(applyTrainingUpgrade(coins, training, 'rabbit', 'speed').ok, false);

  // 4. Autonomous AI also evolves to Elite (Perak) when its 3 stats max
  const aiRes = stepAutonomousAiTraining(
    { dog: { speed: 8, stamina: 8, burst: 7 } },
    { dog: 10000 },
    'rabbit',
    { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 1 } },
    () => 0,
  );
  // Dog or another AI may be picked; verify direct AI evolution on dog when all other AIs are ahead
  const allOthersMaster = {
    cat: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    hamster: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    turtle: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    ostrich: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    penguin: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    sloth: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const },
    dog: { speed: 8, stamina: 8, burst: 7 },
  };
  const aiEvoStep = stepAutonomousAiTraining(
    allOthersMaster,
    { dog: 10000 },
    'rabbit',
    { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 2 } },
    () => 0,
  );
  assert.equal(aiEvoStep.changed, true);
  assert.equal(aiEvoStep.animalId, 'dog');
  assert.equal(aiEvoStep.evolvedTo, 1);
  assert.equal(getEvolutionTier(getAnimalTraining(aiEvoStep.aiTraining, 'dog')), 1);
  assert.ok(aiRes.changed);
});

test('HARD AI economy: sells bars for coins/diamonds, spends diamonds for coins or doping, and earns post-race rewards', () => {
  // 1. Direct Diamond -> Coin exchange helper
  const d2c = exchangeDiamondsForCoins(200, 2, 1);
  assert.equal(d2c.ok, true);
  assert.equal(d2c.coins, 200 + COINS_PER_DIAMOND);
  assert.equal(d2c.diamonds, 1);

  // 2. AI sells a Burst bar (+1 Diamond) when at 2 diamonds, then buys Doping (3 Diamonds -> 1d)
  const stepSellBurst = stepAutonomousAiTraining(
    { dog: { speed: 2, stamina: 2, burst: 2 } },
    { dog: 100 },
    'rabbit',
    { rabbit: { speed: 3, stamina: 3, burst: 2 } },
    () => 0.1,
    { dog: 2 },
    {},
    true,
  );
  assert.equal(stepSellBurst.changed, true);
  assert.equal(stepSellBurst.action, 'sell_bar');
  assert.equal(stepSellBurst.animalId, 'dog');
  assert.equal(stepSellBurst.stat, 'burst');
  assert.equal(getAiDiamonds(stepSellBurst.aiDiamonds, 'dog'), 3);
  assert.equal(getAnimalTraining(stepSellBurst.aiTraining, 'dog').burst, 1);

  // Next step: with 3 diamonds, Hard AI immediately buys Doping!
  const stepBuyDoping = stepAutonomousAiTraining(
    stepSellBurst.aiTraining,
    stepSellBurst.aiCoins,
    'rabbit',
    { rabbit: { speed: 3, stamina: 3, burst: 2 } },
    () => 0.1,
    stepSellBurst.aiDiamonds,
    stepSellBurst.aiDoping,
    true,
  );
  assert.equal(stepBuyDoping.changed, true);
  assert.equal(stepBuyDoping.action, 'buy_doping');
  assert.equal(stepBuyDoping.animalId, 'dog');
  assert.equal(stepBuyDoping.dopingDuration, 1);
  assert.equal(getAiDiamonds(stepBuyDoping.aiDiamonds, 'dog'), 0);
  assert.equal(countTotalDoping(getAiDopingInventory(stepBuyDoping.aiDoping, 'dog')), 1);

  // 3. AI sells a Stamina bar (+250 Koin) to hit 500 Koin -> Diamond -> Doping
  const stepSellStamina = stepAutonomousAiTraining(
    { dog: { speed: 2, stamina: 3, burst: 0 } },
    { dog: 250 },
    'rabbit',
    { rabbit: { speed: 3, stamina: 3, burst: 2 } },
    () => 0.1,
    { dog: 1 },
    {},
    false,
  );
  assert.equal(stepSellStamina.changed, true);
  assert.equal(stepSellStamina.action, 'sell_bar');
  assert.equal(stepSellStamina.animalId, 'dog');
  assert.equal(stepSellStamina.stat, 'stamina');
  assert.equal(getAiCoins(stepSellStamina.aiCoins, 'dog'), 500);

  // 4. AI spends Diamonds to buy Coins (1 Diamond -> +500 Koin) when short on coins for a crucial upgrade
  const stepDiamondToCoins = stepAutonomousAiTraining(
    { dog: { speed: 0, stamina: 0, burst: 0 } },
    { dog: 100 },
    'rabbit',
    { rabbit: { speed: 3, stamina: 2, burst: 1 } },
    () => 0.1,
    { dog: 1 },
    { dog: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0 } },
    false,
  );
  assert.equal(stepDiamondToCoins.changed, true);
  assert.equal(stepDiamondToCoins.action, 'diamond_to_coins');
  assert.equal(stepDiamondToCoins.animalId, 'dog');
  assert.equal(getAiCoins(stepDiamondToCoins.aiCoins, 'dog'), 600);
  assert.equal(getAiDiamonds(stepDiamondToCoins.aiDiamonds, 'dog'), 0);

  // 5. Post-race AI rewards give 1st-place AI +1 Diamond and Lomba AI trophy bonus coins + diamonds
  const rewards = awardAiRaceRewards(
    { dog: 500, cat: 500 },
    { dog: 0, cat: 0 },
    [
      { id: 'dog', isHuman: false, rank: 1 },
      { id: 'rabbit', isHuman: true, rank: 2 },
      { id: 'cat', isHuman: false, rank: 3 },
    ],
    [
      {
        id: 't1',
        raceModeId: 'lomba',
        trophyName: 'Piala Lintasan Lomba',
        rank: 1,
        animalId: 'dog',
        isAi: true,
        ranksHistory: [],
        earnedAt: 1,
      },
    ],
  );
  assert.equal(getAiCoins(rewards.aiCoins, 'dog'), 500 + 500 + 3000);
  assert.equal(getAiDiamonds(rewards.aiDiamonds, 'dog'), 1 + 3);

  // 6. Post-race strategy automatically uses AI's earned diamonds to buy Doping & train
  const post = runPostRaceAiStrategy(
    {},
    rewards.aiCoins,
    rewards.aiDiamonds,
    {},
    'rabbit',
    { rabbit: { speed: 2, stamina: 2, burst: 2 } },
    false,
    3,
    () => 0.1,
  );
  assert.ok(
    countTotalDoping(getAiDopingInventory(post.aiDoping, 'dog')) >= 1,
    'Hard AI must automatically spend earned diamonds on Doping after races',
  );
});

test('HARD tactical race AI: protects non-9/9 stamina from loyo, counters human boosts, and fires owned Doping', () => {
  const runners = createInitialRunners(
    'rabbit',
    () => 0.5,
    { rabbit: { speed: 2, stamina: 2, burst: 2 } },
    { dog: { speed: 2, stamina: 2, burst: 2 } },
  );
  const human = runners.find((r) => r.id === 'rabbit')!;
  const aiDog = runners.find((r) => r.id === 'dog')!;

  // 1. Mid-race stamina protection: at 32% stamina (below 40% safe floor), non-9/9 AI refuses to sprint into loyo
  aiDog.x = START_LINE_X + 1600;
  human.x = START_LINE_X + 1620;
  aiDog.stamina = aiDog.staminaMax * 0.32;
  const cautious = evaluateAiDecision(aiDog, human.x, () => 0.2, 5, human);
  assert.equal(cautious.wantSprint, false, 'Hard AI avoids sprinting into loyo mid-race');

  // 2. When human pops Doping, Hard AI with Doping immediately counter-fires its own Doping!
  aiDog.stamina = aiDog.staminaMax * 0.8;
  human.effect = 'doping_boost';
  human.effectTimer = 3;
  const counterDecision = evaluateAiDecision(
    aiDog,
    human.x,
    () => 0.2,
    5,
    human,
    { 1: 0, 2: 0, 3: 1, 4: 0, 5: 0 },
  );
  assert.equal(counterDecision.triggerDoping, 3, 'Hard AI counter-fires Doping when human boosts');
  assert.equal(counterDecision.triggerSkill, false, 'Hard AI does not waste Skill on the same tick as Doping');

  // 3. Final stretch killer: Hard AI fires owned Doping when trailing in the final stretch
  human.effect = 'none';
  human.effectTimer = 0;
  aiDog.x = START_LINE_X + 3100; // ~72% progress
  human.x = START_LINE_X + 3180;
  const finalDecision = evaluateAiDecision(
    aiDog,
    human.x,
    () => 0.2,
    5,
    human,
    { 1: 1, 2: 0, 3: 0, 4: 0, 5: 1 },
  );
  assert.equal(finalDecision.triggerDoping, 5, 'Hard AI unleashes strongest Doping in final stretch to beat human');
});

test('Lintasan Solo (1v1 · 3 Layar): exact 2 runners, plain white mystery rival not in roster, 3W/2L cycle, and 250/100 payouts', () => {
  assert.equal(SOLO_RACE_MODE.screens, 3);
  assert.equal(SOLO_RACE_MODE.isSolo, true);
  assert.equal(ANIMALS.length, 8, 'Roster must remain strictly 8 animals without adding Hewan Putih');
  assert.equal(SOLO_WHITE_RIVAL.bodyColor, '#FFFFFF');
  assert.equal(SOLO_WIN_COINS, 250);
  assert.equal(SOLO_LOSE_COINS, 100);
  assert.equal(calculateSoloCoinReward(true), 250);
  assert.equal(calculateSoloCoinReward(false), 100);

  // Verify 5-match full physics simulation produces exact 3 user wins and 2 user losses
  // Test both a 1-bar rookie AND a max Master 300% human popping Doping!
  for (const training of [
    {},
    { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const } },
  ]) {
    let cycleIndex = 0;
    let userWins = 0;
    let userLosses = 0;

    for (let match = 0; match < 5; match++) {
      const runners = createSoloRunners('rabbit', cycleIndex, training, SOLO_RACE_MODE.screens);
      assert.equal(runners.length, 2, 'Solo must spawn strictly 2 runners');
      const human = runners.find((r) => r.isHuman)!;
      const whiteAi = runners.find((r) => r.isSoloWhite)!;
      assert.ok(human && whiteAi);
      assert.equal(whiteAi.soloTargetOutcome, getSoloExpectedOutcome(cycleIndex));

      // Even if Master human pops 5s doping mid-race, scheduled outcome holds
      let finishCount = 0;
      let t = 0;
      for (let tick = 0; tick < 1800 && finishCount < 2; tick++) {
        t += 0.05;
        if (tick === 20 && training.rabbit) {
          activateRunnerDoping(human, 5);
        }
        const hRes = stepRunnerPhysics(
          human,
          0.05,
          true,
          finishCount + 1,
          t,
          () => 0.5,
          SOLO_RACE_MODE.screens,
          human,
        );
        if (hRes.crossedFinish) finishCount++;

        const aRes = stepRunnerPhysics(
          whiteAi,
          0.05,
          false,
          finishCount + 1,
          t,
          () => 0.5,
          SOLO_RACE_MODE.screens,
          human,
        );
        if (aRes.crossedFinish) finishCount++;
      }

      assert.equal(human.finished, true, 'Human must finish 3-screen Solo race');
      assert.equal(whiteAi.finished, true, 'White AI must finish 3-screen Solo race');
      const humanWon = (human.finishOrder ?? 2) === 1;
      assert.equal(
        humanWon,
        getSoloExpectedOutcome(cycleIndex) === 'win',
        `Solo match ${match + 1} must match scheduled outcome ${getSoloExpectedOutcome(cycleIndex)}`,
      );
      if (humanWon) userWins++;
      else userLosses++;
      cycleIndex = advanceSoloCycleIndex(cycleIndex);
    }

    assert.equal(userWins, 3, 'User must win exactly 3 times per 5-match Solo cycle');
    assert.equal(userLosses, 2, 'User must lose exactly 2 times per 5-match Solo cycle');
    assert.equal(cycleIndex, 0, 'Cycle index wraps cleanly back to 0 after 5 matches');
  }
});

test('Market Baby Animal purchase & AI rental: 1000 Koin buy, rent to AI, +3000 Koin after 1 day (24h)', () => {
  assert.equal(BABY_ANIMAL_PRICE, 1000);
  assert.equal(BABY_RENTAL_PAYOUT_COINS, 3000);
  assert.equal(BABY_RENTAL_DURATION_MS, 24 * 60 * 60 * 1000);

  // Cannot buy without enough coins
  const broke = buyBabyAnimal(500, 0, 0);
  assert.equal(broke.ok, false);

  // Buy 1 Anak Hewan for 1000 Koin
  const bought = buyBabyAnimal(2500, 0, 0);
  assert.equal(bought.ok, true);
  assert.equal(bought.coins, 1500);
  assert.equal(bought.babyAnimalsOwned, 1);

  // Rent Anak Hewan to AI (never rents to player's own animal)
  const startMs = 1_700_000_000_000;
  const rented = rentBabyAnimalToAi(
    bought.babyAnimalsOwned,
    [],
    'rabbit',
    startMs,
    undefined,
    () => 0.25,
  );
  assert.equal(rented.ok, true);
  assert.equal(rented.babyAnimalsOwned, 0);
  assert.equal(rented.rentals.length, 1);
  assert.notEqual(rented.createdRental!.renterAiId, 'rabbit');
  assert.equal(rented.createdRental!.payoutCoins, 3000);
  assert.equal(rented.createdRental!.durationMs, BABY_RENTAL_DURATION_MS);

  // Halfway through 1 day: not ready to claim yet
  const halfDay = startMs + BABY_RENTAL_DURATION_MS / 2;
  const midStatus = getBabyRentalStatus(rented.createdRental!, halfDay);
  assert.equal(midStatus.isReady, false);
  assert.equal(Math.round(midStatus.progress * 100), 50);
  assert.equal(formatRentalRemaining(midStatus.remainingMs), '12j 00m 00d');

  const earlyClaim = claimBabyAnimalRental(
    bought.coins,
    rented.babyAnimalsOwned,
    rented.rentals,
    rented.createdRental!.id,
    halfDay,
  );
  assert.equal(earlyClaim.ok, false, 'Must not allow claiming before 1 full day passes');

  // After 1 full day (24 hours): claim +3000 Koin and Anak Hewan returns to ready pool
  const afterDay = startMs + BABY_RENTAL_DURATION_MS;
  const readyStatus = getBabyRentalStatus(rented.createdRental!, afterDay);
  assert.equal(readyStatus.isReady, true);
  assert.equal(formatRentalRemaining(readyStatus.remainingMs), 'Siap Klaim!');

  const claimed = claimBabyAnimalRental(
    bought.coins,
    rented.babyAnimalsOwned,
    rented.rentals,
    rented.createdRental!.id,
    afterDay,
  );
  assert.equal(claimed.ok, true);
  assert.equal(claimed.earnedCoins, 3000);
  assert.equal(claimed.coins, bought.coins + 3000);
  assert.equal(claimed.babyAnimalsOwned, 1, 'Returned Anak Hewan can be rented again');
  assert.equal(claimed.rentals.length, 0);

  // Enforces MAX_BABY_ANIMALS cap
  const maxed = buyBabyAnimal(99_999, MAX_BABY_ANIMALS, 0);
  assert.equal(maxed.ok, false);
});

test('Doping Daya Ledak (Diamond) boosts speed to 5x trained bar speed across Normal, Elite, and Master tiers', () => {
  assert.equal(DOPING_SPEED_MULTIPLIER, 5);
  const cases = [
    { label: 'Normal 1/9', training: {} },
    { label: 'Normal 9/9', training: { rabbit: { speed: 8, stamina: 8, burst: 8 } } },
    { label: 'Elite 9/9', training: { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 1 as const } } },
    { label: 'Master 9/9', training: { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 2 as const } } },
  ];

  for (const c of cases) {
    const runners = createInitialRunners('rabbit', () => 0.5, c.training);
    const rabbit = runners.find((r) => r.id === 'rabbit')!;
    const spec = ANIMAL_BY_ID.rabbit;
    const effective = getEffectiveAnimalStats(spec, rabbit.training, 20);

    // Measure normal sprint steady speed (no doping)
    const sprintRunners = createInitialRunners('rabbit', () => 0.5, c.training);
    const sprintRabbit = sprintRunners.find((r) => r.id === 'rabbit')!;
    for (let i = 0; i < 40; i++) {
      stepRunnerPhysics(sprintRabbit, 0.05, true, 1, i * 0.05, () => 0.5, 20);
    }

    // Activate doping and run 0.35s on a 20-screen track so it hits full 5x burst before finish
    assert.equal(activateRunnerDoping(rabbit, 5), true);
    for (let i = 0; i < 7; i++) {
      stepRunnerPhysics(rabbit, 0.05, false, 1, i * 0.05, () => 0.5, 20);
    }

    assert.ok(
      rabbit.speed >= effective.baseSpeed * 4.5,
      `${c.label}: expected doping speed (${rabbit.speed.toFixed(1)}) >= 4.5x baseSpeed (${(effective.baseSpeed * 4.5).toFixed(1)})`,
    );
    assert.ok(
      rabbit.speed > sprintRabbit.speed * 2.5,
      `${c.label}: doping speed (${rabbit.speed.toFixed(1)}) must massively beat normal sprint (${sprintRabbit.speed.toFixed(1)})`,
    );
  }
});

test('51% win / 49% lose balance, hidden AI diamond pacing, and single 2x/1.5x Boss AI after 5 races/lombas', () => {
  assert.equal(TARGET_WIN_RATE, 0.51);
  assert.equal(BOSS_UNLOCK_RACES, 5);
  assert.equal(BOSS_SIZE_MULTIPLIER, 2);
  assert.equal(BOSS_SPEED_MULTIPLIER, 1.5);

  // 1. Over 100 consecutive non-Solo races -> exact 51 wins and 49 losses
  let wins = 0;
  let losses = 0;
  for (let played = 0; played < 100; played++) {
    const out = getMatchTargetOutcome(played, wins);
    if (out === 'win') wins++;
    else losses++;
  }
  assert.equal(wins, 51, 'Cumulative 100-race balance must yield 51 wins');
  assert.equal(losses, 49, 'Cumulative 100-race balance must yield 49 losses');

  // 2. Boss spawns strictly once every 5th race (races 5, 10, 15, 20 -> totalRacesPlayed = 4, 9, 14, 19)
  const bossAppearances: number[] = [];
  for (let played = 0; played < 20; played++) {
    const spawns = shouldSpawnBoss(played);
    if (spawns) bossAppearances.push(played + 1);
  }
  assert.deepEqual(
    bossAppearances,
    [5, 10, 15, 20],
    'Boss must appear strictly on races 5, 10, 15, and 20 (once per 5 races)',
  );

  const nonBossRunners = createInitialRunners('rabbit', () => 0.5, {}, {}, 5, 3);
  assert.equal(nonBossRunners.filter((r) => r.isBoss).length, 0, 'Race 6 must NOT have a Boss');
  const preBossRunners = createInitialRunners('rabbit', () => 0.5, {}, {}, 3, 2);
  assert.equal(preBossRunners.filter((r) => r.isBoss).length, 0, 'Race 4 must NOT have a Boss');

  const bossRunners = createInitialRunners('rabbit', () => 0.5, {}, {}, 4, 2);
  const bosses = bossRunners.filter((r) => r.isBoss);
  assert.equal(bosses.length, 1, 'Must spawn strictly 1 Boss AI on race 5');
  assert.equal(bosses[0].isHuman, false, 'Boss must always be an AI runner');

  const bossRunners10 = createInitialRunners('rabbit', () => 0.5, {}, {}, 9, 5);
  assert.equal(bossRunners10.filter((r) => r.isBoss).length, 1, 'Must spawn strictly 1 Boss AI on race 10');

  // 3. Boss runs 1.5x faster than normal AI when both have identical bars (no stealth balance override)
  const normalAi = preBossRunners.find((r) => r.id === bosses[0].id)!;
  normalAi.secretTargetOutcome = undefined;
  const bossAi = { ...bosses[0], secretTargetOutcome: undefined };
  for (let i = 0; i < 40; i++) {
    stepRunnerPhysics(normalAi, 0.05, false, 1, i * 0.05, () => 0.5, 20);
    stepRunnerPhysics(bossAi, 0.05, false, 1, i * 0.05, () => 0.5, 20);
  }
  const speedRatio = bossAi.speed / normalAi.speed;
  assert.ok(
    speedRatio >= 1.4 && speedRatio <= 1.6,
    `Boss speed (${bossAi.speed.toFixed(1)}) must be ~1.5x normal AI (${normalAi.speed.toFixed(1)}), got ${speedRatio.toFixed(2)}x`,
  );

  // 4. Stealth diamond pacer wins invisibly on scheduled 'lose' without showing doping effect,
  //    and yields cleanly on scheduled 'win'
  for (const scenario of [
    { played: 5, currentWins: 3, expected: 'lose' as const }, // (6*0.51)-3 = 0.06 < 0.5 -> lose
    { played: 6, currentWins: 3, expected: 'win' as const },  // (7*0.51)-3 = 0.57 >= 0.5 -> win
  ]) {
    assert.equal(getMatchTargetOutcome(scenario.played, scenario.currentWins), scenario.expected);
    const runners = createInitialRunners(
      'rabbit',
      () => 0.5,
      { rabbit: { speed: 8, stamina: 8, burst: 8, evolution: 2 } },
      {},
      scenario.played,
      scenario.currentWins,
    );
    const human = runners.find((r) => r.isHuman)!;
    const ais = runners.filter((r) => !r.isHuman);
    let finishCount = 0;
    let t = 0;
    for (let tick = 0; tick < 1200 && finishCount < 2; tick++) {
      t += 0.05;
      if (tick === 15) activateRunnerDoping(human, 5);
      if (stepRunnerPhysics(human, 0.05, true, finishCount + 1, t, () => 0.5, 5, human).crossedFinish) {
        finishCount++;
      }
      for (const ai of ais) {
        if (stepRunnerPhysics(ai, 0.05, true, finishCount + 1, t, () => 0.5, 5, human).crossedFinish) {
          finishCount++;
        }
        // Stealth balancing must never expose doping_boost effect on the runner
        assert.notEqual(ai.effect, 'doping_boost');
      }
    }
    const humanWon = human.finishOrder === 1;
    assert.equal(
      humanWon,
      scenario.expected === 'win',
      `Expected human ${scenario.expected} for scenario played=${scenario.played}, wins=${scenario.currentWins}`,
    );
  }
});






