import { Trophy, RotateCcw, Play, Users } from 'lucide-react';
import { ANIMAL_BY_ID } from '../game/animals';
import { summarizeLombaLeaders } from '../game/rules';
import type { RaceResultSummary } from '../game/types';
import { AnimalAvatarSvg } from './AnimalAvatarSvg';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#14111A]/80"
      role="dialog"
      aria-modal="true"
      aria-label="Balapan Dijeda"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-5 text-center shadow-2xl">
        <h2 className="font-display text-2xl font-black text-white">
          BALAPAN DIJEDA
        </h2>
        <p className="mt-1 text-xs font-semibold text-[#C4B8D9]">
          Tekan Esc atau P untuk melanjutkan balapan.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-[#18151E] font-display text-sm font-black border-2 border-[#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Lanjutkan Balapan</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white font-display text-sm font-black border-2 border-[#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ulangi Balapan</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-3 px-4 rounded-xl bg-[#312A3E] hover:bg-[#3F3650] text-white font-display text-sm font-extrabold border-2 border-[#4F4469] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Ganti Hewan P1</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResultModalProps {
  summary: RaceResultSummary;
  onNextRace: () => void;
  onReturnTitle: () => void;
}

export function ResultModal({
  summary,
  onNextRace,
  onReturnTitle,
}: ResultModalProps) {
  const isVictory = summary.playerRank === 1;
  const isPodium = summary.playerRank <= 3;
  const lombaLeaders = summary.isLomba
    ? summarizeLombaLeaders(summary.lombaRunsHistory)
    : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#14111A]/82 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Hasil Balapan Derby Hewan"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-4 sm:p-5 shadow-2xl my-auto">
        {/* Header Outcome */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15] mb-1">
            <Trophy className="w-4 h-4" />
            <span>
              {summary.isLomba
                ? `LINTASAN LOMBA · LAP ${summary.raceNumber}/${summary.totalRaces}`
                : summary.isSolo
                  ? 'LINTASAN SOLO · 3 LAYAR · 1v1'
                  : summary.raceModeName.toUpperCase()}
              {summary.wasPhotoFinish ? ' · FOTO FINISH!' : ''}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
            {summary.isSolo
              ? isVictory
                ? 'MENANG SOLO! (+250 KOIN)'
                : 'KALAH SOLO! (+100 KOIN)'
              : isVictory
                ? 'JUARA 1! KEMENANGAN P1!'
                : isPodium
                  ? `PODIUM #${summary.playerRank} UNTUK P1!`
                  : `P1 FINISH DI POSISI #${summary.playerRank}`}
          </h2>
        </div>

        {/* Lomba 5x Lari Progress & Podium Tally OR Trophy Celebration (ONLY on Lintasan Lomba) */}
        {summary.isLomba && (
          <>
            {summary.completedCup ? (
              <div
                data-testid="cup-award-banner"
                className={`mt-3 rounded-xl border-2 p-2.5 text-center ${
                  summary.awardedTrophy
                    ? 'bg-[#362A14] border-[#FACC15]'
                    : 'bg-[#181420] border-[#4F4469]'
                }`}
              >
                {summary.awardedTrophy ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#FACC15]">
                      <Trophy className="w-4 h-4" />
                      <span>
                        PIALA DIRAIH · JUARA {summary.awardedTrophy.rank}!
                      </span>
                    </div>
                    <div className="font-display text-base sm:text-lg font-black text-white leading-tight mt-0.5">
                      {summary.awardedTrophy.trophyName}
                    </div>
                    {(summary.lombaBonusCoins > 0 || summary.lombaBonusDiamonds > 0) && (
                      <div
                        data-testid="lomba-bonus-reward"
                        className="mt-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#18151E] border border-[#4ADE80]/80 text-[11px] sm:text-xs font-mono-num font-black"
                      >
                        <span className="text-[#4ADE80]">
                          +{summary.lombaBonusCoins} Koin
                        </span>
                        <span aria-hidden="true" className="text-white/30">
                          +
                        </span>
                        <span className="text-[#38BDF8]">
                          💎 +{summary.lombaBonusDiamonds} Diamond
                        </span>
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-center gap-1 flex-wrap">
                      {summary.cupRanksHistory.map((r, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 rounded bg-[#18151E] text-[10px] font-mono-num font-black text-[#FACC15]"
                        >
                          L{i + 1}: #{r}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-xs font-bold text-[#C4B8D9]">
                    Lomba 5x lari selesai! Raih terbanyak Juara 1–3 untuk membawa pulang{' '}
                    <span className="text-white font-extrabold">Piala Lintasan Lomba</span>.
                  </div>
                )}

                {summary.awardedAiTrophies.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-extrabold text-[#38BDF8]">
                      Piala AI:
                    </span>
                    {summary.awardedAiTrophies.map((t) => (
                      <span
                        key={t.id}
                        className="px-1.5 py-0.5 rounded bg-[#1B2230] border border-[#38BDF8]/50 text-[10px] font-bold text-[#E0F2FE]"
                      >
                        J{t.rank} {ANIMAL_BY_ID[t.animalId].shortName}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-[#181420] border border-[#FACC15]/50 px-2.5 py-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold text-[#FACC15] whitespace-nowrap">
                  LAP LOMBA ({summary.lombaRunsHistory.length}/{summary.totalRaces})
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: summary.totalRaces }, (_, i) => {
                    const r = summary.cupRanksHistory[i];
                    return (
                      <span
                        key={i}
                        className={`w-6 h-5 rounded text-[10px] font-mono-num font-black flex items-center justify-center ${
                          r === undefined
                            ? 'bg-[#262033] text-[#6B5F82]'
                            : r <= 3
                              ? 'bg-[#FACC15] text-[#18151E]'
                              : 'bg-[#352E47] text-white'
                        }`}
                      >
                        {r === undefined ? '·' : `#${r}`}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {lombaLeaders && (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {lombaLeaders.map((leader) => (
                  <div
                    key={leader.rank}
                    className="rounded-lg bg-[#181420] border border-[#3C334E] px-2 py-1 text-center"
                  >
                    <div className="text-[9px] font-black text-[#FACC15] font-mono-num">
                      Juara {leader.rank} ({leader.count}x)
                    </div>
                    <div className="text-[10.5px] font-extrabold text-white truncate">
                      {leader.animalName}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* 3 Compact Mastery Stat Tiles */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#181420] border border-[#3C334E] p-2.5 text-center">
            <div className="text-[10px] font-bold text-[#A89BBF]">POSISI P1</div>
            <div className="font-display text-xl font-black text-[#FACC15] font-mono-num">
              #{summary.playerRank}
            </div>
          </div>
          <div className="rounded-xl bg-[#181420] border border-[#3C334E] p-2.5 text-center">
            <div className="text-[10px] font-bold text-[#A89BBF]">HADIAH</div>
            <div className="font-display text-xl font-black text-[#4ADE80] font-mono-num leading-tight">
              +{summary.coinsEarned + summary.lombaBonusCoins}
            </div>
            {summary.lombaBonusDiamonds > 0 && (
              <div className="text-[10px] font-mono-num font-black text-[#38BDF8] leading-tight mt-0.5">
                💎 +{summary.lombaBonusDiamonds}
              </div>
            )}
          </div>
          <div className="rounded-xl bg-[#181420] border border-[#3C334E] p-2.5 text-center">
            <div className="text-[10px] font-bold text-[#A89BBF]">TOTAL KOIN</div>
            <div className="font-display text-xl font-black text-white font-mono-num leading-tight">
              {Math.round(summary.totalCoins)}
            </div>
            {summary.lombaBonusDiamonds > 0 && (
              <div className="text-[10px] font-mono-num font-bold text-[#38BDF8] leading-tight mt-0.5">
                💎 {Math.round(summary.totalDiamonds)}
              </div>
            )}
          </div>
        </div>

        {/* Full 8-Runner Official Finish Table */}
        <div className="mt-3 rounded-xl bg-[#181420] border border-[#3C334E] divide-y divide-white/8 max-h-[220px] overflow-y-auto">
          {summary.standings.map((entry) => {
            const medalBg =
              entry.rank === 1
                ? 'bg-[#FACC15] text-[#18151E]'
                : entry.rank === 2
                  ? 'bg-[#E2E8F0] text-[#18151E]'
                  : entry.rank === 3
                    ? 'bg-[#FDBA74] text-[#18151E]'
                    : 'bg-[#2C2539] text-white';

            return (
              <div
                key={`${entry.id}_${entry.isSoloWhite ? 'solo' : 'std'}`}
                className={`px-3 py-1.5 flex items-center justify-between gap-2 ${
                  entry.isHuman ? 'bg-[#EC4899]/18' : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center font-mono-num text-xs font-black shrink-0 ${medalBg}`}
                  >
                    {entry.rank}
                  </span>
                  <AnimalAvatarSvg
                    id={entry.id}
                    lane={entry.lane}
                    laneColor={entry.laneColor}
                    size={28}
                    isSoloWhite={entry.isSoloWhite}
                  />
                  <span className="font-display text-sm font-extrabold text-white truncate">
                    {entry.name}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-black leading-none shrink-0 ${
                      entry.isHuman
                        ? 'bg-[#EC4899] text-white'
                        : entry.isSoloWhite
                          ? 'bg-white text-[#18151E]'
                          : entry.isBoss
                            ? 'bg-[#DC2626] text-[#FEF08A] border border-[#FACC15]'
                            : 'bg-[#2D2738] text-[#A89BBF]'
                    }`}
                  >
                    {entry.isHuman
                      ? 'P1'
                      : entry.isSoloWhite
                        ? 'PUTIH · TANPA REKOR'
                        : entry.isBoss
                          ? 'BOS'
                          : 'AI'}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#C4B8D9] shrink-0">
                  {entry.finishTime.toFixed(1)}d
                </span>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onNextRace}
            className={`flex-1 py-3 px-4 rounded-xl font-display text-sm sm:text-base font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] cursor-pointer whitespace-nowrap ${
              summary.isLomba
                ? 'bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E]'
                : 'bg-[#E11D48] hover:bg-[#F43F5E] text-white'
            }`}
          >
            {summary.isLomba
              ? summary.completedCup
                ? 'Mulai Lomba Baru (Lap 1/5)'
                : `Lanjut Lap Lomba ${summary.raceNumber + 1}/${summary.totalRaces}`
              : summary.isSolo
                ? 'Duel Solo Lagi'
                : 'Balapan Lagi'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="py-3 px-4 rounded-xl bg-[#312A3E] hover:bg-[#3F3650] text-white font-display text-sm font-extrabold border-2 border-[#4F4469] cursor-pointer whitespace-nowrap"
          >
            Pilih Hewan P1
          </button>
        </div>
      </div>
    </div>
  );
}
