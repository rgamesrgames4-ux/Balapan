import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Heart,
  Play,
  Store,
  User,
  Zap,
} from 'lucide-react';
import { ANIMAL_BY_ID, ANIMALS } from '../game/animals';
import {
  type AiTrainingAction,
  type AiTrainingStepResult,
  BASE_STAT_BARS,
  countTotalDoping,
  EVOLUTION_META,
  getAiCoins,
  getAiDiamonds,
  getAiDopingInventory,
  getAnimalTraining,
  getEffectiveAnimalStats,
  getEvolutionTier,
  getFirstOwnedDoping,
  getStatBarSlotStyle,
  getTrainingCost,
  TOTAL_STAT_BARS,
} from '../game/rules';
import type {
  AiCoinsMap,
  AiDiamondsMap,
  AiDopingMap,
  AnimalId,
  DopingDuration,
  EvolutionTier,
  TrainingMap,
  TrainingStat,
} from '../game/types';
import { AnimalAvatarSvg } from './AnimalAvatarSvg';

interface TrainingScreenProps {
  selectedAnimalId: AnimalId;
  coins: number;
  diamonds: number;
  training: TrainingMap;
  aiTraining: TrainingMap;
  aiCoins: AiCoinsMap;
  aiDiamonds: AiDiamondsMap;
  aiDoping: AiDopingMap;
  equippedDoping: DopingDuration | null;
  onTrain: (
    animalId: AnimalId,
    stat: TrainingStat,
  ) => { ok: boolean; evolvedTo: EvolutionTier | null };
  onStepAiTraining: () => AiTrainingStepResult;
  onOpenMarket: () => void;
  onBack: () => void;
  onStartRace: () => void;
}

interface DrillConfig {
  stat: TrainingStat;
  number: number;
  title: string;
  subtitle: string;
  effectLabel: () => string;
  accentColor: string;
  buttonBg: string;
  Icon: typeof Gauge;
}

const NINE_SLOTS = Array.from({ length: TOTAL_STAT_BARS }, (_, i) => i + 1);

const STAT_META: Record<
  TrainingStat,
  { label: string; color: string; Icon: typeof Gauge }
> = {
  speed: { label: 'Kecepatan', color: '#3B82F6', Icon: Gauge },
  stamina: { label: 'Stamina', color: '#22C55E', Icon: Heart },
  burst: { label: 'Daya Ledak', color: '#FACC15', Icon: Zap },
};

export function TrainingScreen({
  selectedAnimalId,
  coins,
  diamonds,
  training,
  aiTraining,
  aiCoins,
  aiDiamonds,
  aiDoping,
  equippedDoping,
  onTrain,
  onStepAiTraining,
  onOpenMarket,
  onBack,
  onStartRace,
}: TrainingScreenProps) {
  const animal = ANIMAL_BY_ID[selectedAnimalId];
  const aiAnimals = ANIMALS.filter((a) => a.id !== selectedAnimalId);
  const levels = getAnimalTraining(training, selectedAnimalId);
  const p1Evo = getEvolutionTier(levels);
  const p1EvoMeta = EVOLUTION_META[p1Evo];
  const effective = getEffectiveAnimalStats(animal, levels);

  const [activePanel, setActivePanel] = useState<'human' | 'ai'>('human');
  const [lastTrained, setLastTrained] = useState<{
    stat: TrainingStat;
    label: string;
    tick: number;
  } | null>(null);
  const [lastAiActivity, setLastAiActivity] = useState<{
    animalId: AnimalId | null;
    stat: TrainingStat | null;
    newBars: number;
    action: AiTrainingAction;
    label: string;
    tick: number;
  } | null>(null);

  const swipeContainerRef = useRef<HTMLDivElement | null>(null);
  const onStepAiRef = useRef(onStepAiTraining);
  onStepAiRef.current = onStepAiTraining;

  // Live autonomous HARD AI training & market strategy ticks while viewing the AI panel
  useEffect(() => {
    if (activePanel !== 'ai') return;

    let cancelled = false;
    const triggerAiTick = () => {
      if (cancelled) return;
      const res = onStepAiRef.current();
      if (!res.changed || !res.animalId) return;
      const aiSpec = ANIMAL_BY_ID[res.animalId];
      const fallbackLabel =
        res.action === 'upgrade' && res.stat
          ? `${aiSpec.name} (AI HARD) melatih ${STAT_META[res.stat].label} → ${res.newBars}/${TOTAL_STAT_BARS} bar!`
          : `${aiSpec.name} (AI HARD) strategi otomatis +${res.costOrGain}`;
      setLastAiActivity({
        animalId: res.animalId,
        stat: res.stat,
        newBars: res.newBars,
        action: res.action,
        label: res.detailLabel || fallbackLabel,
        tick: Date.now(),
      });
    };

    // Trigger first autonomous move promptly so bar movement is immediately visible
    const initialTimer = window.setTimeout(triggerAiTick, 850);
    const intervalId = window.setInterval(triggerAiTick, 1750);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [activePanel]);

  const scrollToPanel = (panel: 'human' | 'ai') => {
    setActivePanel(panel);
    const el = swipeContainerRef.current;
    if (!el) return;
    el.scrollTo({
      left: panel === 'ai' ? el.clientWidth : 0,
      behavior: 'smooth',
    });
  };

  const handleSwipeScroll = () => {
    const el = swipeContainerRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextPanel: 'human' | 'ai' =
      el.scrollLeft > el.clientWidth * 0.45 ? 'ai' : 'human';
    if (nextPanel !== activePanel) {
      setActivePanel(nextPanel);
    }
  };

  const drills: DrillConfig[] = [
    {
      stat: 'speed',
      number: 1,
      title: 'Pelatihan 1 · Kecepatan',
      subtitle: '9 bar = 100% kecepatan penuh menuju finish',
      effectLabel: () =>
        `Kecepatan ${effective.speedPercent}% (${Math.round(effective.baseSpeed)} m/d)`,
      accentColor: '#3B82F6',
      buttonBg: 'bg-[#2563EB] hover:bg-[#3B82F6] text-white',
      Icon: Gauge,
    },
    {
      stat: 'stamina',
      number: 2,
      title: 'Pelatihan 2 · Stamina',
      subtitle:
        '9 bar = 100% semangat hingga finish; habis stamina berhenti & pulih 2 detik',
      effectLabel: () =>
        `Semangat ${effective.staminaPercent}% (${effective.neverExhausts ? 'Anti Loyo' : `~${Math.round(effective.enduranceDistance)}m`})`,
      accentColor: '#22C55E',
      buttonBg: 'bg-[#16A34A] hover:bg-[#22C55E] text-[#18151E]',
      Icon: Heart,
    },
    {
      stat: 'burst',
      number: 3,
      title: 'Pelatihan 3 · Daya Ledak',
      subtitle: 'Latihan akselerasi PACU & kekuatan JURUS lebih tinggi',
      effectLabel: () =>
        `Daya Ledak ${effective.burstPercent}% (+${Math.round(effective.sprintBonus)} m/d)`,
      accentColor: '#FACC15',
      buttonBg: 'bg-[#EAB308] hover:bg-[#FACC15] text-[#18151E]',
      Icon: Zap,
    },
  ];

  const handleDrillClick = (drill: DrillConfig) => {
    const res = onTrain(selectedAnimalId, drill.stat);
    if (res.ok) {
      if (res.evolvedTo) {
        const evoName = EVOLUTION_META[res.evolvedTo].name;
        setLastTrained({
          stat: drill.stat,
          label:
            res.evolvedTo === 2
              ? `🔥 ${animal.name} BEREVOLUSI ke ${evoName}! Bar 1 Merah + Emas!`
              : `✨ ${animal.name} BEREVOLUSI ke ${evoName}! Bar 1 Emas!`,
          tick: Date.now(),
        });
      } else {
        const nextBars = BASE_STAT_BARS + levels[drill.stat] + 1;
        setLastTrained({
          stat: drill.stat,
          label: `${animal.name} naik ${drill.title.split('· ')[1]} ke ${nextBars}/${TOTAL_STAT_BARS} bar!`,
          tick: Date.now(),
        });
      }
    }
  };

  const totalBarsFilled =
    BASE_STAT_BARS * 3 + levels.speed + levels.stamina + levels.burst;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col px-2.5 py-2 sm:p-5 overflow-hidden bg-[#18151E]/94"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pelatihan Hewan Manusia dan AI"
    >
      {/* Top Bar: Half-size Kembali, Single-Line PELATIHAN HEWAN + Subject below, Koin + Market Icon */}
      <div className="w-full max-w-3xl mx-auto flex items-center justify-between gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="h-7 sm:h-8 px-1.5 sm:px-2.5 rounded-lg bg-[#2B2538] hover:bg-[#3A324B] text-white border-2 border-[#4F4469] font-display text-[9.5px] sm:text-xs font-extrabold flex items-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3 h-3 shrink-0" />
          <span>Kembali</span>
        </button>

        <div className="flex flex-col items-center text-center min-w-0">
          <h1 className="font-display text-[11px] sm:text-base font-black text-white tracking-wide whitespace-nowrap leading-tight">
            PELATIHAN HEWAN
          </h1>
          <span
            className={`text-[10px] sm:text-xs font-extrabold leading-tight whitespace-nowrap truncate max-w-full ${
              activePanel === 'ai' ? 'text-[#38BDF8]' : 'text-[#FACC15]'
            }`}
          >
            {activePanel === 'ai' ? '7 Hewan AI · HARD' : animal.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="px-2 py-1 rounded-lg bg-[#221D2B] border-2 border-[#FACC15] font-mono-num text-[10px] sm:text-xs font-extrabold text-[#FACC15] whitespace-nowrap">
            Koin: {Math.round(coins)}
          </div>

          <button
            type="button"
            onClick={onOpenMarket}
            aria-label="Buka Market"
            title="Market (Tukar Stamina, Diamond & Doping)"
            className="h-8 px-2 sm:px-2.5 rounded-lg bg-[#0EA5E9] hover:bg-[#38BDF8] active:translate-y-0.5 text-[#18151E] border-2 border-[#18151E] shadow-[0_2px_0_#18151E] flex items-center justify-center gap-1 font-display text-[10px] sm:text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Market</span>
          </button>
        </div>
      </div>

      {/* Swipe Panel Switcher (Left = Human Control, Right = Autonomous AI Training) */}
      <div className="w-full max-w-3xl mx-auto mt-2 shrink-0">
        <div
          role="tablist"
          aria-label="Pilih Panel Pelatihan Manusia atau AI"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#221D2B] border-2 border-[#3C334E]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === 'human'}
            onClick={() => scrollToPanel('human')}
            className={`h-8 sm:h-9 px-2 rounded-lg font-display text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activePanel === 'human'
                ? 'bg-[#EC4899] text-white border border-[#18151E] shadow-[0_2px_0_#18151E]'
                : 'text-[#C4B8D9] hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Manusia ({animal.shortName})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activePanel === 'ai'}
            onClick={() => scrollToPanel('ai')}
            className={`h-8 sm:h-9 px-2 rounded-lg font-display text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activePanel === 'ai'
                ? 'bg-[#0EA5E9] text-[#18151E] border border-[#18151E] shadow-[0_2px_0_#18151E]'
                : 'text-[#C4B8D9] hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Pelatihan AI (7)</span>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                activePanel === 'ai'
                  ? 'bg-[#18151E] animate-pulse'
                  : 'bg-[#22C55E] animate-pulse'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#A89BBF] px-1">
          <span className="flex items-center gap-0.5">
            {activePanel === 'ai' ? (
              <>
                <ChevronLeft className="w-3 h-3 text-[#EC4899]" />
                <span>Geser kanan: Kontrol Manusia</span>
              </>
            ) : (
              <span>Kontrol penuh oleh Manusia (P1)</span>
            )}
          </span>
          <span className="flex items-center gap-0.5 text-[#38BDF8]">
            {activePanel === 'human' ? (
              <>
                <span>Geser kiri: Pelatihan AI</span>
                <ChevronRight className="w-3 h-3" />
              </>
            ) : (
              <span>Bar berubah otomatis oleh AI</span>
            )}
          </span>
        </div>
      </div>

      {/* Horizontal Swipeable 2-Panel Container: Left = Human, Right = AI */}
      <div
        ref={swipeContainerRef}
        onScroll={handleSwipeScroll}
        data-testid="training-swipe-container"
        className="w-full max-w-3xl mx-auto flex-1 min-h-0 mt-1.5 flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* PANEL 1 (LEFT): Human Controlled Training */}
        <section
          aria-label="Panel Pelatihan Hewan Manusia"
          className="w-full shrink-0 snap-center overflow-y-auto pr-0.5 pb-2 flex flex-col gap-2.5 sm:gap-3"
        >
          <div
            className="rounded-2xl bg-[#221D2B] border-[3px] p-3 sm:p-4 flex items-center justify-between gap-3"
            style={{ borderColor: p1EvoMeta.borderColor }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                key={lastTrained?.tick ?? 0}
                className={lastTrained ? 'transition-transform duration-150 -translate-y-1' : ''}
              >
                <AnimalAvatarSvg
                  id={animal.id}
                  lane={animal.lane}
                  laneColor={animal.laneColor}
                  size={50}
                  evolution={p1Evo}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-extrabold text-[#EC4899]">
                  <span>PLAYER 1 · JALUR {animal.lane}</span>
                  {p1Evo > 0 && (
                    <span
                      data-testid="p1-evolution-badge"
                      className="px-1.5 py-0.5 rounded text-[9px] font-black leading-none border border-[#18151E]"
                      style={{
                        backgroundColor: p1EvoMeta.badgeBg,
                        color: p1EvoMeta.badgeText,
                      }}
                    >
                      {p1Evo === 1 ? 'ELITE · PERAK' : 'MASTER'}
                    </span>
                  )}
                  {diamonds > 0 && (
                    <span className="text-[#38BDF8] font-mono-num">
                      · {Math.round(diamonds)} 💎
                    </span>
                  )}
                  {equippedDoping && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#18151E] text-[9px] font-black leading-none">
                      Doping {equippedDoping}d
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg sm:text-2xl font-black text-white leading-tight truncate">
                  {animal.name}
                </h2>
                <p className="text-[11px] sm:text-xs font-semibold text-[#C4B8D9] truncate">
                  {lastTrained
                    ? lastTrained.label
                    : p1Evo === 0
                      ? 'Maks semua 9/9 → Evolusi Elite (Perak)'
                      : p1Evo === 1
                        ? 'Elite Perak · Maks semua 9/9 → Evolusi Master (Merah)'
                        : p1Evo === 2
                          ? 'Master Merah · Maks semua 9/9 → Evolusi Putih'
                          : p1Evo === 3
                            ? 'Legenda Putih · Maks semua 9/9 → Evolusi Biru Terang'
                            : 'Biru Terang (Max) · Bar Biru Terang + Putih (500%)!'}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold text-[#A89BBF]">
                {p1Evo > 0 ? p1EvoMeta.shortLabel : 'TOTAL BAR'}
              </div>
              <div className="font-display text-lg sm:text-2xl font-black text-[#FACC15] font-mono-num">
                {totalBarsFilled}/{TOTAL_STAT_BARS * 3}
              </div>
            </div>
          </div>

          {/* 3 Human Training Drills: 1 Kecepatan (Biru), 2 Stamina (Hijau), 3 Daya Ledak (Kuning) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {drills.map((drill) => {
              const level = levels[drill.stat];
              const filledBars = BASE_STAT_BARS + level;
              const cost = getTrainingCost(level);
              const isMax = cost === null;
              const canAfford = cost !== null && coins >= cost;
              const Icon = drill.Icon;

              return (
                <div
                  key={drill.stat}
                  className="rounded-2xl bg-[#221D2B] border-2 border-[#3C334E] p-3 sm:p-4 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center border-2 border-[#18151E] shrink-0"
                          style={{
                            backgroundColor: drill.accentColor,
                            color: drill.stat === 'speed' ? '#FFFFFF' : '#18151E',
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-black text-white leading-tight truncate">
                            {drill.title}
                          </h3>
                          <span className="font-mono-num text-[11px] font-bold text-[#C4B8D9]">
                            {drill.effectLabel()}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-black text-[#FACC15] shrink-0">
                        {filledBars}/{TOTAL_STAT_BARS}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] sm:text-xs text-[#D5CBE6] leading-snug">
                      {drill.subtitle}
                    </p>

                    {/* 9 Stat Bars: Normal (color), Elite (Bar 1 Gold + Bars 2..9 Normal), Master (Bar 1 Red + Bars 2..9 Gold) */}
                    <div
                      className="mt-2.5 grid grid-cols-9 gap-1"
                      data-testid={`human-bars-${drill.stat}`}
                      aria-hidden="true"
                    >
                      {NINE_SLOTS.map((step) => {
                        const slotStyle = getStatBarSlotStyle(
                          p1Evo,
                          step,
                          filledBars,
                          drill.accentColor,
                        );
                        return (
                          <div
                            key={step}
                            data-bar-slot={step}
                            data-bar-kind={slotStyle.kind}
                            className="h-3 rounded-[2px] border transition-colors duration-300"
                            style={{
                              background: slotStyle.background,
                              borderColor: slotStyle.borderColor,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    aria-label={
                      isMax
                        ? `${drill.title} sudah maksimal`
                        : `Latih ${drill.title} biaya ${cost} koin`
                    }
                    onClick={() => handleDrillClick(drill)}
                    className={`w-full py-2.5 px-3 rounded-xl border-2 border-[#18151E] font-display text-xs sm:text-sm font-black whitespace-nowrap transition-transform cursor-pointer ${
                      isMax
                        ? 'bg-[#2B2538] text-[#4ADE80] cursor-default'
                        : canAfford
                          ? `${drill.buttonBg} shadow-[0_3px_0_#18151E] active:translate-y-0.5`
                          : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
                    }`}
                  >
                    {isMax
                      ? 'MAKSIMAL (9/9)'
                      : canAfford
                        ? `LATIH BAR ${filledBars + 1} · ${cost} Koin`
                        : `Bar ${filledBars + 1} · Koin Kurang (${cost})`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* PANEL 2 (RIGHT): Autonomous AI Training (All 7 AI Competitors, Bars Move Automatically by AI) */}
        <section
          aria-label="Panel Pelatihan Hewan AI"
          data-testid="ai-training-panel"
          className="w-full shrink-0 snap-center overflow-y-auto pl-0.5 pb-2 flex flex-col gap-2.5"
        >
          {/* AI Auto-Training Live Banner */}
          <div className="rounded-2xl bg-[#1F2433] border-2 border-[#0EA5E9] p-2.5 sm:p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#0EA5E9] text-[#18151E] border-2 border-[#18151E] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display text-xs sm:text-sm font-black text-white truncate">
                    PELATIHAN HEWAN AI
                  </span>
                  <span
                    data-testid="ai-hard-badge"
                    className="px-1.5 py-0.5 rounded bg-[#EF4444] text-[#FEF08A] text-[9px] font-black leading-none shrink-0 border border-[#18151E]"
                  >
                    AI HARD
                  </span>
                </div>
                <p
                  data-testid="ai-training-live-status"
                  className="text-[11px] font-bold text-[#7DD3FC] leading-snug line-clamp-2"
                >
                  {lastAiActivity
                    ? lastAiActivity.label
                    : 'AI Hard aktif melatih bar, jual bar, tukar diamond & beli doping!'}
                </p>
              </div>
            </div>
          </div>

          {/* 7 AI Animal Cards with Live Auto-Moving 9-Bar Meters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {aiAnimals.map((aiSpec) => {
              const aiLvl = getAnimalTraining(aiTraining, aiSpec.id);
              const aiEvo = getEvolutionTier(aiLvl);
              const aiEvoMeta = EVOLUTION_META[aiEvo];
              const aiEff = getEffectiveAnimalStats(aiSpec, aiLvl);
              const aiWallet = getAiCoins(aiCoins, aiSpec.id);
              const aiDia = getAiDiamonds(aiDiamonds, aiSpec.id);
              const aiInv = getAiDopingInventory(aiDoping, aiSpec.id);
              const aiDopingTotal = countTotalDoping(aiInv);
              const aiBestDoping = getFirstOwnedDoping(aiInv);
              const aiTotalBars =
                aiEff.speedBars + aiEff.staminaBars + aiEff.burstBars;
              const isJustUpdated = lastAiActivity?.animalId === aiSpec.id;
              const updatedStat = isJustUpdated ? lastAiActivity.stat : null;
              const highlightBorderColor =
                lastAiActivity?.action === 'buy_doping'
                  ? '#FACC15'
                  : lastAiActivity?.action === 'sell_bar'
                    ? '#F43F5E'
                    : lastAiActivity?.action === 'diamond_to_coins' ||
                        lastAiActivity?.action === 'buy_diamonds'
                      ? '#38BDF8'
                      : updatedStat
                        ? STAT_META[updatedStat].color
                        : '#38BDF8';

              const rows: Array<{
                stat: TrainingStat;
                bars: number;
                percent: number;
              }> = [
                { stat: 'speed', bars: aiEff.speedBars, percent: aiEff.speedPercent },
                { stat: 'stamina', bars: aiEff.staminaBars, percent: aiEff.staminaPercent },
                { stat: 'burst', bars: aiEff.burstBars, percent: aiEff.burstPercent },
              ];

              return (
                <div
                  key={aiSpec.id}
                  data-testid={`ai-card-${aiSpec.id}`}
                  data-evolution={aiEvo}
                  className="rounded-2xl bg-[#221D2B] border-2 p-2.5 sm:p-3 transition-colors duration-300"
                  style={{
                    borderColor: isJustUpdated
                      ? highlightBorderColor
                      : aiEvo > 0
                        ? aiEvoMeta.borderColor
                        : '#3C334E',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AnimalAvatarSvg
                        id={aiSpec.id}
                        lane={aiSpec.lane}
                        laneColor={aiSpec.laneColor}
                        size={38}
                        evolution={aiEvo}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display text-xs sm:text-sm font-black text-white truncate">
                            {aiSpec.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#2B2538] border border-[#4F4469] text-[9px] font-black text-[#38BDF8] shrink-0">
                            AI · J{aiSpec.lane}
                          </span>
                          {aiEvo > 0 && (
                            <span
                              data-testid={`ai-evo-badge-${aiSpec.id}`}
                              className="px-1.5 py-0.5 rounded text-[8.5px] font-black leading-none border border-[#18151E] shrink-0"
                              style={{
                                backgroundColor: aiEvoMeta.badgeBg,
                                color: aiEvoMeta.badgeText,
                              }}
                            >
                              {aiEvoMeta.shortLabel}
                            </span>
                          )}
                          {aiDopingTotal > 0 && aiBestDoping && (
                            <span
                              data-testid={`ai-doping-badge-${aiSpec.id}`}
                              className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#18151E] text-[8.5px] font-black leading-none border border-[#18151E] shrink-0"
                            >
                              ⚡{aiBestDoping}d{aiDopingTotal > 1 ? ` x${aiDopingTotal}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold text-[#A89BBF] font-mono-num">
                          <span>Koin: {aiWallet}</span>
                          {aiDia > 0 && (
                            <span className="text-[#38BDF8]">· {aiDia} 💎</span>
                          )}
                          {isJustUpdated && lastAiActivity?.action === 'upgrade' && (
                            <span className="text-[#4ADE80] font-black animate-pulse">
                              +1 BAR!
                            </span>
                          )}
                          {isJustUpdated && lastAiActivity?.action === 'sell_bar' && (
                            <span className="text-[#FB7185] font-black animate-pulse">
                              JUAL BAR
                            </span>
                          )}
                          {isJustUpdated && lastAiActivity?.action === 'buy_doping' && (
                            <span className="text-[#FACC15] font-black animate-pulse">
                              +DOPING!
                            </span>
                          )}
                          {isJustUpdated &&
                            (lastAiActivity?.action === 'diamond_to_coins' ||
                              lastAiActivity?.action === 'buy_diamonds') && (
                              <span className="text-[#38BDF8] font-black animate-pulse">
                                TUKAR 💎
                              </span>
                            )}
                          {isJustUpdated && lastAiActivity?.action === 'earn' && (
                            <span className="text-[#FACC15] font-black animate-pulse">
                              +650 KOIN
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[9px] font-bold text-[#A89BBF]">BAR</div>
                      <div
                        data-testid={`ai-total-${aiSpec.id}`}
                        className="font-mono-num text-xs sm:text-sm font-black text-[#FACC15]"
                      >
                        {aiTotalBars}/{TOTAL_STAT_BARS * 3}
                      </div>
                    </div>
                  </div>

                  {/* 3 Auto-Controlled 9-Bar Rows */}
                  <div className="flex flex-col gap-1.5">
                    {rows.map((row) => {
                      const meta = STAT_META[row.stat];
                      const isRowActive = updatedStat === row.stat;
                      const isRowUpgrade =
                        isRowActive && lastAiActivity?.action === 'upgrade';
                      const isRowSell =
                        isRowActive && lastAiActivity?.action === 'sell_bar';
                      return (
                        <div key={row.stat} className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between text-[10px] font-extrabold">
                            <span
                              className="flex items-center gap-1"
                              style={{
                                color: isRowSell
                                  ? '#FB7185'
                                  : isRowUpgrade
                                    ? meta.color
                                    : '#D5CBE6',
                              }}
                            >
                              <span>{meta.label}</span>
                              {isRowUpgrade && (
                                <span
                                  className="px-1 rounded text-[8.5px] font-black"
                                  style={{
                                    backgroundColor: meta.color,
                                    color: row.stat === 'speed' ? '#FFFFFF' : '#18151E',
                                  }}
                                >
                                  AI +1
                                </span>
                              )}
                              {isRowSell && (
                                <span className="px-1 rounded text-[8.5px] font-black bg-[#F43F5E] text-white">
                                  AI -1
                                </span>
                              )}
                            </span>
                            <span className="font-mono-num text-[#C4B8D9]">
                              {row.bars}/{TOTAL_STAT_BARS} · {row.percent}%
                            </span>
                          </div>
                          <div
                            className="grid grid-cols-9 gap-1"
                            data-testid={`ai-bars-${aiSpec.id}-${row.stat}`}
                            aria-hidden="true"
                          >
                            {NINE_SLOTS.map((step) => {
                              const slotStyle = getStatBarSlotStyle(
                                aiEvo,
                                step,
                                row.bars,
                                meta.color,
                              );
                              const isNewestSlot = isRowActive && step === row.bars;
                              return (
                                <div
                                  key={step}
                                  data-bar-slot={step}
                                  data-bar-kind={slotStyle.kind}
                                  className={`h-2.5 rounded-[2px] border transition-all duration-500 ${
                                    isNewestSlot ? 'scale-y-125 brightness-125' : ''
                                  }`}
                                  style={{
                                    background: slotStyle.background,
                                    borderColor: slotStyle.borderColor,
                                  }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Launch Bar */}
      <div className="w-full max-w-3xl mx-auto pt-1.5 flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="h-11 sm:h-12 px-3.5 sm:px-4 rounded-xl bg-[#2B2538] hover:bg-[#3A324B] text-white border-2 border-[#4F4469] font-display text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
        >
          Pilih Hewan Lain
        </button>

        <button
          type="button"
          data-start="true"
          onClick={onStartRace}
          className="flex-1 h-11 sm:h-12 px-5 rounded-xl bg-[#E11D48] hover:bg-[#F43F5E] active:translate-y-0.5 text-white font-display text-sm sm:text-base font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>MULAI BALAPAN</span>
        </button>
      </div>
    </div>
  );
}
