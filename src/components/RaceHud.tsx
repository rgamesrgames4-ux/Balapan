import { Volume2, VolumeX, Pause, Eye, Zap, Flame, Gem, Trophy } from 'lucide-react';
import { ANIMAL_BY_ID } from '../game/animals';
import { getTrackConfig, TOTAL_CUP_RACES } from '../game/constants';
import { summarizeLombaLeaders } from '../game/rules';
import type { CameraMode, DopingDuration, LombaRunRecord, RaceSnapshot } from '../game/types';

interface RaceHudTopBarProps {
  raceNumber: number;
  totalRaces: number;
  raceModeName: string;
  isLomba: boolean;
  isSolo?: boolean;
  coins: number;
  bestCoins: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export function RaceTopBar({
  raceNumber,
  totalRaces,
  raceModeName,
  isLomba,
  isSolo = false,
  coins,
  bestCoins,
  muted,
  onToggleMute,
  onPause,
}: RaceHudTopBarProps) {
  return (
    <header
      className="w-full px-2.5 pb-1.5 bg-[#FFFBEB] text-[#18151E] border-b-[3px] border-[#18151E] flex items-center justify-between gap-2 shrink-0"
      style={{ paddingTop: 'max(0.375rem, env(safe-area-inset-top))' }}
    >
      {/* Left: Lomba Lap, Solo 1v1, or Regular Track Plaque */}
      <div
        data-testid="hud-mode-badge"
        className={`px-2.5 sm:px-3 py-1 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-sm font-black whitespace-nowrap shrink-0 flex items-center gap-1 ${
          isLomba
            ? 'bg-[#FACC15] text-[#18151E]'
            : isSolo
              ? 'bg-white text-[#18151E]'
              : 'bg-[#E11D48] text-white'
        }`}
      >
        {isLomba && <Trophy className="w-3.5 h-3.5 shrink-0" />}
        <span>
          {isLomba
            ? `LOMBA · LAP ${raceNumber}/${totalRaces}`
            : isSolo
              ? 'SOLO 1v1 · 3 LAYAR'
              : raceModeName}
        </span>
      </div>

      {/* Center: Coins & Best Record (Tabular Numerals) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 text-center sm:text-left leading-tight min-w-0">
        <div className="text-xs sm:text-sm font-extrabold text-[#18151E] font-mono-num whitespace-nowrap">
          Koin: {Math.round(coins)}
        </div>
        <div className="text-[11px] sm:text-xs font-extrabold text-[#047857] font-mono-num whitespace-nowrap">
          Rekor: {Math.round(bestCoins)}
        </div>
      </div>

      {/* Right: Mute & Pause Square Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="h-10 px-2.5 rounded-xl bg-[#2A9D8F] hover:bg-[#23877B] text-white border-2 border-[#18151E] flex items-center justify-center gap-1 font-display text-xs font-extrabold cursor-pointer whitespace-nowrap"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span className="hidden sm:inline">{muted ? 'Bisukan' : 'Suara'}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Jeda Balapan"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="h-10 w-10 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18151E] border-2 border-[#18151E] flex items-center justify-center cursor-pointer"
        >
          <Pause className="w-4 h-4 fill-current" />
        </button>
      </div>
    </header>
  );
}

interface LombaTopScoreboardProps {
  lombaRuns: readonly LombaRunRecord[];
  currentLap: number;
}

export function LombaTopScoreboard({
  lombaRuns,
  currentLap,
}: LombaTopScoreboardProps) {
  const [j1, j2, j3] = summarizeLombaLeaders(lombaRuns);
  const items = [
    { leader: j1, accent: 'text-[#FACC15]', bg: 'bg-[#FACC15]/15 border-[#FACC15]/45' },
    { leader: j2, accent: 'text-[#E2E8F0]', bg: 'bg-[#E2E8F0]/12 border-[#CBD5E1]/40' },
    { leader: j3, accent: 'text-[#FDBA74]', bg: 'bg-[#F59E0B]/15 border-[#F59E0B]/45' },
  ];

  return (
    <div
      data-testid="lomba-live-scoreboard"
      className="w-full px-2 py-1 bg-[#181420] border-b-2 border-[#FACC15]/60 text-white shrink-0"
    >
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-1">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#18151E] font-display text-[9.5px] sm:text-[10px] font-black whitespace-nowrap">
            LAP LOMBA {currentLap}/{TOTAL_CUP_RACES}
          </span>
          <span className="text-[10px] font-extrabold text-[#C4B8D9] font-mono-num whitespace-nowrap">
            Lari: {lombaRuns.length}/{TOTAL_CUP_RACES}x
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {items.map(({ leader, accent, bg }) => (
            <div
              key={leader.rank}
              className={`px-1.5 py-0.5 rounded border text-[9.5px] sm:text-[10px] font-bold flex items-center gap-1 whitespace-nowrap ${bg}`}
            >
              <span className={`font-black font-mono-num ${accent}`}>
                J{leader.rank} ({leader.count}x)
              </span>
              <span className="text-white font-extrabold truncate max-w-[68px] sm:max-w-[96px]">
                {leader.animalName}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface RaceControlDockProps {
  snapshot: RaceSnapshot;
  cameraMode: CameraMode;
  equippedDoping: DopingDuration | null;
  equippedDopingCount: number;
  onSprintStart: () => void;
  onSprintEnd: () => void;
  onTriggerSkill: () => void;
  onTriggerDoping: () => void;
  onToggleCamera: () => void;
}

export function RaceControlDock({
  snapshot,
  cameraMode,
  equippedDoping,
  equippedDopingCount,
  onSprintStart,
  onSprintEnd,
  onTriggerSkill,
  onTriggerDoping,
  onToggleCamera,
}: RaceControlDockProps) {
  const playerSpec = ANIMAL_BY_ID[snapshot.playerId];
  const staminaPct = Math.round(
    (snapshot.playerStamina / Math.max(1, snapshot.playerStaminaMax)) * 100,
  );
  const skillPct = Math.round(snapshot.playerSkillCharge);
  const skillReady = skillPct >= 100 && !snapshot.playerFinished && snapshot.phase === 'racing';
  const dopingReady =
    equippedDoping !== null &&
    equippedDopingCount > 0 &&
    !snapshot.playerFinished &&
    snapshot.phase === 'racing' &&
    snapshot.playerEffect !== 'doping_boost';
  const isExhausted = snapshot.playerEffect === 'exhausted';
  const isSkillActive = snapshot.playerEffect === 'skill_boost';
  const isDopingActive = snapshot.playerEffect === 'doping_boost';
  const track = getTrackConfig(snapshot.trackScreens);
  const finishRatio = (track.finishLineX / track.worldLength) * 100;
  const screenDividers = Array.from(
    { length: Math.max(0, track.screens - 1) },
    (_, i) => ((i + 1) / track.screens) * 100,
  );

  return (
    <div
      className="w-full px-2 sm:px-2.5 pt-1.5 bg-[#1A1622] border-t-[3px] border-[#38304A] shrink-0"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      {/* Compact Dynamic Course Mini-Map showing Finish Line & 0.5x Finish Space */}
      <div className="max-w-5xl mx-auto mb-1.5 flex items-center gap-2">
        <span
          data-testid="hud-track-screens"
          className={`text-[10px] font-extrabold whitespace-nowrap font-mono-num ${
            snapshot.isLomba
              ? 'text-[#FACC15]'
              : snapshot.isSolo
                ? 'text-white'
                : 'text-[#C4B8D9]'
          }`}
        >
          {snapshot.isLomba
            ? `LOMBA ${snapshot.raceNumber}/${snapshot.totalRaces}`
            : snapshot.isSolo
              ? `SOLO ${track.screens} LAYAR`
              : `${track.screens} LAYAR`}
        </span>
        <div
          className="relative flex-1 h-4 rounded-full bg-[#2A2436] border border-[#4D4266] overflow-hidden"
          aria-label={`Posisi pelari di lintasan ${track.screens} layar`}
        >
          {/* Dynamic Screen Dividers */}
          {screenDividers.map((pct) => (
            <div
              key={pct}
              className="absolute top-0 bottom-0 w-px bg-white/15"
              style={{ left: `${pct}%` }}
            />
          ))}
          {/* Half-Screen Finish Paddock Highlight */}
          <div
            className="absolute top-0 bottom-0 right-0 bg-[#4ADE80]/20"
            style={{ left: `${finishRatio}%` }}
          />
          {/* Checkered Finish Marker at midpoint of final screen */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-[#E11D48]"
            style={{ left: `${finishRatio}%` }}
          />
          {/* Runner Dots */}
          {snapshot.runners.map((r) => {
            const pct = Math.max(1, Math.min(99, (r.x / track.worldLength) * 100));
            return (
              <span
                key={`${r.id}_${r.isSoloWhite ? 'solo' : 'std'}`}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full border border-[#18151E] ${
                  r.isHuman
                    ? 'w-3 h-3 z-20 ring-2 ring-white'
                    : r.isSoloWhite
                      ? 'w-2.5 h-2.5 z-15'
                      : 'w-2 h-2 z-10 opacity-85'
                }`}
                style={{
                  left: `${pct}%`,
                  backgroundColor: r.isHuman ? '#EC4899' : r.isSoloWhite ? '#FFFFFF' : r.laneColor,
                }}
              />
            );
          })}
        </div>
        <span className="text-[11px] font-extrabold text-[#FACC15] font-mono-num whitespace-nowrap">
          {snapshot.remainingMeters > 0 ? `${snapshot.remainingMeters}m` : 'FINISH'}
        </span>
      </div>

      {/* Main P1 Interactive Control Strip */}
      <div className="max-w-5xl mx-auto flex items-center gap-1.5 sm:gap-3">
        {/* P1 Identity & Stamina Bar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1.5 text-xs font-extrabold">
            <div className="flex items-center gap-1 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-[#EC4899] text-white text-[10px] font-black border border-[#18151E] shrink-0">
                P1
              </span>
              <span className="text-white truncate">{playerSpec.shortName}</span>
              <span className="font-mono-num text-[#FACC15] shrink-0">#{snapshot.playerRank}</span>
            </div>
            <span
              className={`font-mono-num text-[11px] whitespace-nowrap shrink-0 ${
                isExhausted
                  ? 'text-[#FB7185]'
                  : isDopingActive
                    ? 'text-[#38BDF8]'
                    : isSkillActive
                      ? 'text-[#FACC15]'
                      : 'text-[#4ADE80]'
              }`}
            >
              {isExhausted ? (
                `LOYO! ${staminaPct}%`
              ) : isDopingActive ? (
                'DOPING!'
              ) : isSkillActive ? (
                'JURUS!'
              ) : (
                <>
                  <span className="hidden sm:inline">STAMINA </span>
                  {staminaPct}%
                </>
              )}
            </span>
          </div>

          <div className="mt-1 h-3 w-full rounded-full bg-[#2B2538] border-2 border-[#18151E] overflow-hidden">
            <div
              className="h-full rounded-full origin-left"
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, staminaPct / 100))})`,
                backgroundColor: isExhausted
                  ? '#F43F5E'
                  : staminaPct < 28
                    ? '#F59E0B'
                    : '#22C55E',
              }}
            />
          </div>
        </div>

        {/* Camera Focus Toggle */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Kamera saat ini mengikuti ${cameraMode === 'player' ? 'Player 1' : 'Pemimpin'}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleCamera();
          }}
          className="h-11 px-2.5 sm:px-3 rounded-xl bg-[#2B2538] hover:bg-[#3A324B] text-[#E2D9F0] border-2 border-[#4F4469] flex items-center gap-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="w-4 h-4 text-[#38BDF8]" />
          <span className="hidden sm:inline">
            {cameraMode === 'player' ? 'Kamera: P1' : 'Kamera: Depan'}
          </span>
        </button>

        {/* Doping Daya Ledak Button (F / Tap) when player owns equipped doping */}
        {equippedDoping !== null && equippedDopingCount > 0 && (
          <button
            type="button"
            tabIndex={-1}
            disabled={!dopingReady}
            aria-label={`Aktifkan Doping Daya Ledak ${equippedDoping} detik`}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerDoping();
            }}
            className={`h-11 px-2 sm:px-3 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-xs font-black flex items-center gap-1 whitespace-nowrap shrink-0 transition-transform ${
              dopingReady
                ? 'bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#18151E] shadow-[0_3px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
            }`}
          >
            <Gem className="w-3.5 h-3.5 shrink-0" />
            <span>{equippedDoping}d</span>
          </button>
        )}

        {/* Signature Skill Button (E / Tap) */}
        <button
          type="button"
          tabIndex={-1}
          disabled={!skillReady}
          aria-label={`Aktifkan Jurus ${playerSpec.skillName}, isi ${skillPct} persen`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerSkill();
          }}
          className={`h-11 px-2.5 sm:px-4 rounded-xl border-2 border-[#18151E] font-display text-xs sm:text-sm font-black flex items-center gap-1 whitespace-nowrap shrink-0 transition-transform ${
            skillReady
              ? 'bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E] shadow-[0_3px_0_#18151E] active:translate-y-0.5 cursor-pointer'
              : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
          }`}
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>{skillReady ? 'JURUS!' : `${skillPct}%`}</span>
        </button>

        {/* Primary Hold-to-Sprint PACU Button (Space / Touch) */}
        <button
          type="button"
          tabIndex={-1}
          disabled={snapshot.phase !== 'racing' || snapshot.playerFinished}
          aria-label="Tahan untuk Pacu Sprint Player 1"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.blur();
            onSprintStart();
          }}
          onPointerUp={onSprintEnd}
          onPointerLeave={onSprintEnd}
          onPointerCancel={onSprintEnd}
          className={`h-11 px-3.5 sm:px-6 rounded-xl border-2 border-[#18151E] font-display text-sm sm:text-base font-black flex items-center gap-1 whitespace-nowrap shrink-0 transition-transform cursor-pointer ${
            snapshot.playerIsSprinting
              ? 'bg-[#F97316] text-white translate-y-0.5'
              : 'bg-[#E11D48] hover:bg-[#F43F5E] text-white shadow-[0_3px_0_#18151E]'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <Flame className="w-4 h-4 fill-current" />
          <span>PACU</span>
        </button>
      </div>
    </div>
  );
}
