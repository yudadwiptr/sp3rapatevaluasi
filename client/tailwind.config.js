/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        stampSlam: {
          '0%': { opacity: '0', transform: 'scale(2.4) rotate(-22deg)' },
          '70%': { opacity: '1', transform: 'scale(0.94) rotate(-12deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-13deg)' },
        },
        slideDownFade: {
          '0%': { opacity: '0', transform: 'translateY(-16px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(239, 68, 68, 0.45)' },
          '50%': { boxShadow: '0 0 24px 6px rgba(239, 68, 68, 0.28)' },
        },
      },
      animation: {
        'stamp-slam': 'stampSlam 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-down': 'slideDownFade 0.28s ease-out forwards',
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
