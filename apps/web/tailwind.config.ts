import type { Config } from 'tailwindcss';

// Theme-aware colours: each resolves to an RGB triplet in globals.css that the
// light theme swaps, so the same utility classes work in both themes.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name: string, shades: number[]) =>
  Object.fromEntries(shades.map((s) => [s, v(`${name}-${s}`)]));

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'Liberation Mono',
          'monospace',
        ],
      },
      colors: {
        // `white` is the contrast colour: white on dark, near-black on light.
        white: v('white'),
        snow: '#ffffff',
        page: v('page'),
        panel: v('panel'),
        card: v('card'),
        neutral: scale('neutral', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        ink: scale('ink', [700, 800, 850, 900, 950]),
        emerald: scale('emerald', [100, 200, 300, 400]),
        amber: scale('amber', [100, 200, 300, 400]),
        red: scale('red', [100, 200, 300, 400]),
        rose: scale('rose', [200, 300, 400]),
        sky: scale('sky', [300, 400]),
        indigo: scale('indigo', [200, 300, 400, 500, 600]),
        violet: scale('violet', [100, 300, 400, 500]),
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        // Accent-driven; the CSS vars fall back to the default brand and are
        // overridden at runtime by white-label branding.
        glow: '0 0 0 1px var(--accent-ring), 0 8px 40px -8px var(--accent-glow)',
        soft: 'var(--shadow-card)',
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
