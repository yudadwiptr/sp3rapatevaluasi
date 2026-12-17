import React from 'react';
import {
  AlertTriangle,
  Coffee,
  Eye,
  Flame,
  Ghost,
  Megaphone,
  Search,
  ShieldCheck,
  Skull,
  Terminal,
  Theater,
  VolumeX,
  Crown,
  Banknote,
  Trophy,
  BadgeAlert,
} from 'lucide-react';

/**
 * Custom crisp Wolf Silhouette SVG (used for Penjilat badges, Alumni clue, & Sabotase crest)
 */
export function WolfIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4.5 3.5L8.2 8.2C9.4 7.7 10.7 7.5 12 7.5C13.3 7.5 14.6 7.7 15.8 8.2L19.5 3.5L20.5 11.2C20.5 15.5 16.9 19.6 12 21C7.1 19.6 3.5 15.5 3.5 11.2L4.5 3.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M8.5 12.2L10.3 13.1L8.9 13.8M15.5 12.2L13.7 13.1L15.1 13.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 16.5L12 17.8L13.5 16.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Custom Jester Hat / Pesangon SVG (used for Incar Pesangon clues & crests)
 */
export function JesterIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 17.5C5 11.5 8 8 12 13C16 8 19 11.5 20 17.5H4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M9.5 12C9.5 8.5 10.8 6 12 5C13.2 6 14.5 8.5 14.5 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="4.5" cy="9.5" r="1.7" fill="currentColor" />
      <circle cx="12" cy="4.2" r="1.7" fill="currentColor" />
      <circle cx="19.5" cy="9.5" r="1.7" fill="currentColor" />
      <rect x="3.5" y="17.5" width="17" height="3" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

const CLUE_ICON_STYLES = {
  wolf: {
    Icon: WolfIcon,
    bg: 'bg-red-500/15 border-red-400/50 text-red-500',
    darkBg: 'bg-red-500/20 border-red-500/50 text-red-400',
  },
  mask: {
    Icon: Theater,
    bg: 'bg-orange-500/15 border-orange-400/50 text-orange-600',
    darkBg: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
  },
  eye: {
    Icon: Eye,
    bg: 'bg-sky-500/15 border-sky-400/50 text-sky-600',
    darkBg: 'bg-sky-500/20 border-sky-500/50 text-sky-400',
  },
  flame: {
    Icon: Flame,
    bg: 'bg-rose-500/15 border-rose-400/50 text-rose-600',
    darkBg: 'bg-rose-500/20 border-rose-500/50 text-rose-400',
  },
  terminal: {
    Icon: Terminal,
    bg: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-600',
    darkBg: 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400',
  },
  shield: {
    Icon: ShieldCheck,
    bg: 'bg-emerald-500/15 border-emerald-400/50 text-emerald-600',
    darkBg: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
  },
  jester: {
    Icon: JesterIcon,
    bg: 'bg-amber-500/15 border-amber-400/50 text-amber-600',
    darkBg: 'bg-amber-500/20 border-amber-500/50 text-amber-400',
  },
  siren: {
    Icon: BadgeAlert,
    bg: 'bg-red-600/15 border-red-500/50 text-red-600',
    darkBg: 'bg-red-600/20 border-red-500/50 text-red-400',
  },
  coffee: {
    Icon: Coffee,
    bg: 'bg-indigo-500/15 border-indigo-400/50 text-indigo-600',
    darkBg: 'bg-indigo-500/20 border-indigo-500/50 text-indigo-400',
  },
  mute: {
    Icon: VolumeX,
    bg: 'bg-slate-500/15 border-slate-400/50 text-slate-600',
    darkBg: 'bg-slate-500/20 border-slate-400/50 text-slate-300',
  },
};

export function AlumniClueBadge({ iconId, size = 'md', dark = false }) {
  const entry = CLUE_ICON_STYLES[iconId] || CLUE_ICON_STYLES.eye;
  const Icon = entry.Icon;
  const dim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconDim = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl border shrink-0 ${dim} ${
        dark ? entry.darkBg : entry.bg
      }`}
    >
      <Icon className={iconDim} />
    </span>
  );
}

export function AwardMedallion({ icon, className = 'w-10 h-10' }) {
  const map = {
    tumbal: {
      Icon: Skull,
      classes: 'bg-rose-100 border-rose-300 text-rose-700',
    },
    fitnah: {
      Icon: Megaphone,
      classes: 'bg-orange-100 border-orange-300 text-orange-700',
    },
    detektif: {
      Icon: Search,
      classes: 'bg-sky-100 border-sky-300 text-sky-700',
    },
    ghaib: {
      Icon: Ghost,
      classes: 'bg-purple-100 border-purple-300 text-purple-700',
    },
  };
  const cfg = map[icon] || {
    Icon: Trophy,
    classes: 'bg-amber-100 border-amber-300 text-amber-700',
  };
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl border-2 shrink-0 shadow-sm ${cfg.classes} ${className}`}
    >
      <Icon className="w-5 h-5" />
    </span>
  );
}

export function WinnerCrest({ winnerTeam }) {
  if (winnerTeam === 'SABOTASE') {
    return (
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/25 border-2 border-red-300/40 flex items-center justify-center shadow-lg shrink-0">
        <WolfIcon className="w-10 h-10 sm:w-12 sm:h-12 text-red-200" />
      </div>
    );
  }
  if (winnerTeam === 'NETRAL') {
    return (
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/20 border-2 border-amber-100/50 flex items-center justify-center shadow-lg shrink-0">
        <Banknote className="w-10 h-10 sm:w-12 sm:h-12 text-amber-100" />
      </div>
    );
  }
  return (
    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 border-2 border-white/40 flex items-center justify-center shadow-lg shrink-0">
      <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-amber-300" />
    </div>
  );
}

export function SystemTagIcon({ tag }) {
  switch (tag) {
    case 'CC':
      return <Megaphone className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
    case 'ALERT':
      return <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    case 'WIN':
      return <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    case 'NEPO':
      return <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
    default:
      return null;
  }
}

/**
 * Animated Steaming Corporate Coffee SVG for "Kopi & Lembur" HUD visual
 */
export function SteamingCoffeeSvg({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M8.5 6.5C8.5 5 9.8 4.8 9.8 3.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="animate-steam-1"
      />
      <path
        d="M12.5 6.2C12.5 4.6 13.8 4.4 13.8 2.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="animate-steam-2"
      />
      <path
        d="M5 9.5H16.5V16.5C16.5 19 14.5 21 12 21H9.5C7 21 5 19 5 16.5V9.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M16.5 11.2H18.2C19.6 11.2 20.6 12.2 20.6 13.6C20.6 15 19.6 16 18.2 16H16.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 5 Crisp Custom Cartoon Vector SVGs for Zoom/Meet Style Floating Reactions (Zero Unicode Emojis!)
 */
export function ReactionSvg({ id, className = 'w-5 h-5' }) {
  switch (id) {
    case 'red_flag':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M6 25V4" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M7 5L23 8.5L19 13L23 17.5L7 19V5Z"
            fill="#EF4444"
            stroke="#1E293B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M10.5 9.5H16" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'ngakak':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="14" cy="14" r="11" fill="#FDE047" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M8.5 11.5L11.5 10L8.5 8.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 11.5L16.5 10L19.5 8.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M8.5 15.5C9.5 20.5 18.5 20.5 19.5 15.5H8.5Z"
            fill="#EF4444"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="6.2" cy="13.5" r="2.1" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.3" />
          <circle cx="21.8" cy="13.5" r="2.1" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.3" />
        </svg>
      );

    case 'curiga':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="14" cy="14" r="11" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.2" />
          {/* Raised & furrowed suspicious eyebrows */}
          <path d="M8 10.5L12 11.8" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16 9.8Q18.5 7.5 21 9.8" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="10.2" cy="13.8" r="1.6" fill="#1E293B" />
          <circle cx="18.2" cy="13.4" r="1.8" fill="#1E293B" />
          <path d="M10.5 18.8Q14.5 17.5 18 19.2" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'setuju':
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M6 5L8.5 7.5M12 3V6.5M18 4.5L16.5 7.5" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M11 10.5L15.5 7C16.5 6.3 17.8 6.8 18 8L19.5 13.5L22.5 16.2C23.5 17.2 23.4 18.8 22.3 19.7L16.8 24C14.8 25.5 11.9 25.2 10.3 23.3L6.2 18.2C5.2 17 5.5 15.2 6.8 14.3L11 10.5Z"
            fill="#FCD0B1"
            stroke="#1E293B"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M11 13.5L16 17.5" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'nyimak':
    default:
      return (
        <svg viewBox="0 0 28 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M10 6.5C10 5 11.5 5 11.5 3.5M15 6.5C15 5 16.5 5 16.5 3.5" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M5.5 10H19.5V19C19.5 21.8 17.3 24 14.5 24H10.5C7.7 24 5.5 21.8 5.5 19V10Z"
            fill="#FEF3C7"
            stroke="#1E293B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M19.5 12H21.5C23.2 12 24.5 13.3 24.5 15C24.5 16.7 23.2 18 21.5 18H19.5" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="7.5" y="11.5" width="10" height="3" rx="1.2" fill="#78350F" />
        </svg>
      );
  }
}
