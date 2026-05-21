import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#18B6C6',
          50:  '#e8f9fb',
          100: '#cdf1f4',
          200: '#9be3ea',
          300: '#5bd2dc',
          400: '#2cc2cf',
          500: '#18B6C6',
          600: '#0e96a4',
          700: '#08777C',
          800: '#085c63',
          900: '#08474c',
        },
        ink: '#0B0F14',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #18B6C6 0%, #08777C 100%)',
      },
      animation: {
        'fade-up': 'fadeUp 0.4s ease-out both',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
export default config;
