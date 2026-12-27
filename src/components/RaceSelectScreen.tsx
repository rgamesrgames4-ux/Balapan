import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Play,
  Trophy,
} from 'lucide-react';
import { ANIMAL_BY_ID } from '../game/animals';
import {
  getTrackConfig,
  LOMBA_MODE_ID,
  LOMBA_RACE_MODE,
  RACE_MODE_BY_ID,
  REGULAR_RACE_MODES,
  SOLO_LOSE_COINS,
  SOLO_MODE_ID,
  SOLO_RACE_MODE,
  SOLO_WIN_COINS,
  TOTAL_CUP_RACES,
} from '../game/constants';
import { getLombaRunNumber, summarizeLombaLeaders } from '../game/rules';
import type {
  AnimalId,
  LombaRunRecord,
  RaceModeId,
  TrophyRank,
  TrophyRecord,
} from '../game/types';
import { AnimalAvatarSvg } from './AnimalAvatarSvg';

interface RaceSelectScreenProps {
  selectedAnimalId: AnimalId;
  selectedRaceMode: RaceModeId;
  coins: number;
  lombaRuns: readonly LombaRunRecord[];
  trophies: readonly TrophyRecord[];
  onSelectMode: (modeId: RaceModeId) => void;
  onLaunchRace: (modeId: RaceModeId) => void;
  onBack: () => void;
}

type PanelId = 'tracks' | 'lomba' | 'trophies';

const PANEL_ORDER: readonly PanelId[] = ['tracks', 'lomba', 'trophies'];
const MAX_BARS = 7;

function TrophyCupSvg({ rank, size = 44 }: { rank: TrophyRank; size?: number }) {
  const palette =
    rank === 1
      ? {
          main: '#FACC15',
          shade: '#CA8A04',
          shine: '#FEF08A',
          base: '#78350F',
          text: '#18151E',
        }
      : rank === 2
        ? {
            main: '#E2E8F0',
            shade: '#94A3B8',
            shine: '#FFFFFF',
            base: '#334155',
            text: '#18151E',
          }
        : {
            main: '#F59E0B',
            shade: '#B45309',
            shine: '#FDE68A',
            base: '#451A03',
            text: '#18151E',
          };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 11H7C6.5 18 9 23 14 23"
        stroke={palette.shade}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36 11H41C41.5 18 39 23 34 23"
        stroke={palette.shade}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 7H36V19C36 26.2 30.8 31 24 31C17.2 31 12 26.2 12 19V7Z"
        fill={palette.main}
        stroke="#18151E"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 10.5H20V20.5C20 22.8 18.5 24.5 16.5 25.5V10.5Z"
        fill={palette.shine}
        opacity="0.7"
      />
      <rect
        x="20.5"
        y="30.5"
        width="7"
        height="6.5"
        fill={palette.shade}
        stroke="#18151E"
        strokeWidth="2.2"
      />
      <rect
        x="13"
        y="37"
        width="22"
        height="6.5"
        rx="2.5"
        fill={palette.base}
        stroke="#18151E"
        strokeWidth="2.4"
      />
      <text
        x="24"
        y="22.5"
        textAnchor="middle"
        fill={palette.text}
        fontSize="13"
        fontWeight="900"
        fontFamily="Outfit, sans-serif"
      >
        {rank}
      </text>
    </svg>
  );
}

const RANK_STYLE: Record<
  TrophyRank,
  { badge: string; border: string; label: string; badgeText: string; shortLabel: string }
> = {
  1: {
    badge: '#FACC15',
    border: '#FACC15',
    label: 'JUARA 1 · EMAS',
    shortLabel: 'Juara 1',
    badgeText: '#18151E',
  },
  2: {
    badge: '#E2E8F0',
    border: '#CBD5E1',
    label: 'JUARA 2 · PERAK',
    shortLabel: 'Juara 2',
    badgeText: '#18151E',
  },
  3: {
    badge: '#F59E0B',
    border: '#F59E0B',
    label: 'JUARA 3 · PERUNGGU',
    shortLabel: 'Juara 3',
    badgeText: '#18151E',
  },
};

export function RaceSelectScreen({
  selectedAnimalId,
  selectedRaceMode,
  coins,
  lombaRuns,
  trophies,
  onSelectMode,
  onLaunchRace,
  onBack,
}: RaceSelectScreenProps) {
  const animal = ANIMAL_BY_ID[selectedAnimalId];
  const activeMode = RACE_MODE_BY_ID[selectedRaceMode];
  const nextLombaLap = getLombaRunNumber(lombaRuns);
  const lombaLeaders = summarizeLombaLeaders(lombaRuns);

  const [activePanel, setActivePanel] = useState<PanelId>('tracks');
  const [trophyFilter, setTrophyFilter] = useState<'all' | 'p1' | 'ai'>('all');
  const swipeContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollToPanel = (panel: PanelId) => {
    setActivePanel(panel);
    const el = swipeContainerRef.current;
    if (!el) return;
    const idx = PANEL_ORDER.indexOf(panel);
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: 'smooth',
    });
  };

  const handleSwipeScroll = () => {
    const el = swipeContainerRef.current;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.max(
      0,
      Math.min(PANEL_ORDER.length - 1, Math.round(el.scrollLeft / el.clientWidth)),
    );
    const next = PANEL_ORDER[idx];
    if (next !== activePanel) {
      setActivePanel(next);
    }
  };

  const orderedTrophies = [...trophies].reverse();
  const p1TrophyCount = trophies.filter((t) => !t.isAi).length;
  const aiTrophyCount = trophies.filter((t) => Boolean(t.isAi)).length;
  const visibleTrophies = orderedTrophies.filter((t) => {
    if (trophyFilter === 'p1') return !t.isAi;
    if (trophyFilter === 'ai') return Boolean(t.isAi);
    return true;
  });
  const isLombaCta = activePanel !== 'tracks' || activeMode.isLomba;

  const headerTitle =
    activePanel === 'trophies'
      ? 'KOLEKSI PIALA'
      : activePanel === 'lomba'
        ? 'LINTASAN LOMBA'
        : 'PILIHAN BALAPAN';

  const headerSubtitle =
    activePanel === 'trophies'
      ? `P1: ${p1TrophyCount} · AI: ${aiTrophyCount}`
      : activePanel === 'lomba'
        ? `Sudah Lari: ${lombaRuns.length}/${TOTAL_CUP_RACES}x`
        : `P1: ${animal.name}`;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col px-2.5 py-2 sm:p-5 overflow-hidden bg-[#18151E]/95"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pilihan Lintasan, Tab Lomba, dan Koleksi Piala"
    >
      {/* Top Bar */}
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
          <h1 className="font-display text-[12px] sm:text-base font-black text-white tracking-wide whitespace-nowrap leading-tight">
            {headerTitle}
          </h1>
          <span className="text-[10px] sm:text-xs font-extrabold text-[#FACC15] leading-tight whitespace-nowrap truncate max-w-full">
            {headerSubtitle}
          </span>
        </div>

        <div className="px-2 py-1 rounded-lg bg-[#221D2B] border-2 border-[#FACC15] font-mono-num text-[10px] sm:text-xs font-extrabold text-[#FACC15] whitespace-nowrap shrink-0">
          Koin: {Math.round(coins)}
        </div>
      </div>

      {/* 3-Tab Swipe Switcher: Lintasan | Lomba | Piala */}
      <div className="w-full max-w-3xl mx-auto mt-2 shrink-0">
        <div
          role="tablist"
          aria-label="Geser antara Lintasan, Lomba, dan Piala"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#221D2B] border-2 border-[#3C334E]"
        >
          <button
            type="button"
            role="tab"
            data-testid="tab-tracks"
            aria-selected={activePanel === 'tracks'}
            onClick={() => scrollToPanel('tracks')}
            className={`h-8 sm:h-9 px-1.5 rounded-lg font-display text-[10.5px] sm:text-xs font-black flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              activePanel === 'tracks'
                ? 'bg-[#E11D48] text-white border border-[#18151E] shadow-[0_2px_0_#18151E]'
                : 'text-[#C4B8D9] hover:text-white'
            }`}
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            <span>Lintasan</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-lomba"
            aria-selected={activePanel === 'lomba'}
            onClick={() => scrollToPanel('lomba')}
            className={`h-8 sm:h-9 px-1.5 rounded-lg font-display text-[10.5px] sm:text-xs font-black flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              activePanel === 'lomba'
                ? 'bg-[#FACC15] text-[#18151E] border border-[#18151E] shadow-[0_2px_0_#18151E]'
                : 'text-[#C4B8D9] hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Lomba ({lombaRuns.length}/5)</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-trophies"
            aria-selected={activePanel === 'trophies'}
            onClick={() => scrollToPanel('trophies')}
            className={`h-8 sm:h-9 px-1.5 rounded-lg font-display text-[10.5px] sm:text-xs font-black flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
              activePanel === 'trophies'
                ? 'bg-[#F59E0B] text-[#18151E] border border-[#18151E] shadow-[0_2px_0_#18151E]'
                : 'text-[#C4B8D9] hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Piala ({trophies.length})</span>
          </button>
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#A89BBF] px-1">
          <span className="flex items-center gap-0.5">
            {activePanel === 'tracks' ? (
              <span>7 lintasan + Solo 1v1 + Lintasan Lomba</span>
            ) : (
              <>
                <ChevronLeft className="w-3 h-3 text-[#FACC15]" />
                <span>
                  {activePanel === 'lomba' ? 'Geser kanan: Lintasan' : 'Geser kanan: Lomba'}
                </span>
              </>
            )}
          </span>
          <span className="flex items-center gap-0.5 text-[#FACC15]">
            {activePanel === 'trophies' ? (
              <span>Khusus Piala Lomba 5x Lari</span>
            ) : (
              <>
                <span>
                  {activePanel === 'tracks' ? 'Geser kiri: Lomba & Piala' : 'Geser kiri: Lihat Piala'}
                </span>
                <ChevronRight className="w-3 h-3" />
              </>
            )}
          </span>
        </div>
      </div>

      {/* Horizontal 3-Panel Swipe Track */}
      <div
        ref={swipeContainerRef}
        onScroll={handleSwipeScroll}
        className="w-full max-w-3xl mx-auto mt-1.5 flex-1 min-h-0 flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {/* PANEL 1 (LEFT): 6 Regular Tracks + Lintasan Lomba (5x Lari) at bottom below 7-screen track */}
        <section
          aria-label="Panel Pilih Lintasan"
          className="w-full shrink-0 snap-center flex flex-col min-h-0 overflow-y-auto pr-0.5 pb-1"
        >
          {/* Compact P1 Strip */}
          <div className="rounded-xl bg-[#221D2B] border-2 border-[#3C334E] px-2.5 py-1.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AnimalAvatarSvg
                id={animal.id}
                lane={animal.lane}
                laneColor={animal.laneColor}
                size={34}
              />
              <div className="min-w-0 leading-tight">
                <div className="text-[9.5px] font-extrabold text-[#EC4899] tracking-wide">
                  PLAYER 1 · JALUR {animal.lane}
                </div>
                <div className="font-display text-xs sm:text-sm font-black text-white truncate">
                  {activeMode.isSolo ? `${animal.name} vs Hewan Putih (1v1)` : `${animal.name} vs 7 AI`}
                </div>
              </div>
            </div>
            <div className="text-right leading-tight shrink-0">
              <div className="text-[9.5px] font-bold text-[#A89BBF]">
                {activeMode.isLomba
                  ? `LAP LOMBA ${nextLombaLap}/${TOTAL_CUP_RACES}`
                  : activeMode.isSolo
                    ? 'DUEL SOLO 1v1'
                    : 'BALAPAN BIASA'}
              </div>
              <div
                className="font-display text-xs sm:text-sm font-black font-mono-num"
                style={{ color: activeMode.accentColor }}
              >
                {activeMode.isLomba ? '5x LARI' : `${activeMode.screens} LAYAR`}
              </div>
            </div>
          </div>

          {/* 7 Regular Track Cards (1..7 + 20-Screen Ultra) + Lintasan Lomba at very bottom */}
          <div
            className="mt-2 grid grid-cols-2 gap-1.5 sm:gap-2.5"
            role="radiogroup"
            aria-label="Daftar Pilihan Lintasan Balapan dan Lintasan Lomba"
          >
            {REGULAR_RACE_MODES.map((mode) => {
              const selected = mode.id === selectedRaceMode;
              const track = getTrackConfig(mode.screens);
              const isUltraLong = mode.id === 'sangat_panjang';
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`track-card-${mode.id}`}
                  onClick={() => onSelectMode(mode.id)}
                  className={`relative rounded-xl p-2 sm:p-3 text-left border-2 transition-colors cursor-pointer flex flex-col justify-between ${
                    isUltraLong ? 'col-span-2' : ''
                  } ${
                    selected
                      ? 'bg-[#2C243D] border-[#FACC15] shadow-[0_0_0_2px_rgba(250,204,21,0.3)]'
                      : isUltraLong
                        ? 'bg-[#251C36] border-[#A855F7]/70 hover:border-[#C084FC]'
                        : 'bg-[#221D2B] border-[#3C334E] hover:border-[#6E5E91]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 rounded-md text-[9.5px] sm:text-[10.5px] font-black font-mono-num text-[#18151E] leading-none"
                          style={{ backgroundColor: mode.accentColor }}
                        >
                          {mode.badge}
                        </span>
                        {isUltraLong && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#18151E] border border-[#C084FC]/60 text-[9px] font-black text-[#E9D5FF] leading-none">
                            ARENA EVOLUSI
                          </span>
                        )}
                      </div>
                      {selected ? (
                        <span className="w-4 h-4 rounded-full bg-[#FACC15] text-[#18151E] flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                        </span>
                      ) : (
                        <Flag className="w-3.5 h-3.5 text-[#6D5F8A] shrink-0" />
                      )}
                    </div>

                    <h2 className="mt-1 font-display text-[11.5px] sm:text-sm font-black text-white leading-tight">
                      {mode.name}
                    </h2>
                    <p className="mt-0.5 text-[9.5px] sm:text-[11px] font-semibold text-[#C4B8D9] leading-tight">
                      {mode.desc}
                    </p>
                  </div>

                  <div className="mt-1.5">
                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold text-[#A89BBF] mb-1">
                      <span>Jarak</span>
                      <span className="font-mono-num text-white">
                        {Math.round(track.raceDistance).toLocaleString('id-ID')}m
                      </span>
                    </div>
                    {isUltraLong ? (
                      <div className="grid grid-cols-10 gap-0.5 h-1.5">
                        {Array.from({ length: 10 }, (_, i) => (
                          <span
                            key={i}
                            className="rounded-sm"
                            style={{ backgroundColor: mode.accentColor }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-7 gap-0.5 h-1.5">
                        {Array.from({ length: MAX_BARS }, (_, i) => (
                          <span
                            key={i}
                            className="rounded-sm"
                            style={{
                              backgroundColor:
                                i < mode.screens ? mode.accentColor : '#14111A',
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}

            {/* DEDICATED LINTASAN SOLO (1v1 · 3 LAYAR · HEWAN PUTIH POLOS) */}
            <button
              type="button"
              role="radio"
              aria-checked={selectedRaceMode === SOLO_MODE_ID}
              data-testid="track-card-solo"
              onClick={() => onSelectMode(SOLO_MODE_ID)}
              className={`col-span-2 rounded-xl p-2.5 sm:p-3 text-left border-2 transition-colors cursor-pointer ${
                selectedRaceMode === SOLO_MODE_ID
                  ? 'bg-[#2C283A] border-[#FFFFFF] shadow-[0_0_0_2px_rgba(255,255,255,0.3)]'
                  : 'bg-[#221F2E] border-[#94A3B8]/65 hover:border-[#FFFFFF]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-white text-[#18151E] text-[10px] sm:text-[11px] font-black font-mono-num leading-none">
                    {SOLO_RACE_MODE.badge}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#18151E] border border-white/40 text-[9.5px] font-black text-white leading-none">
                    2 HEWAN (1v1)
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#18151E] border border-[#94A3B8]/50 text-[9px] font-bold text-[#CBD5E1] leading-none">
                    TANPA REKOR AI
                  </span>
                </div>
                {selectedRaceMode === SOLO_MODE_ID ? (
                  <span className="w-5 h-5 rounded-full bg-white text-[#18151E] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3.5]" />
                  </span>
                ) : (
                  <Flag className="w-4 h-4 text-[#CBD5E1] shrink-0" />
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <AnimalAvatarSvg
                    id={animal.id}
                    lane={6}
                    laneColor="#FFFFFF"
                    size={36}
                    isSoloWhite
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-black text-white leading-tight">
                      {SOLO_RACE_MODE.name} (1v1 vs Hewan Putih)
                    </h2>
                    <p className="text-[10px] sm:text-xs font-semibold text-[#CBD5E1] leading-tight mt-0.5">
                      Lawan hewan putih polos di luar daftar · Jarak 3 layar (
                      {Math.round(getTrackConfig(SOLO_RACE_MODE.screens).raceDistance).toLocaleString('id-ID')}m)
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 text-center">
                <div className="rounded-lg bg-[#18151E]/90 border border-[#4ADE80]/50 px-2 py-1">
                  <div className="text-[8.5px] font-black text-[#4ADE80]">MENANG SOLO</div>
                  <div className="text-[10.5px] font-mono-num font-black text-white">
                    +{SOLO_WIN_COINS} Koin
                  </div>
                </div>
                <div className="rounded-lg bg-[#18151E]/90 border border-[#94A3B8]/45 px-2 py-1">
                  <div className="text-[8.5px] font-black text-[#CBD5E1]">KALAH SOLO</div>
                  <div className="text-[10.5px] font-mono-num font-black text-white">
                    +{SOLO_LOSE_COINS} Koin
                  </div>
                </div>
              </div>
            </button>

            {/* DEDICATED LINTASAN LOMBA (5x LARI) AT THE VERY BOTTOM BELOW 7-SCREEN TRACK */}
            <div
              role="radio"
              tabIndex={0}
              aria-checked={selectedRaceMode === LOMBA_MODE_ID}
              data-testid="track-card-lomba"
              onClick={() => onSelectMode(LOMBA_MODE_ID)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMode(LOMBA_MODE_ID);
                }
              }}
              className={`col-span-2 rounded-xl p-2.5 sm:p-3.5 text-left border-2 transition-colors cursor-pointer ${
                selectedRaceMode === LOMBA_MODE_ID
                  ? 'bg-[#352A16] border-[#FACC15] shadow-[0_0_0_2px_rgba(250,204,21,0.35)]'
                  : 'bg-[#282118] border-[#785C22] hover:border-[#FACC15]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-[#FACC15] text-[#18151E] text-[10px] sm:text-[11px] font-black font-mono-num leading-none flex items-center gap-1">
                    <Trophy className="w-3 h-3" />
                    <span>{LOMBA_RACE_MODE.badge}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#18151E] border border-[#FACC15]/50 text-[9.5px] font-black font-mono-num text-[#FACC15] leading-none">
                    Lap {nextLombaLap}/{TOTAL_CUP_RACES}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMode(LOMBA_MODE_ID);
                    scrollToPanel('lomba');
                  }}
                  className="px-2 py-1 rounded-lg bg-[#18151E] hover:bg-[#2B2538] border border-[#FACC15]/70 text-[#FACC15] text-[9.5px] sm:text-[10px] font-extrabold flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Tab Lomba</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-black text-white leading-tight">
                    {LOMBA_RACE_MODE.name} (5x Lari)
                  </h2>
                  <p className="text-[10px] sm:text-xs font-semibold text-[#FDE68A]/90 leading-tight mt-0.5">
                    {LOMBA_RACE_MODE.desc} · Sudah lari {lombaRuns.length}/{TOTAL_CUP_RACES} kali
                  </p>
                </div>
                {selectedRaceMode === LOMBA_MODE_ID && (
                  <span className="w-5 h-5 rounded-full bg-[#FACC15] text-[#18151E] flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3.5]" />
                  </span>
                )}
              </div>

              {/* 5x Lari Progress Bar */}
              <div className="mt-2 grid grid-cols-5 gap-1">
                {Array.from({ length: TOTAL_CUP_RACES }, (_, i) => {
                  const run = lombaRuns[i];
                  return (
                    <div
                      key={i}
                      className={`h-5 rounded-md border text-[9px] font-mono-num font-black flex items-center justify-center ${
                        run
                          ? 'bg-[#FACC15] border-[#18151E] text-[#18151E]'
                          : i === lombaRuns.length
                            ? 'bg-[#18151E] border-[#FACC15] text-[#FACC15]'
                            : 'bg-[#18151E]/70 border-[#4F4469] text-[#8E82A6]'
                      }`}
                    >
                      {run ? `L${i + 1} #${run.playerRank}` : `LAP ${i + 1}`}
                    </div>
                  );
                })}
              </div>

              {/* Hadiah Juara Lomba: Piala + Koin + Diamond */}
              <div
                data-testid="lomba-card-prizes"
                className="mt-2 grid grid-cols-3 gap-1 text-center"
              >
                <div className="rounded-md bg-[#18151E]/90 border border-[#FACC15]/50 px-1 py-1">
                  <div className="text-[8.5px] font-black text-[#FACC15]">JUARA 1</div>
                  <div className="text-[9px] font-mono-num font-black text-white whitespace-nowrap">
                    3000 + 3💎
                  </div>
                </div>
                <div className="rounded-md bg-[#18151E]/90 border border-[#CBD5E1]/40 px-1 py-1">
                  <div className="text-[8.5px] font-black text-[#E2E8F0]">JUARA 2</div>
                  <div className="text-[9px] font-mono-num font-black text-white whitespace-nowrap">
                    2000 + 2💎
                  </div>
                </div>
                <div className="rounded-md bg-[#18151E]/90 border border-[#F59E0B]/45 px-1 py-1">
                  <div className="text-[8.5px] font-black text-[#FDBA74]">JUARA 3</div>
                  <div className="text-[9px] font-mono-num font-black text-white whitespace-nowrap">
                    1000 + 1💎
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PANEL 2 (MIDDLE): TAB LOMBA — Top Board with Runs Count & Juara 1/2/3 Animal Records */}
        <section
          aria-label="Panel Tab Lomba"
          data-testid="lomba-tab-panel"
          className="w-full shrink-0 snap-center flex flex-col min-h-0 overflow-y-auto px-0.5 pb-1"
        >
          {/* TOP SCOREBOARD AT TOP OF LOMBA SCREEN */}
          <div
            data-testid="lomba-top-board"
            className="rounded-xl bg-[#261F18] border-2 border-[#FACC15] p-2.5 sm:p-3 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[9.5px] font-black text-[#FACC15] tracking-wider">
                  CATATAN LOMBA · 5x LARI
                </div>
                <h2 className="font-display text-xs sm:text-sm font-black text-white leading-tight">
                  Lintasan Lomba (Lap {nextLombaLap}/{TOTAL_CUP_RACES})
                </h2>
              </div>
              <div
                data-testid="lomba-run-counter"
                className="px-2.5 py-1 rounded-lg bg-[#FACC15] text-[#18151E] font-mono-num text-[11px] sm:text-xs font-black whitespace-nowrap shrink-0"
              >
                Lari: {lombaRuns.length}/{TOTAL_CUP_RACES}x
              </div>
            </div>

            {/* Juara 1 (Nx) Nama Hewan | Juara 2 (Nx) Nama Hewan | Juara 3 (Nx) Nama Hewan */}
            <div className="mt-2.5 grid grid-cols-1 gap-1.5">
              {lombaLeaders.map((leader) => {
                const style = RANK_STYLE[leader.rank];
                const spec = leader.animalId ? ANIMAL_BY_ID[leader.animalId] : null;
                return (
                  <div
                    key={leader.rank}
                    data-testid={`lomba-leader-rank-${leader.rank}`}
                    className="rounded-lg bg-[#181420] border px-2.5 py-1.5 flex items-center justify-between gap-2"
                    style={{ borderColor: `${style.border}80` }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-2 py-0.5 rounded font-display text-[10px] sm:text-xs font-black whitespace-nowrap shrink-0"
                        style={{
                          backgroundColor: style.badge,
                          color: style.badgeText,
                        }}
                      >
                        {style.shortLabel} ({leader.count}x)
                      </span>
                      {spec ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AnimalAvatarSvg
                            id={spec.id}
                            lane={spec.lane}
                            laneColor={spec.laneColor}
                            size={24}
                          />
                          <span className="font-display text-xs sm:text-sm font-black text-white truncate">
                            {leader.animalName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-[#8E82A6]">
                          Belum ada
                        </span>
                      )}
                    </div>

                    <span className="text-[10px] font-mono-num font-extrabold text-[#C4B8D9] shrink-0">
                      {leader.count > 0 ? `${leader.count} kali` : '0 kali'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Hadiah Pemenang Lomba 5x Lari */}
            <div
              data-testid="lomba-tab-prizes"
              className="mt-2 pt-2 border-t border-white/10 grid grid-cols-3 gap-1.5 text-center"
            >
              <div className="rounded-lg bg-[#181420] border border-[#FACC15]/50 px-1.5 py-1">
                <div className="text-[8.5px] font-black text-[#FACC15]">PIALA J1</div>
                <div className="text-[9.5px] font-mono-num font-black text-[#4ADE80] whitespace-nowrap">
                  3000 Koin
                </div>
                <div className="text-[9px] font-mono-num font-black text-[#38BDF8]">
                  + 3 💎
                </div>
              </div>
              <div className="rounded-lg bg-[#181420] border border-[#CBD5E1]/40 px-1.5 py-1">
                <div className="text-[8.5px] font-black text-[#E2E8F0]">PIALA J2</div>
                <div className="text-[9.5px] font-mono-num font-black text-[#4ADE80] whitespace-nowrap">
                  2000 Koin
                </div>
                <div className="text-[9px] font-mono-num font-black text-[#38BDF8]">
                  + 2 💎
                </div>
              </div>
              <div className="rounded-lg bg-[#181420] border border-[#F59E0B]/45 px-1.5 py-1">
                <div className="text-[8.5px] font-black text-[#FDBA74]">PIALA J3</div>
                <div className="text-[9.5px] font-mono-num font-black text-[#4ADE80] whitespace-nowrap">
                  1000 Koin
                </div>
                <div className="text-[9px] font-mono-num font-black text-[#38BDF8]">
                  + 1 💎
                </div>
              </div>
            </div>
          </div>

          {/* 5-Lap Detailed Run Log */}
          <div className="mt-2 rounded-xl bg-[#221D2B] border-2 border-[#3C334E] p-2.5 sm:p-3 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-display text-xs font-black text-white">
                RIWAYAT 5 LAP LOMBA
              </span>
              <span className="text-[10px] font-bold text-[#A89BBF]">
                Sisa {TOTAL_CUP_RACES - lombaRuns.length}x lari lagi
              </span>
            </div>

            <div className="space-y-1.5">
              {Array.from({ length: TOTAL_CUP_RACES }, (_, idx) => {
                const lapNum = idx + 1;
                const run = lombaRuns[idx];
                const isNext = idx === lombaRuns.length;

                return (
                  <div
                    key={lapNum}
                    className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                      run
                        ? 'bg-[#181420] border-[#4F4469]'
                        : isNext
                          ? 'bg-[#2C2418] border-[#FACC15]'
                          : 'bg-[#181420]/60 border-[#2D263B]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] font-black whitespace-nowrap shrink-0 ${
                          run
                            ? 'bg-[#22C55E] text-[#18151E]'
                            : isNext
                              ? 'bg-[#FACC15] text-[#18151E]'
                              : 'bg-[#2B2538] text-[#8E82A6]'
                        }`}
                      >
                        LAP {lapNum}
                      </span>

                      {run ? (
                        <div className="text-[10px] sm:text-[11px] font-bold text-[#E2D9F0] truncate">
                          <span className="text-[#FACC15] font-black">1.</span>{' '}
                          {ANIMAL_BY_ID[run.first].shortName}{' '}
                          <span className="text-[#CBD5E1] font-black">2.</span>{' '}
                          {ANIMAL_BY_ID[run.second].shortName}{' '}
                          <span className="text-[#FDBA74] font-black">3.</span>{' '}
                          {ANIMAL_BY_ID[run.third].shortName}
                        </div>
                      ) : (
                        <span
                          className={`text-[10.5px] font-bold ${
                            isNext ? 'text-[#FACC15]' : 'text-[#766A91]'
                          }`}
                        >
                          {isNext ? 'Lomba berikutnya · Siap lari' : 'Menunggu lap sebelumnya'}
                        </span>
                      )}
                    </div>

                    {run && (
                      <span className="px-1.5 py-0.5 rounded bg-[#EC4899]/25 border border-[#EC4899]/60 text-[9.5px] font-mono-num font-black text-white whitespace-nowrap shrink-0">
                        P1 #{run.playerRank}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-2 text-[10px] font-semibold text-[#A89BBF] leading-snug">
              Setelah 5x lari selesai, Juara 1, 2, dan 3 terbanyak (baik{' '}
              <span className="text-[#EC4899] font-extrabold">P1</span> maupun{' '}
              <span className="text-[#38BDF8] font-extrabold">AI</span>) akan menerima{' '}
              <span className="text-[#FACC15] font-extrabold">Piala Lintasan Lomba</span> di Tab Piala.
            </p>
          </div>
        </section>

        {/* PANEL 3 (RIGHT): KOLEKSI PIALA (P1 + AI) */}
        <section
          aria-label="Panel Koleksi Piala"
          data-testid="trophy-cabinet-panel"
          className="w-full shrink-0 snap-center flex flex-col min-h-0 overflow-y-auto pl-0.5 pb-1"
        >
          {/* Trophy Summary */}
          <div className="rounded-xl bg-[#221D2B] border-2 border-[#3C334E] px-2.5 py-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9.5px] font-extrabold text-[#FACC15] tracking-wider">
                  LEMARI PIALA LOMBA (P1 & AI)
                </div>
                <div className="font-display text-xs sm:text-sm font-black text-white truncate">
                  Total: {trophies.length} Piala ·{' '}
                  <span className="text-[#EC4899]">P1: {p1TrophyCount}</span> ·{' '}
                  <span className="text-[#38BDF8]">AI: {aiTrophyCount}</span>
                </div>
              </div>
            </div>

            {/* Filter Switcher: Semua | Piala P1 | Piala AI */}
            <div className="mt-2 grid grid-cols-3 gap-1">
              <button
                type="button"
                data-testid="filter-trophies-all"
                onClick={() => setTrophyFilter('all')}
                className={`h-7 rounded-lg text-[10px] font-display font-black border cursor-pointer whitespace-nowrap ${
                  trophyFilter === 'all'
                    ? 'bg-[#FACC15] text-[#18151E] border-[#18151E]'
                    : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
                }`}
              >
                Semua ({trophies.length})
              </button>
              <button
                type="button"
                data-testid="filter-trophies-p1"
                onClick={() => setTrophyFilter('p1')}
                className={`h-7 rounded-lg text-[10px] font-display font-black border cursor-pointer whitespace-nowrap ${
                  trophyFilter === 'p1'
                    ? 'bg-[#EC4899] text-white border-[#18151E]'
                    : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
                }`}
              >
                Piala P1 ({p1TrophyCount})
              </button>
              <button
                type="button"
                data-testid="filter-trophies-ai"
                onClick={() => setTrophyFilter('ai')}
                className={`h-7 rounded-lg text-[10px] font-display font-black border cursor-pointer whitespace-nowrap ${
                  trophyFilter === 'ai'
                    ? 'bg-[#38BDF8] text-[#18151E] border-[#18151E]'
                    : 'bg-[#181420] text-[#C4B8D9] border-[#3C334E] hover:text-white'
                }`}
              >
                Piala AI ({aiTrophyCount})
              </button>
            </div>
          </div>

          {/* Multi-Trophy Grid (P1 + AI) */}
          {visibleTrophies.length === 0 ? (
            <div
              data-testid="trophy-empty-state"
              className="mt-2.5 flex-1 rounded-xl bg-[#221D2B] border-2 border-dashed border-[#4F4469] p-5 flex flex-col items-center justify-center text-center"
            >
              <Trophy className="w-10 h-10 text-[#6D5F8A]" />
              <div className="mt-2 font-display text-sm sm:text-base font-black text-white">
                {trophies.length === 0
                  ? 'Belum Ada Piala Lomba'
                  : trophyFilter === 'p1'
                    ? 'Belum Ada Piala P1'
                    : 'Belum Ada Piala AI'}
              </div>
              <p className="mt-1 text-[11px] sm:text-xs font-semibold text-[#C4B8D9] max-w-xs leading-relaxed">
                Ikuti <span className="text-[#FACC15] font-extrabold">Lintasan Lomba (5x Lari)</span>{' '}
                di bagian bawah daftar lintasan untuk mengumpulkan piala P1 dan AI!
              </p>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visibleTrophies.map((trophy, idx) => {
                const style = RANK_STYLE[trophy.rank];
                const winnerAnimal = ANIMAL_BY_ID[trophy.animalId];
                const serialNum = visibleTrophies.length - idx;
                const isAiTrophy = Boolean(trophy.isAi);

                return (
                  <div
                    key={trophy.id}
                    data-testid={`trophy-card-${idx}`}
                    data-owner={isAiTrophy ? 'ai' : 'p1'}
                    className={`rounded-xl border-2 p-2.5 flex items-center gap-2.5 ${
                      isAiTrophy ? 'bg-[#1B2230]' : 'bg-[#221D2B]'
                    }`}
                    style={{ borderColor: isAiTrophy ? '#38BDF8' : style.border }}
                  >
                    <TrophyCupSvg rank={trophy.rank} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-black leading-none whitespace-nowrap"
                            style={{
                              backgroundColor: style.badge,
                              color: style.badgeText,
                            }}
                          >
                            {style.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none whitespace-nowrap ${
                              isAiTrophy
                                ? 'bg-[#38BDF8] text-[#18151E]'
                                : 'bg-[#EC4899] text-white'
                            }`}
                          >
                            {isAiTrophy ? 'AI' : 'P1'}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono-num font-bold text-[#A89BBF]">
                          #{serialNum}
                        </span>
                      </div>

                      <h3 className="mt-1 font-display text-xs sm:text-sm font-black text-white leading-tight truncate">
                        {trophy.trophyName}
                      </h3>

                      <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                        <AnimalAvatarSvg
                          id={winnerAnimal.id}
                          lane={winnerAnimal.lane}
                          laneColor={winnerAnimal.laneColor}
                          size={20}
                        />
                        <span className="text-[10.5px] font-extrabold text-[#E2D9F0] truncate">
                          {winnerAnimal.name}
                          {trophy.winCount ? ` · ${trophy.winCount}x Juara ${trophy.rank}` : ''}
                        </span>
                      </div>

                      {trophy.ranksHistory.length > 0 && (
                        <div className="mt-1 flex items-center gap-1 flex-wrap">
                          {trophy.ranksHistory.map((r, rIdx) => (
                            <span
                              key={rIdx}
                              className={`px-1 py-0.5 rounded text-[9px] font-mono-num font-extrabold leading-none ${
                                r === trophy.rank
                                  ? 'bg-[#FACC15]/25 text-[#FACC15] border border-[#FACC15]/60'
                                  : 'bg-[#181420] text-[#A89BBF]'
                              }`}
                            >
                              #{r}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Primary Launch Button */}
      <div className="w-full max-w-3xl mx-auto mt-2 shrink-0">
        {isLombaCta ? (
          <button
            type="button"
            data-start="true"
            data-testid="launch-lomba-btn"
            onClick={() => onLaunchRace(LOMBA_MODE_ID)}
            className="w-full py-2.5 sm:py-3.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E] font-display text-sm sm:text-base font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] active:translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>
              MULAI LOMBA · LAP {nextLombaLap}/{TOTAL_CUP_RACES}
            </span>
          </button>
        ) : (
          <button
            type="button"
            data-start="true"
            data-testid="launch-race-btn"
            onClick={() => onLaunchRace(activeMode.id)}
            className={`w-full py-2.5 sm:py-3.5 px-4 rounded-xl font-display text-sm sm:text-base font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] active:translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              activeMode.isSolo
                ? 'bg-white hover:bg-[#E2E8F0] text-[#18151E]'
                : 'bg-[#E11D48] hover:bg-[#F43F5E] text-white'
            }`}
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>
              {activeMode.isSolo
                ? `MULAI SOLO 1v1 · ${activeMode.screens} LAYAR`
                : `MULAI · ${activeMode.name.toUpperCase()} (${activeMode.screens} LAYAR)`}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
