import { Dumbbell, Home, Play, User } from 'lucide-react';
import { ANIMALS, ANIMAL_BY_ID } from '../game/animals';
import {
  EVOLUTION_META,
  getAnimalTraining,
  getEvolutionTier,
  getStatBarSlotStyle,
  TOTAL_STAT_BARS,
} from '../game/rules';
import type { AnimalId, EvolutionTier, TrainingMap } from '../game/types';
import { AnimalAvatarSvg } from './AnimalAvatarSvg';

interface TitleScreenProps {
  playerName: string;
  selectedAnimalId: AnimalId;
  coins: number;
  bestCoins: number;
  diamonds: number;
  wins: number;
  training: TrainingMap;
  aiTraining: TrainingMap;
  onSelectAnimal: (id: AnimalId) => void;
  onStartRace: () => void;
  onOpenTraining: () => void;
  onReturnHome: () => void;
}

const BAR_SLOTS = Array.from({ length: TOTAL_STAT_BARS }, (_, i) => i + 1);

function StatDots({
  baseValue,
  bonusValue,
  evolution,
  color,
}: {
  baseValue: number;
  bonusValue: number;
  evolution: EvolutionTier;
  color: string;
}) {
  const filled = Math.min(TOTAL_STAT_BARS, baseValue + bonusValue);
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-1" aria-hidden="true">
        {BAR_SLOTS.map((n) => {
          const slotStyle = getStatBarSlotStyle(evolution, n, filled, color);
          return (
            <span
              key={n}
              data-bar-kind={slotStyle.kind}
              className="h-2.5 w-3 sm:w-3.5 rounded-[2px] border"
              style={{
                background: slotStyle.background,
                borderColor: slotStyle.borderColor,
              }}
            />
          );
        })}
      </div>
      <span className="font-mono-num text-[10px] font-black text-[#C4B8D9] w-6 text-right">
        {filled}/{TOTAL_STAT_BARS}
      </span>
    </div>
  );
}

export function TitleScreen({
  playerName,
  selectedAnimalId,
  coins,
  bestCoins,
  diamonds,
  wins,
  training,
  aiTraining,
  onSelectAnimal,
  onStartRace,
  onOpenTraining,
  onReturnHome,
}: TitleScreenProps) {
  const selected = ANIMAL_BY_ID[selectedAnimalId];
  const selectedTraining = getAnimalTraining(training, selectedAnimalId);
  const selectedEvo = getEvolutionTier(selectedTraining);
  const selectedEvoMeta = EVOLUTION_META[selectedEvo];

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between px-2.5 py-2 sm:p-5 overflow-y-auto bg-[#18151E]/72"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Hewan Player 1 dan Mulai Balapan"
    >
      {/* Top Safe Region: Bespoke Inline SVG Title Lockup + Clean Unboxed Metadata */}
      <div className="w-full max-w-5xl mx-auto flex flex-col items-center text-center pt-0.5 sm:pt-2">
        <svg
          viewBox="0 0 460 88"
          className="w-full max-w-[255px] sm:max-w-[420px] h-auto"
          role="img"
          aria-label="Balapan Hewan"
        >
          {/* Ribbon plaque */}
          <rect
            x="14"
            y="8"
            width="432"
            height="64"
            rx="16"
            fill="#E11D48"
            stroke="#18151E"
            strokeWidth="6"
          />
          <rect
            x="22"
            y="14"
            width="416"
            height="14"
            rx="7"
            fill="#FB7185"
            opacity="0.45"
          />
          {/* Checkered accents left & right */}
          <g fill="#FFFFFF">
            <rect x="28" y="24" width="8" height="8" />
            <rect x="36" y="32" width="8" height="8" />
            <rect x="28" y="40" width="8" height="8" />
            <rect x="36" y="48" width="8" height="8" />
            <rect x="416" y="24" width="8" height="8" />
            <rect x="424" y="32" width="8" height="8" />
            <rect x="416" y="40" width="8" height="8" />
            <rect x="424" y="48" width="8" height="8" />
          </g>
          <text
            x="230"
            y="50"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#18151E"
            strokeWidth="6"
            paintOrder="stroke fill"
            fontFamily="Outfit, sans-serif"
            fontSize="33"
            fontWeight="900"
            letterSpacing="1.2"
          >
            BALAPAN HEWAN
          </text>
          {/* Sub-plaque */}
          <rect
            x="126"
            y="60"
            width="208"
            height="24"
            rx="8"
            fill="#FACC15"
            stroke="#18151E"
            strokeWidth="4"
          />
          <text
            x="230"
            y="76"
            textAnchor="middle"
            fill="#18151E"
            fontFamily="Outfit, sans-serif"
            fontSize="12.5"
            fontWeight="900"
            letterSpacing="1"
          >
            1 MANUSIA VS 7 AI · 5 LAYAR
          </text>
        </svg>

        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] sm:text-sm font-semibold text-[#E2D9F0]">
          {/* Nama Pemain ditempatkan tepat di sebelah kiri Kotak Koin */}
          <span
            data-testid="title-player-name"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2B2538] border border-[#6E6089] font-display font-extrabold text-white max-w-[140px] sm:max-w-[180px]"
          >
            <User className="w-3 h-3 text-[#FACC15] shrink-0" />
            <span className="truncate">{playerName}</span>
          </span>

          {/* Kotak Koin */}
          <span
            data-testid="title-coin-box"
            className="px-2 py-0.5 rounded-md bg-[#221D2B] border-2 border-[#FACC15] font-mono-num font-black text-[#FACC15] whitespace-nowrap"
          >
            Koin: {Math.round(coins)}
          </span>

          <span aria-hidden="true" className="text-white/40">·</span>
          <span className="font-mono-num text-[#38BDF8]">💎 {Math.round(diamonds)}</span>
          <span aria-hidden="true" className="text-white/40">·</span>
          <span className="font-mono-num text-[#4ADE80]">Rekor: {Math.round(bestCoins)}</span>
          <span aria-hidden="true" className="text-white/40">·</span>
          <span className="font-mono-num text-[#FACC15]">Juara 1: {Math.round(wins)}x</span>

          <button
            type="button"
            data-testid="title-home-btn"
            onClick={onReturnHome}
            aria-label="Kembali ke Layar Home"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2B2538] hover:bg-[#3A324B] text-[#FACC15] text-[10px] sm:text-xs font-extrabold border border-[#4F4469] cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3 h-3 shrink-0" />
            <span>Home</span>
          </button>
        </div>
      </div>

      {/* Main Selection Panel: Choose Player 1 (Human), other 7 are AI */}
      <div className="w-full max-w-5xl mx-auto my-1.5 sm:my-3 grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-2 sm:gap-4 items-stretch">
        {/* 8-Animal Roster Grid (4x2 on all phones & desktop for zero scrolling!) */}
        <div className="rounded-2xl bg-[#221D2B] border-[3px] border-[#4A3F61] p-2 sm:p-4">
          <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2">
            <h2 className="font-display text-xs sm:text-base font-extrabold text-white">
              Pilih Player 1 (Manusia)
            </h2>
            <span className="text-[11px] sm:text-xs font-semibold text-[#C4B8D9] whitespace-nowrap">
              7 lainnya AI
            </span>
          </div>

          <div
            className="grid grid-cols-4 gap-1.5 sm:gap-2"
            role="radiogroup"
            aria-label="Daftar 8 Hewan Balapan"
          >
            {ANIMALS.map((animal) => {
              const isSelected = animal.id === selectedAnimalId;
              const animalTr = getAnimalTraining(isSelected ? training : aiTraining, animal.id);
              const evo = getEvolutionTier(animalTr);
              const evoMeta = EVOLUTION_META[evo];
              const totalLv = animalTr.speed + animalTr.stamina + animalTr.burst;
              return (
                <button
                  key={animal.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Jalur ${animal.lane} ${animal.name}, ${isSelected ? 'Player 1 Manusia' : 'Komputer AI'}`}
                  onClick={() => onSelectAnimal(animal.id)}
                  className={`relative flex flex-col items-center justify-center min-h-[70px] sm:min-h-[104px] p-1.5 sm:p-2.5 rounded-xl border-2 text-center transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
                    isSelected
                      ? 'bg-[#38284D] border-[#FACC15] scale-[1.02]'
                      : evo === 2
                        ? 'bg-[#2C1821] border-[#EF4444]/80 hover:border-[#FACC15]'
                        : evo === 1
                          ? 'bg-[#252C3B] border-[#CBD5E1]/80 hover:border-white'
                          : 'bg-[#191521] border-[#352E44] hover:border-[#6E6089]'
                  }`}
                >
                  {/* Top-left Evolution Badge OR Training Level Indicator */}
                  {evo > 0 ? (
                    <span
                      className="absolute top-1 left-1 px-1 py-0.5 rounded text-[8.5px] font-black leading-none border border-[#18151E]"
                      style={{
                        backgroundColor: evoMeta.badgeBg,
                        color: evoMeta.badgeText,
                      }}
                    >
                      {evoMeta.shortLabel}
                    </span>
                  ) : (
                    totalLv > 0 && (
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded text-[9px] font-black leading-none bg-[#FACC15] text-[#18151E] border border-[#18151E] font-mono-num">
                        +{totalLv}
                      </span>
                    )
                  )}

                  {/* Top-right Role Tag (P1 vs AI) */}
                  <span
                    className={`absolute top-1 right-1 px-1 py-0.5 rounded text-[9px] sm:text-[10px] font-black leading-none border border-[#18151E] ${
                      isSelected
                        ? 'bg-[#EC4899] text-white'
                        : 'bg-[#2D2738] text-[#A89BBF]'
                    }`}
                  >
                    {isSelected ? 'P1' : 'AI'}
                  </span>

                  <AnimalAvatarSvg
                    id={animal.id}
                    lane={animal.lane}
                    laneColor={animal.laneColor}
                    evolution={evo}
                    size={36}
                  />

                  <span className="mt-1 font-display text-[11px] sm:text-sm font-extrabold text-white whitespace-nowrap truncate max-w-full">
                    {animal.shortName}
                  </span>
                  <span className="hidden sm:block text-[11px] font-semibold text-[#C4B8D9] whitespace-nowrap">
                    {evo > 0 ? evoMeta.name : animal.archetypeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected P1 Preview & 2 Split Buttons (Balapan + Pelatihan) */}
        <div className="rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-3 sm:p-5 flex flex-col justify-between gap-2 sm:gap-3">
          <div>
            <div className="flex items-center gap-2.5 sm:gap-3">
              <AnimalAvatarSvg
                id={selected.id}
                lane={selected.lane}
                laneColor={selected.laneColor}
                evolution={selectedEvo}
                size={48}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-extrabold text-[#EC4899]">
                  <span>PLAYER 1 (MANUSIA) · JALUR {selected.lane}</span>
                  {selectedEvo > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[9.5px] font-black leading-none border border-[#18151E]"
                      style={{
                        backgroundColor: selectedEvoMeta.badgeBg,
                        color: selectedEvoMeta.badgeText,
                      }}
                    >
                      {selectedEvoMeta.name.toUpperCase()}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg sm:text-2xl font-black text-white leading-tight truncate">
                  {selected.name}
                </h3>
                <div className="text-[11px] sm:text-xs font-semibold text-[#C4B8D9]">
                  Gaya: {selected.archetypeLabel}
                </div>
              </div>
            </div>

            {/* Stat Bars with Training Bonus & Evolution Bar Colors */}
            <div className="mt-2 sm:mt-4 space-y-1.5 sm:space-y-2 text-[11px] sm:text-xs font-bold text-[#E2D9F0]">
              <div className="flex items-center justify-between gap-2">
                <span>Kecepatan</span>
                <StatDots
                  baseValue={selected.stats.speed}
                  bonusValue={selectedTraining.speed}
                  evolution={selectedEvo}
                  color="#3B82F6"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Stamina</span>
                <StatDots
                  baseValue={selected.stats.stamina}
                  bonusValue={selectedTraining.stamina}
                  evolution={selectedEvo}
                  color="#22C55E"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Daya Ledak</span>
                <StatDots
                  baseValue={selected.stats.burst}
                  bonusValue={selectedTraining.burst}
                  evolution={selectedEvo}
                  color="#FACC15"
                />
              </div>
            </div>

            {/* Signature Skill */}
            <div className="mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-white/10">
              <div className="text-[11px] sm:text-xs font-extrabold text-[#FACC15]">
                Jurus Spesial: {selected.skillName}
              </div>
              <p className="mt-0.5 text-[11px] sm:text-xs text-[#D5CBE6] leading-snug">
                {selected.skillDesc}
              </p>
            </div>
          </div>

          {/* Split 2-Button Action Row: 1. Balapan, 2. Pelatihan Hewan */}
          <div className="pt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onStartRace}
              className="py-3 sm:py-3.5 px-3 rounded-xl bg-[#E11D48] hover:bg-[#F43F5E] active:translate-y-0.5 text-white font-display text-sm sm:text-base font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>BALAPAN</span>
            </button>

            <button
              type="button"
              onClick={onOpenTraining}
              className="py-3 sm:py-3.5 px-3 rounded-xl bg-[#2A9D8F] hover:bg-[#34B3A4] active:translate-y-0.5 text-white font-display text-sm sm:text-base font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <Dumbbell className="w-4 h-4 shrink-0" />
              <span>PELATIHAN</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin: Single Flat Control-Hint Line */}
      <p className="w-full text-center text-[11px] sm:text-xs font-semibold text-[#C4B8D9]">
        Tahan Layar / PACU: Sprint · JURUS: Skill · P / Esc: Jeda
      </p>
    </div>
  );
}
