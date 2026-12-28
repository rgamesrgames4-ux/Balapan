import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Baby,
  Check,
  Clock,
  Coins,
  Gauge,
  Gem,
  Heart,
  Play,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ANIMAL_BY_ID } from '../game/animals';
import {
  BABY_ANIMAL_PRICE,
  BABY_RENTAL_PAYOUT_COINS,
  BASE_STAT_BARS,
  BURST_BAR_DIAMOND_VALUE,
  COINS_PER_DIAMOND,
  DOPING_CATALOG,
  EVOLUTION_META,
  formatRentalRemaining,
  getAnimalTraining,
  getBabyRentalStatus,
  getEvolutionTier,
  getStatBarSlotStyle,
  MAX_BABY_ANIMALS,
  SPEED_BAR_COIN_VALUE,
  STAMINA_BAR_COIN_VALUE,
  TOTAL_STAT_BARS,
} from '../game/rules';
import type {
  AnimalId,
  BabyAnimalRental,
  DopingDuration,
  DopingInventory,
  TrainingMap,
} from '../game/types';
import { AnimalAvatarSvg } from './AnimalAvatarSvg';

interface MarketScreenProps {
  selectedAnimalId: AnimalId;
  coins: number;
  diamonds: number;
  training: TrainingMap;
  dopingInventory: DopingInventory;
  equippedDoping: DopingDuration | null;
  babyAnimalsOwned: number;
  babyAnimalRentals: readonly BabyAnimalRental[];
  onExchangeSpeed: (animalId: AnimalId) => boolean;
  onExchangeStamina: (animalId: AnimalId) => boolean;
  onExchangeBurst: (animalId: AnimalId) => boolean;
  onExchangeDiamonds: (count: number) => boolean;
  onBuyDoping: (duration: DopingDuration) => boolean;
  onEquipDoping: (duration: DopingDuration) => void;
  onBuyBabyAnimal: () => boolean;
  onRentBabyAnimal: () => { ok: boolean; renterName?: string };
  onClaimBabyRental: (rentalId: string) => boolean;
  onGrantSecretDiamonds: (amount: number) => void;
  onGrantSecretCoins: (amount: number) => void;
  onBack: () => void;
  onStartRace: () => void;
}

const NINE_SLOTS = Array.from({ length: TOTAL_STAT_BARS }, (_, i) => i + 1);
const SECRET_HOLD_MS = 2000;
const SECRET_ARM_WINDOW_MS = 15000;
const SECRET_DIAMOND_TAPS = 3;
const SECRET_DIAMOND_BONUS = 1000;
const SECRET_COIN_TAPS = 5;
const SECRET_COIN_BONUS = 1_000_000;

export function MarketScreen({
  selectedAnimalId,
  coins,
  diamonds,
  training,
  dopingInventory,
  equippedDoping,
  babyAnimalsOwned,
  babyAnimalRentals,
  onExchangeSpeed,
  onExchangeStamina,
  onExchangeBurst,
  onExchangeDiamonds,
  onBuyDoping,
  onEquipDoping,
  onBuyBabyAnimal,
  onRentBabyAnimal,
  onClaimBabyRental,
  onGrantSecretDiamonds,
  onGrantSecretCoins,
  onBack,
  onStartRace,
}: MarketScreenProps) {
  const animal = ANIMAL_BY_ID[selectedAnimalId];
  const levels = getAnimalTraining(training, selectedAnimalId);
  const evo = getEvolutionTier(levels);
  const evoMeta = EVOLUTION_META[evo];
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [secretArmed, setSecretArmed] = useState(false);
  const [holdingBack, setHoldingBack] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const disarmTimerRef = useRef<number | null>(null);
  const secretArmedRef = useRef(false);
  const skipNextBackClickRef = useRef(false);
  const armedAtRef = useRef(0);
  const diamondTapCountRef = useRef(0);
  const coinTapCountRef = useRef(0);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingBack(false);
  };

  const clearDisarmTimer = () => {
    if (disarmTimerRef.current !== null) {
      window.clearTimeout(disarmTimerRef.current);
      disarmTimerRef.current = null;
    }
  };

  const disarmSecret = () => {
    clearDisarmTimer();
    secretArmedRef.current = false;
    diamondTapCountRef.current = 0;
    coinTapCountRef.current = 0;
    setSecretArmed(false);
  };

  const scheduleDisarm = () => {
    clearDisarmTimer();
    disarmTimerRef.current = window.setTimeout(() => {
      disarmSecret();
    }, SECRET_ARM_WINDOW_MS);
  };

  const handleBackPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearHoldTimer();
    skipNextBackClickRef.current = false;
    setHoldingBack(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setHoldingBack(false);
      skipNextBackClickRef.current = true;
      armedAtRef.current = Date.now();
      secretArmedRef.current = true;
      diamondTapCountRef.current = 0;
      coinTapCountRef.current = 0;
      setSecretArmed(true);
      try {
        navigator.vibrate?.(40);
      } catch {
        // Ignore unsupported vibration API
      }
      scheduleDisarm();
    }, SECRET_HOLD_MS);
  };

  const handleBackPointerEnd = () => {
    clearHoldTimer();
  };

  const handleBackPointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    // On mobile touch screens, slight thumb roll can fire pointerleave without lifting
    if (e.pointerType === 'mouse') {
      clearHoldTimer();
    }
  };

  const handleBackClick = () => {
    if (skipNextBackClickRef.current || Date.now() - armedAtRef.current < 450) {
      skipNextBackClickRef.current = false;
      return;
    }
    disarmSecret();
    onBack();
  };

  const handleDiamondBadgePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!secretArmedRef.current) return;
    coinTapCountRef.current = 0;
    diamondTapCountRef.current += 1;
    if (diamondTapCountRef.current >= SECRET_DIAMOND_TAPS) {
      disarmSecret();
      onGrantSecretDiamonds(SECRET_DIAMOND_BONUS);
      setNotice(`+${SECRET_DIAMOND_BONUS.toLocaleString('id-ID')} Diamond berhasil ditambahkan!`);
      return;
    }
    scheduleDisarm();
  };

  const handleCoinBadgePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!secretArmedRef.current) return;
    diamondTapCountRef.current = 0;
    coinTapCountRef.current += 1;
    if (coinTapCountRef.current >= SECRET_COIN_TAPS) {
      disarmSecret();
      onGrantSecretCoins(SECRET_COIN_BONUS);
      setNotice(`+${SECRET_COIN_BONUS.toLocaleString('id-ID')} Koin berhasil ditambahkan!`);
      return;
    }
    scheduleDisarm();
  };

  useEffect(() => {
    return () => {
      clearHoldTimer();
      clearDisarmTimer();
    };
  }, []);

  useEffect(() => {
    if (babyAnimalRentals.length === 0) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [babyAnimalRentals.length]);

  const totalBabyAnimals = babyAnimalsOwned + babyAnimalRentals.length;
  const canBuyBaby = totalBabyAnimals < MAX_BABY_ANIMALS && coins >= BABY_ANIMAL_PRICE;
  const canRentBaby = babyAnimalsOwned > 0;

  const barExchanges = [
    {
      key: 'speed' as const,
      label: 'Kecepatan',
      rateLabel: `1 Bar = ${SPEED_BAR_COIN_VALUE} Koin`,
      buttonText: `+${SPEED_BAR_COIN_VALUE} Koin`,
      ariaLabel: `Tukar 1 bar kecepatan ${animal.name} menjadi ${SPEED_BAR_COIN_VALUE} koin`,
      filled: BASE_STAT_BARS + levels.speed,
      canSell: levels.speed > 0,
      color: '#3B82F6',
      buttonClass: 'bg-[#2563EB] hover:bg-[#3B82F6] text-white',
      Icon: Gauge,
      onSell: () => {
        if (onExchangeSpeed(selectedAnimalId)) {
          setNotice(
            `Berhasil tukar 1 bar Kecepatan ${animal.name} menjadi +${SPEED_BAR_COIN_VALUE} Koin!`,
          );
        }
      },
    },
    {
      key: 'stamina' as const,
      label: 'Stamina',
      rateLabel: `1 Bar = ${STAMINA_BAR_COIN_VALUE} Koin`,
      buttonText: `+${STAMINA_BAR_COIN_VALUE} Koin`,
      ariaLabel: `Tukar 1 bar stamina ${animal.name} menjadi ${STAMINA_BAR_COIN_VALUE} koin`,
      filled: BASE_STAT_BARS + levels.stamina,
      canSell: levels.stamina > 0,
      color: '#22C55E',
      buttonClass: 'bg-[#22C55E] hover:bg-[#4ADE80] text-[#18151E]',
      Icon: Heart,
      onSell: () => {
        if (onExchangeStamina(selectedAnimalId)) {
          setNotice(
            `Berhasil tukar 1 bar Stamina ${animal.name} menjadi +${STAMINA_BAR_COIN_VALUE} Koin!`,
          );
        }
      },
    },
    {
      key: 'burst' as const,
      label: 'Daya Ledak',
      rateLabel: `1 Bar = ${BURST_BAR_DIAMOND_VALUE} Diamond`,
      buttonText: `+${BURST_BAR_DIAMOND_VALUE} 💎`,
      ariaLabel: `Tukar 1 bar daya ledak ${animal.name} menjadi ${BURST_BAR_DIAMOND_VALUE} diamond`,
      filled: BASE_STAT_BARS + levels.burst,
      canSell: levels.burst > 0,
      color: '#FACC15',
      buttonClass: 'bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E]',
      Icon: Zap,
      onSell: () => {
        if (onExchangeBurst(selectedAnimalId)) {
          setNotice(
            `Berhasil tukar 1 bar Daya Ledak ${animal.name} menjadi +${BURST_BAR_DIAMOND_VALUE} Diamond!`,
          );
        }
      },
    },
  ];

  const handleBuyDiamonds = (qty: number) => {
    if (onExchangeDiamonds(qty)) {
      setNotice(
        `Berhasil tukar ${qty * COINS_PER_DIAMOND} Koin menjadi +${qty} Diamond!`,
      );
    }
  };

  const handleBuyDopingClick = (duration: DopingDuration, label: string) => {
    if (onBuyDoping(duration)) {
      setNotice(`${label} dibeli & dipasang untuk ${animal.name}!`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between px-2.5 py-2 sm:p-5 overflow-y-auto bg-[#18151E]/95"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Market Derby Hewan"
    >
      {/* Compact Header matching Training Screen ergonomics */}
      <div className="w-full max-w-3xl mx-auto flex items-center justify-between gap-1.5">
        <button
          type="button"
          data-testid="market-back-btn"
          onClick={handleBackClick}
          onPointerDown={handleBackPointerDown}
          onPointerUp={handleBackPointerEnd}
          onPointerLeave={handleBackPointerLeave}
          onPointerCancel={handleBackPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          className={`h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-[#2B2538] hover:bg-[#3A324B] text-white border-2 font-display text-[10px] sm:text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 select-none touch-none [-webkit-touch-callout:none] ${
            secretArmed
              ? 'border-[#38BDF8] ring-2 ring-[#38BDF8]/60'
              : holdingBack
                ? 'border-[#FACC15]'
                : 'border-[#4F4469]'
          }`}
        >
          <ArrowLeft className="w-3 h-3 shrink-0" />
          <span>Kembali</span>
        </button>

        <div className="flex flex-col items-center text-center min-w-0">
          <h1 className="font-display text-xs sm:text-base font-black text-white tracking-wide whitespace-nowrap truncate max-w-full leading-tight">
            MARKET DERBY
          </h1>
          <span className="text-[10px] sm:text-xs font-extrabold text-[#38BDF8] leading-tight whitespace-nowrap truncate max-w-full">
            {animal.name}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="market-coin-badge"
            onPointerDown={handleCoinBadgePointerDown}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Jumlah Koin"
            className={`px-2 py-1 rounded-lg bg-[#221D2B] border-2 border-[#FACC15] font-mono-num text-[10px] sm:text-xs font-extrabold text-[#FACC15] whitespace-nowrap flex items-center gap-1 select-none touch-none [-webkit-touch-callout:none] cursor-pointer ${
              secretArmed ? 'ring-2 ring-[#FACC15] animate-pulse' : ''
            }`}
          >
            <Coins className="w-3 h-3 shrink-0" />
            <span>{Math.round(coins)}</span>
          </button>
          <button
            type="button"
            data-testid="market-diamond-badge"
            onPointerDown={handleDiamondBadgePointerDown}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Jumlah Diamond"
            className={`px-2 py-1 rounded-lg bg-[#221D2B] border-2 border-[#38BDF8] font-mono-num text-[10px] sm:text-xs font-extrabold text-[#38BDF8] whitespace-nowrap flex items-center gap-1 select-none touch-none [-webkit-touch-callout:none] cursor-pointer ${
              secretArmed ? 'ring-2 ring-[#38BDF8] animate-pulse' : ''
            }`}
          >
            <Gem className="w-3 h-3 shrink-0" />
            <span>{Math.round(diamonds)}</span>
          </button>
        </div>
      </div>

      {/* Main Market Content */}
      <div className="w-full max-w-3xl mx-auto my-2 flex-1 flex flex-col gap-2.5">
        {notice && (
          <div
            role="status"
            className="rounded-xl bg-[#1E293B] border-2 border-[#38BDF8] px-3 py-1.5 text-[11px] sm:text-xs font-bold text-[#E0F2FE] flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Section 0: Beli & Sewakan Anak Hewan ke AI (+3.000 Koin / 1 Hari) */}
        <section
          data-testid="market-baby-section"
          className="rounded-2xl bg-[#221D2B] border-2 border-[#4ADE80]/75 p-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#4ADE80] text-[#18151E] border-2 border-[#18151E] flex items-center justify-center shrink-0">
                <Baby className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xs sm:text-sm font-black text-white leading-tight">
                  Anak Hewan · Sewa ke AI (+{BABY_RENTAL_PAYOUT_COINS.toLocaleString('id-ID')} Koin / 1 Hari)
                </h2>
                <p className="text-[10px] sm:text-[11px] font-semibold text-[#BBF7D0] leading-tight mt-0.5">
                  Beli Anak Hewan ({BABY_ANIMAL_PRICE.toLocaleString('id-ID')} Koin), sewakan ke hewan AI, panen +{BABY_RENTAL_PAYOUT_COINS.toLocaleString('id-ID')} Koin tiap 24 jam!
                </p>
              </div>
            </div>
            <span
              data-testid="baby-animal-count"
              className="px-2 py-0.5 rounded-lg bg-[#181420] border border-[#4ADE80]/60 font-mono-num text-[10px] sm:text-[11px] font-black text-[#4ADE80] whitespace-nowrap shrink-0"
            >
              {totalBabyAnimals}/{MAX_BABY_ANIMALS}
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <div className="rounded-lg bg-[#181420] border border-[#3C334E] px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#C4B8D9]">Siap Sewa</span>
              <span
                data-testid="baby-ready-count"
                className="font-mono-num text-xs font-black text-white"
              >
                {babyAnimalsOwned} ekor
              </span>
            </div>
            <div className="rounded-lg bg-[#181420] border border-[#3C334E] px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#C4B8D9]">Disewa AI</span>
              <span
                data-testid="baby-rented-count"
                className="font-mono-num text-xs font-black text-[#4ADE80]"
              >
                {babyAnimalRentals.length} ekor
              </span>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="buy-baby-animal-btn"
              disabled={!canBuyBaby}
              onClick={() => {
                if (onBuyBabyAnimal()) {
                  setNotice(
                    `Berhasil beli 1 Anak Hewan (-${BABY_ANIMAL_PRICE.toLocaleString('id-ID')} Koin)! Siap disewakan ke AI.`,
                  );
                }
              }}
              className={`py-2 px-3 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-xs font-black whitespace-nowrap ${
                canBuyBaby
                  ? 'bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E] shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                  : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
              }`}
            >
              {totalBabyAnimals >= MAX_BABY_ANIMALS
                ? `Maksimal ${MAX_BABY_ANIMALS} Anak Hewan`
                : `Beli Anak Hewan · ${BABY_ANIMAL_PRICE.toLocaleString('id-ID')} Koin`}
            </button>

            <button
              type="button"
              data-testid="rent-baby-animal-btn"
              disabled={!canRentBaby}
              onClick={() => {
                const res = onRentBabyAnimal();
                if (res.ok) {
                  setNowMs(Date.now());
                  setNotice(
                    `Anak Hewan disewakan ke ${res.renterName ?? 'AI'}! Hasil +${BABY_RENTAL_PAYOUT_COINS.toLocaleString('id-ID')} Koin dalam 1 hari.`,
                  );
                }
              }}
              className={`py-2 px-3 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-xs font-black whitespace-nowrap ${
                canRentBaby
                  ? 'bg-[#22C55E] hover:bg-[#4ADE80] text-[#18151E] shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                  : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
              }`}
            >
              Sewakan ke AI (+{BABY_RENTAL_PAYOUT_COINS.toLocaleString('id-ID')} / 1 Hari)
            </button>
          </div>

          {babyAnimalRentals.length > 0 && (
            <div className="mt-2.5 space-y-1.5" data-testid="baby-rentals-list">
              {babyAnimalRentals.map((rental) => {
                const aiSpec = ANIMAL_BY_ID[rental.renterAiId];
                const status = getBabyRentalStatus(rental, nowMs);
                const pct = Math.round(status.progress * 100);
                return (
                  <div
                    key={rental.id}
                    data-testid="baby-rental-row"
                    className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                      status.isReady
                        ? 'bg-[#132A1F] border-[#4ADE80]'
                        : 'bg-[#181420] border-[#3C334E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <AnimalAvatarSvg
                        id={aiSpec.id}
                        lane={aiSpec.lane}
                        laneColor={aiSpec.laneColor}
                        size={30}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-[11px] sm:text-xs font-black text-white truncate">
                            Disewa {aiSpec.name} (AI)
                          </span>
                          <span className="font-mono-num text-[10px] font-black text-[#4ADE80] whitespace-nowrap">
                            +{rental.payoutCoins.toLocaleString('id-ID')} Koin
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-[#2B2538] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#4ADE80]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[9.5px] font-mono-num font-bold text-[#C4B8D9]">
                          <Clock className="w-3 h-3 text-[#FACC15] shrink-0" />
                          <span>
                            {status.isReady
                              ? '1 Hari Selesai · Siap Klaim!'
                              : `Sisa ${formatRentalRemaining(status.remainingMs)}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {status.isReady ? (
                      <button
                        type="button"
                        data-testid="claim-baby-rental-btn"
                        onClick={() => {
                          if (onClaimBabyRental(rental.id)) {
                            setNotice(
                              `Berhasil klaim +${rental.payoutCoins.toLocaleString('id-ID')} Koin dari sewa Anak Hewan (${aiSpec.name})!`,
                            );
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#4ADE80] hover:bg-[#86EFAC] text-[#18151E] border-2 border-[#18151E] shadow-[0_2px_0_#18151E] font-display text-[10.5px] font-black cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Klaim +{rental.payoutCoins.toLocaleString('id-ID')}
                      </button>
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-[#2B2538] border border-[#4F4469] font-mono-num text-[10px] font-extrabold text-[#FACC15] whitespace-nowrap shrink-0">
                        {pct}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 1: Tukar Bar Kemampuan Hewan (Kecepatan=100 Koin, Stamina=250 Koin, Daya Ledak=1 Diamond) */}
        <section className="rounded-2xl bg-[#221D2B] border-2 border-[#4A3F61] p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <AnimalAvatarSvg
                id={animal.id}
                lane={animal.lane}
                laneColor={animal.laneColor}
                size={34}
                evolution={evo}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-xs sm:text-sm font-black text-white leading-tight truncate">
                    Tukar Bar {animal.name} → Koin & Diamond
                  </h2>
                  {evo > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[8.5px] font-black leading-none border border-[#18151E] shrink-0"
                      style={{
                        backgroundColor: evoMeta.badgeBg,
                        color: evoMeta.badgeText,
                      }}
                    >
                      {evoMeta.shortLabel}
                    </span>
                  )}
                </div>
                <p className="text-[10px] sm:text-[11px] font-semibold text-[#C4B8D9] truncate">
                  Kecepatan 100 Koin · Stamina 250 Koin · Daya Ledak 1 💎
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {barExchanges.map((item) => {
              const Icon = item.Icon;
              return (
                <div
                  key={item.key}
                  className="rounded-xl bg-[#181420] border border-[#3C334E] p-2.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center border border-[#18151E] shrink-0"
                          style={{
                            backgroundColor: item.color,
                            color: item.key === 'speed' ? '#FFFFFF' : '#18151E',
                          }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-xs font-black text-white leading-tight truncate">
                            {item.label}
                          </div>
                          <div className="text-[10px] font-semibold text-[#C4B8D9] whitespace-nowrap">
                            {item.rateLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className="font-mono-num text-[11px] font-black shrink-0"
                        style={{ color: item.color }}
                      >
                        {item.filled}/{TOTAL_STAT_BARS}
                      </span>
                    </div>

                    {/* 9-Bar Preview */}
                    <div className="mt-2 grid grid-cols-9 gap-0.5" aria-hidden="true">
                      {NINE_SLOTS.map((step) => {
                        const slotStyle = getStatBarSlotStyle(
                          evo,
                          step,
                          item.filled,
                          item.color,
                        );
                        return (
                          <div
                            key={step}
                            data-bar-kind={slotStyle.kind}
                            className="h-2 rounded-[2px] border"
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
                    disabled={!item.canSell}
                    aria-label={item.ariaLabel}
                    onClick={item.onSell}
                    className={`w-full py-1.5 px-2 rounded-lg border-2 border-[#18151E] font-display text-[11px] font-black whitespace-nowrap transition-transform ${
                      item.canSell
                        ? `${item.buttonClass} shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer`
                        : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
                    }`}
                  >
                    {item.canSell ? `Tukar 1 Bar → ${item.buttonText}` : 'Min. 2/9 Bar'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: Penukaran Koin ke Diamond (500 Koin = 1 Diamond) */}
        <section className="rounded-2xl bg-[#221D2B] border-2 border-[#38BDF8]/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#0EA5E9] text-[#18151E] border-2 border-[#18151E] flex items-center justify-center shrink-0">
              <Gem className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-xs sm:text-sm font-black text-white leading-tight">
                Tukar Koin → Diamond
              </h2>
              <p className="text-[10px] sm:text-[11px] font-semibold text-[#7DD3FC]">
                {COINS_PER_DIAMOND} Koin = 1 Diamond · Untuk membeli Doping Daya Ledak
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              disabled={coins < COINS_PER_DIAMOND}
              aria-label={`Tukar ${COINS_PER_DIAMOND} koin menjadi 1 diamond`}
              onClick={() => handleBuyDiamonds(1)}
              className={`py-2 px-3 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap ${
                coins >= COINS_PER_DIAMOND
                  ? 'bg-[#0EA5E9] hover:bg-[#38BDF8] text-[#18151E] shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                  : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
              }`}
            >
              <ArrowRightLeft className="w-3 h-3 shrink-0" />
              <span>+1 💎 (500)</span>
            </button>

            <button
              type="button"
              disabled={coins < COINS_PER_DIAMOND * 3}
              aria-label={`Tukar ${COINS_PER_DIAMOND * 3} koin menjadi 3 diamond`}
              onClick={() => handleBuyDiamonds(3)}
              className={`py-2 px-3 rounded-xl border-2 border-[#18151E] font-display text-[11px] sm:text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap ${
                coins >= COINS_PER_DIAMOND * 3
                  ? 'bg-[#2563EB] hover:bg-[#3B82F6] text-white shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                  : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
              }`}
            >
              <ArrowRightLeft className="w-3 h-3 shrink-0" />
              <span>+3 💎 (1500)</span>
            </button>
          </div>
        </section>

        {/* Section 3: Doping Hewan · Daya Ledak 1 Detik - 5 Detik */}
        <section className="rounded-2xl bg-[#221D2B] border-2 border-[#FACC15]/70 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Zap className="w-4 h-4 text-[#FACC15] fill-current shrink-0" />
              <h2 className="font-display text-xs sm:text-sm font-black text-white truncate">
                Doping Daya Ledak 5× (1–5 Detik)
              </h2>
            </div>
            <span className="text-[10px] sm:text-xs font-extrabold text-[#FACC15] whitespace-nowrap">
              {equippedDoping ? `Aktif: ${equippedDoping}d` : 'Belum pasang'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {DOPING_CATALOG.map((offer) => {
              const owned = dopingInventory[offer.duration] ?? 0;
              const isEquipped = equippedDoping === offer.duration && owned > 0;
              const canAfford = diamonds >= offer.diamondCost;

              return (
                <div
                  key={offer.duration}
                  className={`rounded-xl p-2.5 border-2 flex sm:flex-col items-center sm:items-stretch justify-between gap-2 ${
                    isEquipped
                      ? 'bg-[#2D2340] border-[#FACC15]'
                      : 'bg-[#181420] border-[#3C334E]'
                  }`}
                >
                  <div className="min-w-0 flex-1 sm:flex-none">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-xs sm:text-sm font-black text-white whitespace-nowrap">
                        {offer.duration} Detik
                      </span>
                      {owned > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#22C55E] text-[#18151E] font-mono-num text-[10px] font-black leading-none">
                          x{owned}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono-num text-[11px] font-extrabold text-[#38BDF8] whitespace-nowrap">
                      {offer.diamondCost} 💎{' '}
                      <span className="text-[#C4B8D9] font-semibold">
                        ({offer.coinEquivalent.toLocaleString('id-ID')} Koin)
                      </span>
                    </div>
                    <p className="hidden sm:block mt-1 text-[10px] text-[#C4B8D9] leading-snug">
                      {offer.desc}
                    </p>
                  </div>

                  <div className="flex items-center sm:flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={!canAfford}
                      aria-label={`Beli Doping ${offer.duration} Detik harga ${offer.diamondCost} diamond setara ${offer.coinEquivalent} koin`}
                      onClick={() =>
                        handleBuyDopingClick(offer.duration, offer.label)
                      }
                      className={`px-2.5 py-1.5 sm:w-full rounded-lg border-2 border-[#18151E] font-display text-[11px] font-black whitespace-nowrap ${
                        canAfford
                          ? 'bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E] shadow-[0_2px_0_#18151E] active:translate-y-0.5 cursor-pointer'
                          : 'bg-[#2B2538] text-[#9A8DB3] cursor-not-allowed'
                      }`}
                    >
                      Beli {offer.diamondCost} 💎
                    </button>

                    {owned > 0 && (
                      <button
                        type="button"
                        onClick={() => onEquipDoping(offer.duration)}
                        aria-label={`Pasang Doping ${offer.duration} Detik`}
                        className={`px-2 py-1.5 sm:w-full rounded-lg border border-[#4F4469] font-display text-[10px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                          isEquipped
                            ? 'bg-[#22C55E] text-[#18151E] border-[#18151E]'
                            : 'bg-[#2B2538] hover:bg-[#3A324B] text-white'
                        }`}
                      >
                        {isEquipped && <Check className="w-3 h-3" />}
                        <span>{isEquipped ? 'Dipasang' : 'Pasang'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Launch Bar */}
      <div className="w-full max-w-3xl mx-auto pt-1 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-11 px-3.5 rounded-xl bg-[#2B2538] hover:bg-[#3A324B] text-white border-2 border-[#4F4469] font-display text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
        >
          Ke Pelatihan
        </button>

        <button
          type="button"
          data-start="true"
          onClick={onStartRace}
          className="flex-1 h-11 px-4 rounded-xl bg-[#E11D48] hover:bg-[#F43F5E] active:translate-y-0.5 text-white font-display text-sm sm:text-base font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            MULAI BALAPAN{equippedDoping ? ` (+${equippedDoping}d)` : ''}
          </span>
        </button>
      </div>
    </div>
  );
}
