'use client';

import type { AgentId, AgentStatus } from '@/types/agent-city';

interface StationArtworkProps {
  agentId: AgentId;
  status: AgentStatus;
}

const STROKE_MAP: Record<AgentId, string> = {
  trend_hunter: '#22d3ee',
  scriptwriter: '#c084fc',
  visual_director: '#fbbf24',
  distribution_manager: '#34d399',
};

export function StationArtwork({ agentId, status }: StationArtworkProps) {
  const stroke = STROKE_MAP[agentId];
  const isActive = status === 'working' || status === 'awaiting_approval';
  const isDone = status === 'completed';
  const isError = status === 'error';
  const activeStroke = isError ? '#fb7185' : stroke;
  const opacity = status === 'idle' ? 0.55 : isDone ? 0.92 : 1;

  if (agentId === 'trend_hunter') {
    // Signal Spire / Radar Tower
    return (
      <svg
        viewBox="0 0 96 64"
        className="h-14 w-20 shrink-0 transition-transform duration-500"
        style={{
          opacity,
          filter: isActive ? `drop-shadow(0 0 10px ${activeStroke}88)` : undefined,
        }}
        aria-hidden="true"
      >
        <path
          d="M18 58H78M26 58V44L40 36V58M56 58V32L70 40V58"
          fill="none"
          stroke={activeStroke}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M42 58V22L48 14L54 22V58"
          fill={`${activeStroke}1c`}
          stroke={activeStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line
          x1="48"
          y1="14"
          x2="48"
          y2="6"
          stroke={activeStroke}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="48" cy="6" r="2.6" fill={activeStroke} />
        <path
          d="M36 14C31 19 31 27 36 32M60 14C65 19 65 27 60 32"
          fill="none"
          stroke={activeStroke}
          strokeOpacity={isActive ? '0.9' : '0.4'}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect x="45.5" y="26" width="5" height="6" rx="1" fill={activeStroke} fillOpacity="0.65" />
        <rect x="45.5" y="36" width="5" height="6" rx="1" fill={activeStroke} fillOpacity="0.45" />
      </svg>
    );
  }

  if (agentId === 'scriptwriter') {
    // Script Dome / Story Pavilion
    return (
      <svg
        viewBox="0 0 96 64"
        className="h-14 w-20 shrink-0 transition-transform duration-500"
        style={{
          opacity,
          filter: isActive ? `drop-shadow(0 0 10px ${activeStroke}88)` : undefined,
        }}
        aria-hidden="true"
      >
        <path
          d="M16 58H80"
          stroke={activeStroke}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M24 58V40C24 26 35 16 48 16C61 16 72 26 72 40V58"
          fill={`${activeStroke}1a`}
          stroke={activeStroke}
          strokeWidth="1.8"
        />
        <path
          d="M34 58V42C34 33 40 26 48 26C56 26 62 33 62 42V58"
          fill="none"
          stroke={activeStroke}
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />
        <line
          x1="40"
          y1="38"
          x2="56"
          y2="38"
          stroke={activeStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="40"
          y1="44"
          x2="52"
          y2="44"
          stroke={activeStroke}
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="40"
          y1="50"
          x2="55"
          y2="50"
          stroke={activeStroke}
          strokeOpacity="0.45"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="48" cy="11" r="2.8" fill={activeStroke} />
      </svg>
    );
  }

  if (agentId === 'visual_director') {
    // Cinema Studio Pod / Optical Lens Cube
    return (
      <svg
        viewBox="0 0 96 64"
        className="h-14 w-20 shrink-0 transition-transform duration-500"
        style={{
          opacity,
          filter: isActive ? `drop-shadow(0 0 10px ${activeStroke}88)` : undefined,
        }}
        aria-hidden="true"
      >
        <path
          d="M16 58H80"
          stroke={activeStroke}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x="22"
          y="20"
          width="38"
          height="38"
          rx="6"
          fill={`${activeStroke}1a`}
          stroke={activeStroke}
          strokeWidth="1.8"
        />
        <path
          d="M60 32L76 23V51L60 42Z"
          fill={`${activeStroke}24`}
          stroke={activeStroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle
          cx="41"
          cy="39"
          r="10"
          fill="none"
          stroke={activeStroke}
          strokeWidth="1.8"
        />
        <circle cx="41" cy="39" r="4" fill={activeStroke} fillOpacity="0.85" />
        <rect x="28" y="12" width="22" height="5" rx="2" fill={activeStroke} fillOpacity="0.55" />
      </svg>
    );
  }

  // Orbital Broadcast Hub / Distribution Manager
  return (
    <svg
      viewBox="0 0 96 64"
      className="h-14 w-20 shrink-0 transition-transform duration-500"
      style={{
        opacity,
        filter: isActive ? `drop-shadow(0 0 10px ${activeStroke}88)` : undefined,
      }}
      aria-hidden="true"
    >
      <path
        d="M16 58H80"
        stroke={activeStroke}
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M28 58L38 26H58L68 58"
        fill={`${activeStroke}1a`}
        stroke={activeStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="20" r="6" fill={`${activeStroke}30`} stroke={activeStroke} strokeWidth="1.8" />
      <ellipse
        cx="48"
        cy="20"
        rx="20"
        ry="6.5"
        fill="none"
        stroke={activeStroke}
        strokeOpacity={isActive ? '0.9' : '0.45'}
        strokeWidth="1.4"
        transform="rotate(-14 48 20)"
      />
      <circle cx="67" cy="14" r="2.4" fill={activeStroke} />
      <path
        d="M42 40H54M40 48H56"
        stroke={activeStroke}
        strokeOpacity="0.6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
