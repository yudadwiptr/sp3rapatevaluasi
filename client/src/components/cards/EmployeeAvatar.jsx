import React from 'react';
import { EMPLOYEE_AVATARS } from '../../lib/rolesMeta';

/**
 * Upgraded cel-shaded cartoon corporate employee avatars matching the thick-outline style of aset1.jpeg.
 * Diverse hairstyles, expressions, office attire, and subtle office backdrops (zero emojis).
 */
export default function EmployeeAvatar({ avatarId = 1, className = 'w-full h-full' }) {
  const cfg = EMPLOYEE_AVATARS.find((a) => a.id === Number(avatarId)) || EMPLOYEE_AVATARS[0];

  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`Avatar ${cfg.label}`}
    >
      <defs>
        <linearGradient id={`avbg-${cfg.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={cfg.bg} />
          <stop offset="100%" stopColor={cfg.bgAccent} />
        </linearGradient>
      </defs>

      {/* Office Gradient Backdrop */}
      <rect width="120" height="120" fill={`url(#avbg-${cfg.id})`} />
      {/* Subtle Office Cubicle / Window Geometry */}
      <rect x="8" y="10" width="32" height="24" rx="4" fill="#FFFFFF" opacity="0.32" />
      <line x1="14" y1="18" x2="34" y2="18" stroke="#1E293B" strokeWidth="2" opacity="0.12" strokeLinecap="round" />
      <line x1="14" y1="25" x2="28" y2="25" stroke="#1E293B" strokeWidth="2" opacity="0.12" strokeLinecap="round" />
      <circle cx="102" cy="24" r="18" fill="#FFFFFF" opacity="0.28" />

      {/* Back hair layer for long / bob hairstyles */}
      {cfg.hairStyle === 'bob' && (
        <path
          d="M28 52 C26 24, 42 13, 60 13 C78 13, 94 24, 92 52 L95 76 C88 80, 78 80, 74 75 L46 75 C42 80, 32 80, 25 76 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {cfg.hairStyle === 'bun' && (
        <circle cx="60" cy="14" r="12" fill={cfg.hair} stroke="#1E293B" strokeWidth="3.2" />
      )}

      {/* Shoulders & Blazer/Shirt */}
      <path
        d="M14 122 C16 90, 33 78, 60 78 C87 78, 104 90, 106 122 Z"
        fill={cfg.shirt}
        stroke="#1E293B"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      {/* Jacket Lapels for blazer style */}
      {cfg.outfit === 'blazer' && (
        <g>
          <path
            d="M44 79 L60 110 L76 79 L60 78 Z"
            fill="#F8FAFC"
            stroke="#1E293B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M44 79 L52 103 L40 100 L35 84 Z M76 79 L68 103 L80 100 L85 84 Z"
            fill={cfg.shirt}
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      )}
      {/* Shirt Collar */}
      {cfg.outfit !== 'blazer' && (
        <path
          d="M46 76 L60 93 L74 76 L67 72 L60 82 L53 72 Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {/* Accessories: Tie / Bowtie / Scarf / Lanyard */}
      {cfg.accessory === 'tie' && (
        <path
          d="M56.5 87 L63.5 87 L65.5 113 L60 120 L54.5 113 Z"
          fill={cfg.tieColor || '#DC2626'}
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {cfg.accessory === 'bowtie' && (
        <g>
          <path
            d="M48 86 L60 92 L48 98 Z M72 86 L60 92 L72 98 Z"
            fill="#F59E0B"
            stroke="#1E293B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="92" r="3.6" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.2" />
        </g>
      )}
      {cfg.accessory === 'scarf' && (
        <path
          d="M39 81 Q60 94 81 81 L83 92 Q60 105 37 92 Z"
          fill="#F59E0B"
          stroke="#1E293B"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      )}

      {/* Neck & Chin Shadow */}
      <rect
        x="51"
        y="64"
        width="18"
        height="17"
        rx="6"
        fill={cfg.skin}
        stroke="#1E293B"
        strokeWidth="3"
      />
      <path d="M52 69 Q60 75 68 69 L68 74 Q60 78 52 74 Z" fill="#000000" opacity="0.12" />

      {/* Ears */}
      <circle cx="34" cy="51" r="6" fill={cfg.skin} stroke="#1E293B" strokeWidth="3" />
      <circle cx="86" cy="51" r="6" fill={cfg.skin} stroke="#1E293B" strokeWidth="3" />

      {/* Head */}
      <rect
        x="35"
        y="21"
        width="50"
        height="53"
        rx="23"
        fill={cfg.skin}
        stroke="#1E293B"
        strokeWidth="3.5"
      />

      {/* Front Hair Styles */}
      {cfg.hairStyle === 'spiky' && (
        <path
          d="M33 45 C32 23, 44 13, 60 13 C70 13, 76 16, 82 12 C81 19, 88 26, 87 45 C82 34, 73 28, 60 29 C48 30, 39 35, 33 45 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {cfg.hairStyle === 'parted' && (
        <path
          d="M33 46 C32 21, 45 14, 61 14 C77 14, 88 23, 87 46 C81 36, 73 30, 62 30 C54 30, 48 35, 44 31 C40 36, 36 40, 33 46 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {cfg.hairStyle === 'bob' && (
        <path
          d="M33 47 C34 23, 45 16, 60 16 C75 16, 86 23, 87 47 C79 34, 70 28, 56 30 C46 31, 39 37, 33 47 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {cfg.hairStyle === 'bun' && (
        <path
          d="M34 46 C33 22, 46 15, 60 15 C74 15, 87 22, 86 46 C79 35, 70 29, 60 29 C50 29, 41 35, 34 46 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {cfg.hairStyle === 'curly' && (
        <path
          d="M32 45 C29 34, 34 22, 44 18 C49 12, 60 11, 68 15 C78 14, 88 22, 88 35 C89 40, 87 44, 85 46 C78 35, 69 30, 60 31 C50 30, 40 35, 32 45 Z"
          fill={cfg.hair}
          stroke="#1E293B"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}

      {/* Subtle hair shine */}
      <path d="M47 22 Q60 18 72 22" fill="none" stroke="#FFFFFF" strokeWidth="2.2" opacity="0.22" strokeLinecap="round" />

      {/* Headset */}
      {cfg.accessory === 'headset' && (
        <g>
          <path
            d="M30 49 C30 22, 90 22, 90 49"
            fill="none"
            stroke="#334155"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <rect x="25" y="42" width="9" height="17" rx="4.5" fill="#475569" stroke="#1E293B" strokeWidth="2.6" />
          <rect x="86" y="42" width="9" height="17" rx="4.5" fill="#475569" stroke="#1E293B" strokeWidth="2.6" />
          <path d="M89 56 Q80 68 67 65" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Eyebrows */}
      <path d="M43 40 Q49 37.5 54 40" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M66 40 Q71 37.5 77 40" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />

      {/* Eyes */}
      <circle cx="49" cy="48" r="3.6" fill="#1E293B" />
      <circle cx="71" cy="48" r="3.6" fill="#1E293B" />
      <circle cx="50.3" cy="46.6" r="1.3" fill="#FFFFFF" />
      <circle cx="72.3" cy="46.6" r="1.3" fill="#FFFFFF" />

      {/* Cheek blush */}
      <ellipse cx="42" cy="56" rx="4" ry="2.2" fill="#F87171" opacity="0.26" />
      <ellipse cx="78" cy="56" rx="4" ry="2.2" fill="#F87171" opacity="0.26" />

      {/* Glasses */}
      {cfg.accessory === 'glasses' && (
        <g fill="none" stroke="#1E293B" strokeWidth="2.6">
          <rect x="39" y="41.5" width="18" height="13" rx="4.5" fill="#FFFFFF" fillOpacity="0.26" />
          <rect x="63" y="41.5" width="18" height="13" rx="4.5" fill="#FFFFFF" fillOpacity="0.26" />
          <line x1="57" y1="48" x2="63" y2="48" />
        </g>
      )}

      {/* Expression / Smile */}
      <path
        d={cfg.smirk ? 'M53 60 Q62 65 70 58' : 'M52 59.5 Q60 66 68 59.5'}
        fill="none"
        stroke="#1E293B"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Corporate ID Badge pinned on pocket */}
      <rect
        x="73"
        y="93"
        width="14"
        height="17"
        rx="2.5"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="2.2"
      />
      <rect x="75.5" y="95.5" width="9" height="4" rx="1" fill="#3B82F6" />
      <line x1="76" y1="103.5" x2="84" y2="103.5" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
