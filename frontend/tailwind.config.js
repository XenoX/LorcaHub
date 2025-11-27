/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Lorcana ink colors
        amber: {
          DEFAULT: '#FFB800',
          light: '#FFD666',
          dark: '#CC9300',
        },
        amethyst: {
          DEFAULT: '#9D5CD0',
          light: '#C599E8',
          dark: '#7C3FA6',
        },
        emerald: {
          DEFAULT: '#00B050',
          light: '#66D991',
          dark: '#008C3E',
        },
        ruby: {
          DEFAULT: '#E0115F',
          light: '#FF6BA0',
          dark: '#B30E4D',
        },
        sapphire: {
          DEFAULT: '#0066CC',
          light: '#6699FF',
          dark: '#0052A3',
        },
        steel: {
          DEFAULT: '#8C8C8C',
          light: '#B3B3B3',
          dark: '#666666',
        },
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'pulse-subtle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
        'fadeInScale': {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(100%)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'shimmer': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'bounce-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'attention-pulse': {
          '0%, 85%, 100%': { transform: 'scale(1)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' },
          '90%': { transform: 'scale(1.05)', boxShadow: '0 0 30px rgba(147, 51, 234, 0.5)' },
          '95%': { transform: 'scale(1.02)', boxShadow: '0 0 20px rgba(147, 51, 234, 0.3)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 1s ease-out both',
        'scale-in': 'scale-in 0.3s ease-out forwards',
        'pulse-subtle': 'pulse-subtle 3s ease-in-out infinite',
        'fadeInScale': 'fadeInScale 0.5s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'shimmer': 'shimmer 2s ease-in-out infinite',
        'bounce-slow': 'bounce-slow 2s ease-in-out infinite',
        'attention-pulse': 'attention-pulse 8s ease-in-out infinite',
      },
    },
  },
  plugins: [
    require('@tailwindcss/container-queries'),
  ],
}
