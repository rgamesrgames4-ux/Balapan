import type { BroadcastMessage, BroadcastMood } from '../game/types';

interface BroadcastBoothProps {
  broadcast: BroadcastMessage;
}

const MOOD_STYLES: Record<
  BroadcastMood,
  {
    frameBg: string;
    frameBorder: string;
    bannerBg: string;
    bannerText: string;
    liveBg: string;
    liveText: string;
    analystText: string;
  }
> = {
  normal: {
    frameBg: 'bg-[#211C28]',
    frameBorder: 'border-[#6E6089]',
    bannerBg: 'bg-[#17131D]',
    bannerText: 'text-[#C4B8D9]',
    liveBg: 'bg-[#3B82F6]',
    liveText: 'text-white',
    analystText: 'text-[#FDE047]',
  },
  lead_change: {
    frameBg: 'bg-[#3E2F0B]',
    frameBorder: 'border-[#FACC15]',
    bannerBg: 'bg-[#2B2006]',
    bannerText: 'text-[#FDE047]',
    liveBg: 'bg-[#EAB308]',
    liveText: 'text-[#18151E]',
    analystText: 'text-[#FDE047]',
  },
  happening: {
    frameBg: 'bg-[#31124B]',
    frameBorder: 'border-[#C084FC]',
    bannerBg: 'bg-[#220B36]',
    bannerText: 'text-[#E9D5FF]',
    liveBg: 'bg-[#9333EA]',
    liveText: 'text-white',
    analystText: 'text-[#FDE047]',
  },
  climax: {
    frameBg: 'bg-[#461121]',
    frameBorder: 'border-[#F43F5E]',
    bannerBg: 'bg-[#2F0A15]',
    bannerText: 'text-[#FDA4AF]',
    liveBg: 'bg-[#F43F5E]',
    liveText: 'text-white',
    analystText: 'text-[#FDE047]',
  },
  finish: {
    frameBg: 'bg-[#3D2E0A]',
    frameBorder: 'border-[#FACC15]',
    bannerBg: 'bg-[#281E05]',
    bannerText: 'text-[#FEF08A]',
    liveBg: 'bg-[#EAB308]',
    liveText: 'text-[#18151E]',
    analystText: 'text-[#FEF08A]',
  },
};

export function BroadcastBooth({ broadcast }: BroadcastBoothProps) {
  const s = MOOD_STYLES[broadcast.mood];

  return (
    <section
      aria-label="Siaran Langsung Balapan"
      className={`mx-2 my-1.5 rounded-2xl border-[3px] ${s.frameBg} ${s.frameBorder} transition-colors duration-200 overflow-hidden shrink-0`}
    >
      {/* Top Broadcast Header Strip */}
      <div
        className={`px-3 py-1 text-center text-[11px] sm:text-xs font-extrabold tracking-wide ${s.bannerBg} ${s.bannerText} truncate`}
      >
        {broadcast.banner}
      </div>

      {/* Desktop: compact 2-column booth; Mobile: stacked 2-row booth matching screenshots */}
      <div className="p-2 sm:px-3 sm:py-2 grid grid-cols-1 lg:grid-cols-2 gap-1.5 lg:gap-3">
        {/* LIVE Play-by-Play */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-14 sm:w-16 py-1.5 rounded-xl flex flex-col items-center justify-center shrink-0 border-2 border-[#18151E] ${s.liveBg} ${s.liveText}`}
          >
            <span className="font-display text-xs sm:text-sm font-black leading-none">
              LIVE!
            </span>
            <span className="text-[9px] font-bold opacity-90 mt-0.5 leading-none">
              SIARAN
            </span>
          </div>
          <p className="text-xs sm:text-sm lg:text-[15px] font-extrabold text-white leading-snug line-clamp-2 min-w-0">
            {broadcast.liveText}
          </p>
        </div>

        {/* Analyst Desk */}
        <div className="flex items-center gap-2.5 min-w-0 border-t border-white/10 pt-1.5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-3">
          <div className="w-14 sm:w-16 py-1.5 rounded-xl flex flex-col items-center justify-center shrink-0 bg-[#15121B] border-2 border-white/20">
            <span className="font-display text-[11px] sm:text-xs font-black text-[#FACC15] leading-none">
              ANALIS
            </span>
            <span className="text-[9px] font-semibold text-white/70 mt-0.5 leading-none">
              TAKTIK
            </span>
          </div>
          <p
            className={`text-[11px] sm:text-xs lg:text-sm font-bold leading-snug line-clamp-2 min-w-0 ${s.analystText}`}
          >
            {broadcast.analystText}
          </p>
        </div>
      </div>
    </section>
  );
}
