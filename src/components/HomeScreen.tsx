import { useState } from 'react';
import { Info, LogOut, Mail, Play, RotateCcw, Settings, User, X } from 'lucide-react';
import stadiumBg from '../assets/images/home_stadium_bg_1798367251299.jpg';

interface HomeScreenProps {
  playerName: string;
  coins: number;
  onPlay: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  playerName,
  coins,
  onPlay,
  onOpenSettings,
}: HomeScreenProps) {
  const [exitState, setExitState] = useState<'none' | 'confirm' | 'exited'>('none');
  const [showAbout, setShowAbout] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (exitState === 'exited') {
    return (
      <div
        data-testid="home-exited-screen"
        className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 bg-[#18151E] text-center"
      >
        <div className="w-full max-w-xs rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-6 shadow-2xl">
          <h1 className="font-display text-2xl font-black text-white">
            Sampai Jumpa!
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-semibold text-[#C4B8D9] leading-relaxed">
            Terima kasih sudah bermain, <span className="text-[#FACC15] font-extrabold">{playerName}</span>. Semua progres, koin, dan piala sudah tersimpan aman.
          </p>
          <button
            type="button"
            data-testid="home-reenter-btn"
            onClick={() => setExitState('none')}
            className="mt-5 w-full py-3 px-4 rounded-xl bg-[#E11D48] hover:bg-[#F43F5E] text-white font-display text-sm font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Masuk Kembali</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="home-screen"
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#22C55E] to-[#C2410C]"
      style={{
        paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Layar Home Balapan Hewan"
    >
      {/* Full-bleed Cartoon Marathon Stadium Backdrop */}
      {!imgFailed && (
        <img
          src={stadiumBg}
          alt="Stadion Maraton Kartun Balapan Hewan"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />
      )}

      {/* Measured contrast scrim so the stadium stays vivid while logo & buttons stay WCAG AA */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#18151E]/68 via-[#18151E]/18 to-[#18151E]/88 pointer-events-none"
      />

      {/* Top Logo & Player Greeting */}
      <div className="relative z-10 w-full max-w-xl mx-auto px-4 flex flex-col items-center text-center pt-2 sm:pt-6">
        <svg
          viewBox="0 0 460 96"
          className="w-full max-w-[300px] sm:max-w-[430px] h-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label="Balapan Hewan Stadion Maraton"
        >
          <rect
            x="14"
            y="8"
            width="432"
            height="66"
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
            y="51"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#18151E"
            strokeWidth="6"
            paintOrder="stroke fill"
            fontFamily="Outfit, sans-serif"
            fontSize="34"
            fontWeight="900"
            letterSpacing="1.2"
          >
            BALAPAN HEWAN
          </text>
          <rect
            x="112"
            y="62"
            width="236"
            height="25"
            rx="8"
            fill="#FACC15"
            stroke="#18151E"
            strokeWidth="4"
          />
          <text
            x="230"
            y="79"
            textAnchor="middle"
            fill="#18151E"
            fontFamily="Outfit, sans-serif"
            fontSize="12.5"
            fontWeight="900"
            letterSpacing="1"
          >
            DERBY MARATON STADION
          </text>
        </svg>

        <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#18151E]/82 border-2 border-[#FACC15]/80 text-xs sm:text-sm font-extrabold text-white">
          <User className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
          <span data-testid="home-player-name" className="truncate max-w-[150px]">
            {playerName}
          </span>
          <span aria-hidden="true" className="text-white/40">·</span>
          <span className="font-mono-num text-[#FACC15] whitespace-nowrap">
            Koin: {Math.round(coins)}
          </span>
        </div>
      </div>

      {/* Bottom Action Menu: PLAY, SETTINGS, ABOUT, EXIT */}
      <div className="relative z-10 w-full max-w-xs mx-auto px-4 pb-2 sm:pb-6 flex flex-col gap-2.5">
        <button
          type="button"
          data-start="true"
          data-testid="home-play-btn"
          onClick={onPlay}
          className="w-full h-13 sm:h-14 px-6 rounded-2xl bg-[#E11D48] hover:bg-[#F43F5E] active:translate-y-0.5 text-white font-display text-lg sm:text-xl font-black tracking-wider border-[3px] border-[#18151E] shadow-[0_5px_0_#18151E] flex items-center justify-center gap-2.5 transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          <Play className="w-6 h-6 fill-current shrink-0" />
          <span>PLAY</span>
        </button>

        <button
          type="button"
          data-testid="home-settings-btn"
          onClick={onOpenSettings}
          className="w-full h-11 sm:h-12 px-6 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] active:translate-y-0.5 text-[#18151E] font-display text-base sm:text-lg font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-2 transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span>SETTINGS</span>
        </button>

        <button
          type="button"
          data-testid="home-about-btn"
          onClick={() => setShowAbout(true)}
          className="w-full h-11 sm:h-12 px-6 rounded-2xl bg-[#2A9D8F] hover:bg-[#34B3A4] active:translate-y-0.5 text-white font-display text-base sm:text-lg font-black tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-2 transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          <Info className="w-5 h-5 shrink-0" />
          <span>ABOUT</span>
        </button>

        <button
          type="button"
          data-testid="home-exit-btn"
          onClick={() => setExitState('confirm')}
          className="w-full h-11 sm:h-12 px-6 rounded-2xl bg-[#221D2B]/95 hover:bg-[#342B44] active:translate-y-0.5 text-white font-display text-base sm:text-lg font-extrabold tracking-wide border-[3px] border-[#18151E] shadow-[0_4px_0_#18151E] flex items-center justify-center gap-2 transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          <LogOut className="w-5 h-5 text-[#FDA4AF] shrink-0" />
          <span>EXIT</span>
        </button>
      </div>

      {/* About Game Dialog */}
      {showAbout && (
        <div
          data-testid="home-about-modal"
          onClick={() => setShowAbout(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14111A]/82"
          role="dialog"
          aria-modal="true"
          aria-label="Tentang Game Balapan Hewan"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-[#FACC15] shrink-0" />
                <h2 className="font-display text-lg font-black text-white">
                  ABOUT GAME
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup About"
                onClick={() => setShowAbout(false)}
                className="w-8 h-8 rounded-lg bg-[#312A3E] hover:bg-[#3F3650] text-[#E2D9F0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs font-semibold text-[#D5CBE6] leading-relaxed">
              <span className="text-white font-extrabold">Balapan Hewan</span> adalah game balapan 8 hewan (1 Manusia vs 7 AI) lengkap dengan pelatihan hewan, market, berbagai lintasan balapan, serta lomba 5x lari berhadiah piala.
            </p>

            <div className="mt-3.5 rounded-xl bg-[#181420] border border-[#3C334E] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#A89BBF]">Versi</span>
                <span className="font-mono-num font-black text-[#FACC15]">
                  Versi 1.0
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <span className="font-semibold text-[#A89BBF]">Pembuat</span>
                <span className="font-display font-black text-white">
                  Pancha P
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <span className="inline-flex items-center gap-1 font-semibold text-[#A89BBF] shrink-0">
                  <Mail className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                  <span>Hubungi</span>
                </span>
                <span className="font-mono-num font-black text-[#4ADE80] text-right break-all">
                  unvioppo@gmail.com
                </span>
              </div>
            </div>

            <button
              type="button"
              data-testid="about-close-btn"
              onClick={() => setShowAbout(false)}
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#18151E] font-display text-sm font-black border-2 border-[#18151E] shadow-[0_3px_0_#18151E] cursor-pointer whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Exit Confirmation Dialog */}
      {exitState === 'confirm' && (
        <div
          data-testid="exit-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14111A]/80"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Keluar"
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#221D2B] border-[3px] border-[#FACC15] p-5 text-center shadow-2xl">
            <h2 className="font-display text-xl font-black text-white">
              Keluar dari Game?
            </h2>
            <p className="mt-1.5 text-xs font-semibold text-[#C4B8D9]">
              Semua koin, latihan, dan piala kamu tetap tersimpan otomatis.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExitState('none')}
                className="py-2.5 px-3 rounded-xl bg-[#312A3E] hover:bg-[#3F3650] text-white font-display text-sm font-extrabold border-2 border-[#4F4469] cursor-pointer whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                data-testid="confirm-exit-btn"
                onClick={() => setExitState('exited')}
                className="py-2.5 px-3 rounded-xl bg-[#E11D48] hover:bg-[#F43F5E] text-white font-display text-sm font-black border-2 border-[#18151E] cursor-pointer whitespace-nowrap"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
