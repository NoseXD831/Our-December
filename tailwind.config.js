/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bloom: {
          50: '#fdf8f6',
          100: '#f8ece7',
          200: '#f0d5ca',
          300: '#e3b6a4',
          400: '#d2927a',
          500: '#bd6f55',
          600: '#a2563f',
          700: '#854433',
          800: '#6c382c',
          900: '#5a3026',
        },
        ink: {
          50: '#f7f6f5',
          100: '#e9e6e3',
          200: '#d3cdc7',
          300: '#b3a89f',
          400: '#8d7e72',
          500: '#71645a',
          600: '#5a4f47',
          700: '#48403a',
          800: '#332c28',
          900: '#211c1a',
          950: '#141110',
        },
        gold: {
          200: '#f3e4c4',
          300: '#e9d5a8',
          400: '#d9b876',
          500: '#c69a4e',
          600: '#a87c38',
        },
        cream: {
          50: '#fdfbf6',
          100: '#f7f0e2',
          200: '#efe3cb',
          300: '#e3d1ab',
          400: '#cdb27f',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(33, 28, 26, 0.25)',
        glow: '0 0 0 1px rgba(201, 164, 92, 0.25), 0 8px 30px -8px rgba(201, 164, 92, 0.35)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out both',
        'rise-in': 'rise-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
