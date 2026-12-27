import type { AnimalId } from '../game/types';

interface AnimalAvatarSvgProps {
  id: AnimalId;
  lane: number;
  laneColor: string;
  size?: number;
}

export function AnimalAvatarSvg({
  id,
  lane,
  laneColor,
  size = 44,
}: AnimalAvatarSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="32" cy="32" r="30" fill="#2A2433" stroke={laneColor} strokeWidth="3.5" />
      {id === 'dog' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="28" cy="36" rx="15" ry="10" fill="#A0522D" />
          <circle cx="42" cy="28" r="9.5" fill="#A0522D" />
          <ellipse cx="36" cy="30" rx="4" ry="7.5" fill="#6B3410" />
          <ellipse cx="49" cy="31" rx="5" ry="3.8" fill="#DEB887" />
          <circle cx="52.5" cy="29.5" r="2" fill="#1E1826" stroke="none" />
          <circle cx="45" cy="26" r="2.2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'cat' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="28" cy="36" rx="15" ry="9.5" fill="#F59E42" />
          <polygon points="35,22 39,13 44,21" fill="#F59E42" />
          <polygon points="43,21 48,14 50,23" fill="#F59E42" />
          <circle cx="42" cy="29" r="9.5" fill="#F59E42" />
          <circle cx="49" cy="30" r="2" fill="#FB7185" stroke="none" />
          <circle cx="45" cy="27" r="2.2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'rabbit' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="37" cy="16" rx="3.5" ry="9.5" fill="#FFFFFF" />
          <ellipse cx="43" cy="16" rx="3.5" ry="9.5" fill="#FFFFFF" />
          <ellipse cx="43" cy="16" rx="1.6" ry="5.5" fill="#F9A8D4" stroke="none" />
          <ellipse cx="28" cy="37" rx="15" ry="10" fill="#FFFFFF" />
          <circle cx="42" cy="30" r="9.5" fill="#FFFFFF" />
          <circle cx="50" cy="31" r="2" fill="#F472B6" stroke="none" />
          <circle cx="45" cy="28" r="2.2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'hamster' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <circle cx="38" cy="20" r="4" fill="#D97736" />
          <ellipse cx="30" cy="36" rx="16" ry="12" fill="#D97736" />
          <circle cx="42" cy="30" r="9.5" fill="#D97736" />
          <circle cx="46" cy="33" r="5" fill="#FDE68A" />
          <circle cx="50" cy="31" r="1.9" fill="#FB7185" stroke="none" />
          <circle cx="45" cy="27.5" r="2.2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'turtle' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <circle cx="47" cy="32" r="8" fill="#4ADE80" />
          <path d="M12 40 C12 22, 42 22, 42 40 Z" fill="#16A34A" />
          <rect x="12" y="38" width="30" height="5" rx="2.5" fill="#BBF7D0" />
          <circle cx="50" cy="30" r="2.2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'ostrich' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="26" cy="38" rx="14" ry="10" fill="#3B2F3F" />
          <path d="M36 35 Q41 24 41 18" stroke="#F5B7A9" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="42" cy="18" r="6" fill="#F5B7A9" />
          <polygon points="47,16 55,18.5 47,21" fill="#FACC15" />
          <circle cx="44" cy="17" r="1.8" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'penguin' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="29" cy="36" rx="15" ry="11" fill="#1E293B" />
          <ellipse cx="32" cy="40" rx="9" ry="6" fill="#F8FAFC" stroke="none" />
          <circle cx="42" cy="28" r="9" fill="#1E293B" />
          <circle cx="44" cy="30" r="4.5" fill="#F8FAFC" stroke="none" />
          <polygon points="49,26 57,28.5 49,31" fill="#F97316" />
          <circle cx="45" cy="26.5" r="2" fill="#1E1826" stroke="none" />
        </g>
      )}
      {id === 'sloth' && (
        <g stroke="#1E1826" strokeWidth="2.6" strokeLinejoin="round">
          <ellipse cx="28" cy="37" rx="15" ry="10" fill="#8D7B6D" />
          <circle cx="42" cy="30" r="9.5" fill="#8D7B6D" />
          <ellipse cx="44" cy="31" rx="6.5" ry="5.5" fill="#F5EBE0" stroke="none" />
          <ellipse cx="45.5" cy="29.5" rx="3.5" ry="2.2" fill="#5C4B40" stroke="none" />
          <circle cx="45.5" cy="29.5" r="1.6" fill="#1E1826" stroke="none" />
          <circle cx="49" cy="32" r="1.6" fill="#1E1826" stroke="none" />
        </g>
      )}
      {/* Lane saddle chip */}
      <rect x="19" y="31" width="14" height="12" rx="3.5" fill={laneColor} stroke="#1E1826" strokeWidth="2" />
      <text
        x="26"
        y="40.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="9.5"
        fontWeight="900"
        fontFamily="Outfit, sans-serif"
      >
        {lane}
      </text>
    </svg>
  );
}
