import type { AnimalId, EvolutionTier } from '../game/types';

interface AnimalAvatarSvgProps {
  id: AnimalId;
  lane: number;
  laneColor: string;
  size?: number;
  evolution?: EvolutionTier;
  isSoloWhite?: boolean;
}

type CoatRole = 'primary' | 'secondary' | 'light' | 'dark';

function coat(normalHex: string, role: CoatRole, evolution: EvolutionTier): string {
  if (evolution === 0) return normalHex;
  if (evolution === 1) {
    // Elite (Perak) metallic silver palette
    switch (role) {
      case 'primary':
        return '#CBD5E1';
      case 'secondary':
        return '#94A3B8';
      case 'light':
        return '#F8FAFC';
      case 'dark':
        return '#64748B';
    }
  }
  if (evolution === 2) {
    // Master (Merah) blazing red palette
    switch (role) {
      case 'primary':
        return '#EF4444';
      case 'secondary':
        return '#B91C1C';
      case 'light':
        return '#FCA5A5';
      case 'dark':
        return '#991B1B';
    }
  }
  if (evolution === 3) {
    // Legenda (Putih) pure pearl-white palette
    switch (role) {
      case 'primary':
        return '#FFFFFF';
      case 'secondary':
        return '#E2E8F0';
      case 'light':
        return '#FFFFFF';
      case 'dark':
        return '#CBD5E1';
    }
  }
  // Biru Terang (Max, evolution 4) bright sky-blue palette
  switch (role) {
    case 'primary':
      return '#38BDF8';
    case 'secondary':
      return '#0284C7';
    case 'light':
      return '#BAE6FD';
    case 'dark':
      return '#0369A1';
  }
}

export function AnimalAvatarSvg({
  id,
  lane,
  laneColor,
  size = 44,
  evolution = 0,
  isSoloWhite = false,
}: AnimalAvatarSvgProps) {
  if (isSoloWhite) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        data-solo-white="true"
        className="shrink-0"
      >
        <circle cx="32" cy="32" r="30" fill="#1E1B24" stroke="#FFFFFF" strokeWidth="3.5" />
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="28" cy="37" rx="15" ry="10" fill="#FFFFFF" />
          <polygon points="35,22 38,12 43,21" fill="#FFFFFF" />
          <polygon points="43,21 47,12 50,23" fill="#FFFFFF" />
          <circle cx="42" cy="29" r="9.5" fill="#FFFFFF" />
          <circle cx="45.5" cy="27.5" r="2.2" fill="#1E1826" stroke="none" />
          <circle cx="50.5" cy="30" r="1.8" fill="#1E1826" stroke="none" />
        </g>
      </svg>
    );
  }

  const isElite = evolution === 1;
  const isMaster = evolution === 2;
  const isWhiteEvo = evolution === 3;
  const isBrightBlueEvo = evolution === 4;
  const hasCrown = isMaster || isWhiteEvo || isBrightBlueEvo;
  const ringStroke = isBrightBlueEvo
    ? '#38BDF8'
    : isWhiteEvo
      ? '#FFFFFF'
      : isMaster
        ? '#FACC15'
        : isElite
          ? '#E2E8F0'
          : laneColor;
  const bgFill = isBrightBlueEvo
    ? '#082F49'
    : isWhiteEvo
      ? '#450A0A'
      : isMaster
        ? '#3B1117'
        : isElite
          ? '#334155'
          : '#2A2433';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-evolution={evolution}
      className="shrink-0"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={bgFill}
        stroke={ringStroke}
        strokeWidth={evolution > 0 ? '4' : '3.5'}
      />
      {hasCrown && (
        <circle
          cx="32"
          cy="32"
          r="26.5"
          fill="none"
          stroke={isBrightBlueEvo ? '#FFFFFF' : '#EF4444'}
          strokeWidth="2.2"
          opacity="0.95"
        />
      )}
      {isElite && (
        <circle
          cx="32"
          cy="32"
          r="26.5"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          opacity="0.9"
        />
      )}

      <g>
        {id === 'dog' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="28" cy="36" rx="15" ry="10" fill={coat('#A0522D', 'primary', evolution)} />
            <circle cx="42" cy="28" r="9.5" fill={coat('#A0522D', 'primary', evolution)} />
            <ellipse cx="36" cy="30" rx="4" ry="7.5" fill={coat('#6B3410', 'dark', evolution)} />
            <ellipse cx="49" cy="31" rx="5" ry="3.8" fill={coat('#DEB887', 'light', evolution)} />
            <circle cx="52.5" cy="29.5" r="2" fill="#1E1826" stroke="none" />
            <circle cx="45" cy="26" r="2.2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'cat' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="28" cy="36" rx="15" ry="9.5" fill={coat('#F59E42', 'primary', evolution)} />
            <polygon points="35,22 39,13 44,21" fill={coat('#F59E42', 'secondary', evolution)} />
            <polygon points="43,21 48,14 50,23" fill={coat('#F59E42', 'secondary', evolution)} />
            <circle cx="42" cy="29" r="9.5" fill={coat('#F59E42', 'primary', evolution)} />
            <circle cx="49" cy="30" r="2" fill={coat('#FB7185', 'light', evolution)} stroke="none" />
            <circle cx="45" cy="27" r="2.2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'rabbit' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="37" cy="16" rx="3.5" ry="9.5" fill={coat('#FFFFFF', 'primary', evolution)} />
            <ellipse cx="43" cy="16" rx="3.5" ry="9.5" fill={coat('#FFFFFF', 'primary', evolution)} />
            <ellipse cx="43" cy="16" rx="1.6" ry="5.5" fill={coat('#F9A8D4', 'light', evolution)} stroke="none" />
            <ellipse cx="28" cy="37" rx="15" ry="10" fill={coat('#FFFFFF', 'primary', evolution)} />
            <circle cx="42" cy="30" r="9.5" fill={coat('#FFFFFF', 'primary', evolution)} />
            <circle cx="50" cy="31" r="2" fill={coat('#F472B6', 'dark', evolution)} stroke="none" />
            <circle cx="45" cy="28" r="2.2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'hamster' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <circle cx="38" cy="20" r="4" fill={coat('#D97736', 'secondary', evolution)} />
            <ellipse cx="30" cy="36" rx="16" ry="12" fill={coat('#D97736', 'primary', evolution)} />
            <circle cx="42" cy="30" r="9.5" fill={coat('#D97736', 'primary', evolution)} />
            <circle cx="46" cy="33" r="5" fill={coat('#FDE68A', 'light', evolution)} />
            <circle cx="50" cy="31" r="1.9" fill="#1E1826" stroke="none" />
            <circle cx="45" cy="27.5" r="2.2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'turtle' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <circle cx="47" cy="32" r="8" fill={coat('#4ADE80', 'light', evolution)} />
            <path d="M12 40 C12 22, 42 22, 42 40 Z" fill={coat('#16A34A', 'primary', evolution)} />
            <rect x="12" y="38" width="30" height="5" rx="2.5" fill={coat('#BBF7D0', 'secondary', evolution)} />
            <circle cx="50" cy="30" r="2.2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'ostrich' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="26" cy="38" rx="14" ry="10" fill={coat('#3B2F3F', 'primary', evolution)} />
            <path d="M36 35 Q41 24 41 18" stroke={coat('#F5B7A9', 'light', evolution)} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="42" cy="18" r="6" fill={coat('#F5B7A9', 'light', evolution)} />
            <polygon points="47,16 55,18.5 47,21" fill="#FACC15" />
            <circle cx="44" cy="17" r="1.8" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'penguin' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="29" cy="36" rx="15" ry="11" fill={coat('#1E293B', 'primary', evolution)} />
            <ellipse cx="32" cy="40" rx="9" ry="6" fill={coat('#F8FAFC', 'light', evolution)} stroke="none" />
            <circle cx="42" cy="28" r="9" fill={coat('#1E293B', 'primary', evolution)} />
            <circle cx="44" cy="30" r="4.5" fill={coat('#F8FAFC', 'light', evolution)} stroke="none" />
            <polygon points="49,26 57,28.5 49,31" fill="#F97316" />
            <circle cx="45" cy="26.5" r="2" fill="#1E1826" stroke="none" />
          </g>
        )}
        {id === 'sloth' && (
          <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
            <ellipse cx="28" cy="37" rx="15" ry="10" fill={coat('#8D7B6D', 'primary', evolution)} />
            <circle cx="42" cy="30" r="9.5" fill={coat('#8D7B6D', 'primary', evolution)} />
            <ellipse cx="44" cy="31" rx="6.5" ry="5.5" fill={coat('#F5EBE0', 'light', evolution)} stroke="none" />
            <ellipse cx="45.5" cy="29.5" rx="3.5" ry="2.2" fill={coat('#5C4B40', 'dark', evolution)} stroke="none" />
            <circle cx="45.5" cy="29.5" r="1.6" fill="#1E1826" stroke="none" />
            <circle cx="49" cy="32" r="1.6" fill="#1E1826" stroke="none" />
          </g>
        )}
      </g>

      {/* Elite Silver Glint or Master Gold Crown */}
      {isElite && (
        <path
          d="M16 14 L18 18 L22 20 L18 22 L16 26 L14 22 L10 20 L14 18 Z"
          fill="#F8FAFC"
          stroke="#475569"
          strokeWidth="1.2"
        />
      )}
      {hasCrown && (
        <polygon
          points="23,14 26,6 32,11 38,6 41,14"
          fill={isBrightBlueEvo ? '#38BDF8' : isWhiteEvo ? '#FFFFFF' : '#FACC15'}
          stroke={isBrightBlueEvo ? '#FFFFFF' : '#991B1B'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}

      {/* Lane saddle chip */}
      <rect
        x="19"
        y="31"
        width="14"
        height="12"
        rx="3.5"
        fill={
          isBrightBlueEvo
            ? '#38BDF8'
            : isWhiteEvo
              ? '#F8FAFC'
              : isMaster
                ? '#B91C1C'
                : isElite
                  ? '#CBD5E1'
                  : laneColor
        }
        stroke="#1E1826"
        strokeWidth="2"
      />
      <text
        x="26"
        y="40.5"
        textAnchor="middle"
        fill={
          isBrightBlueEvo
            ? '#082F49'
            : isWhiteEvo
              ? '#991B1B'
              : isElite
                ? '#0F172A'
                : '#FFFFFF'
        }
        fontSize="9.5"
        fontWeight="900"
        fontFamily="Outfit, sans-serif"
      >
        {lane}
      </text>
    </svg>
  );
}
