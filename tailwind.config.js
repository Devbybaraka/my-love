/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Holiday palette: deep evergreen, snow off-white, warm crimson, gold.
        cream: '#F8FAFC',
        sand: '#E6EDF3',
        ivory: '#FFFFFF',
        ink: '#13231C',
        muted: '#5B6B64',
        gold: {
          DEFAULT: '#D97706',
          soft: '#F3C98B',
          deep: '#B45309',
        },
        blush: {
          DEFAULT: '#FBE9EA',
          soft: '#FEF4F4',
          deep: '#B91C1C',
        },
        // Christmas accents.
        pine: {
          DEFAULT: '#0F291E',
          soft: '#1B4231',
          deep: '#081A12',
        },
        berry: {
          DEFAULT: '#B91C1C',
          soft: '#D9534F',
          deep: '#8F1414',
        },
        snow: '#F8FAFC',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        hand: ['Caveat', 'cursive'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      letterSpacing: {
        luxe: '0.3em',
      },
      boxShadow: {
        soft: '0 16px 38px -30px rgba(11,23,18,0.18), 0 1px 3px rgba(11,23,18,0.04)',
        hair: '0 1px 2px rgba(11,23,18,0.06)',
        gold: '0 14px 30px -24px rgba(217,119,6,0.40)',
        glow: '0 12px 30px -24px rgba(217,119,6,0.30)',
      },
      borderRadius: {
        luxe: '4px',
      },
      animation: {
        'fade-up': 'fadeUp .9s cubic-bezier(.16,.8,.3,1) both',
        'slide-in': 'slideIn .8s cubic-bezier(.16,.8,.3,1) both',
        'soft-pulse': 'softPulse 4s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(18px)' },
          '100%': { opacity: 1, transform: 'none' },
        },
        slideIn: {
          '0%': { opacity: 0, transform: 'translate3d(-22px, 12px, 0)' },
          '100%': { opacity: 1, transform: 'none' },
        },
        softPulse: {
          '0%,100%': { opacity: 0.45 },
          '50%': { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
