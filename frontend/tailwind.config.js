/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        md: '2rem',
        lg: '3rem',
        xl: '4rem',
        '2xl': '5rem',
      },
      // No breakpoints: the container is always full width. (The former `sm: '100%'`…
      // entries generated `@media (min-width: 100%)`, invalid CSS that browsers ignored
      // and that Vite 8's lightningcss minifier rejects. The rendering is unchanged.)
      screens: {},
    },
    extend: {
      screens: {
        // Phones in landscape: very little height, used by the game simulator to compact its layout
        short: { raw: '(max-height: 500px)' },
      },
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
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Scroll storytelling animations
        'scroll-fade-up': {
          '0%': { opacity: '0', transform: 'translateY(40px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scroll-fade-left': {
          '0%': { opacity: '0', transform: 'translateX(-40px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scroll-fade-right': {
          '0%': { opacity: '0', transform: 'translateX(40px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scroll-zoom-in': {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'bounce-down': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(10px)' },
        },
        // Premium/Luxe animations
        'float': {
          '0%, 100%': { transform: 'translateY(0) rotate(var(--rotation, 0deg))' },
          '50%': { transform: 'translateY(-15px) rotate(var(--rotation, 0deg))' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'gold-pulse': {
          '0%, 100%': {
            boxShadow: '0 0 20px rgba(255, 184, 0, 0.3), 0 0 40px rgba(255, 184, 0, 0.1)',
            borderColor: 'rgba(255, 184, 0, 0.5)'
          },
          '50%': {
            boxShadow: '0 0 30px rgba(255, 184, 0, 0.5), 0 0 60px rgba(255, 184, 0, 0.2)',
            borderColor: 'rgba(255, 184, 0, 0.8)'
          },
        },
        'gold-shine': {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'particle-rise': {
          '0%': { transform: 'translateY(0) scale(0)', opacity: '0' },
          '10%': { opacity: '1' },
          '90%': { opacity: '1' },
          '100%': { transform: 'translateY(-100vh) scale(1)', opacity: '0' },
        },
        'carousel-scroll': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        // Sonar/radar targeting effect
        'sonar': {
          '0%': { transform: 'scale(0.5)', opacity: '1' },
          '100%': { transform: 'scale(4)', opacity: '0' },
        },
        // Floating action card animation
        'action-card-float': {
          '0%': { transform: 'scale(0.5) translateX(50px)', opacity: '0' },
          '15%': { transform: 'scale(1.05) translateX(0)', opacity: '1' },
          '75%': { transform: 'scale(1) translateX(0)', opacity: '1' },
          '100%': { transform: 'scale(0.9) translateX(30px)', opacity: '0' },
        },
        // Floating inked card animation (shorter, 3 seconds)
        'inked-card-float': {
          '0%': { transform: 'scale(0.5) translateX(50px)', opacity: '0' },
          '20%': { transform: 'scale(1.05) translateX(0)', opacity: '1' },
          '70%': { transform: 'scale(1) translateX(0)', opacity: '1' },
          '100%': { transform: 'scale(0.9) translateX(30px)', opacity: '0' },
        },
        // Floating played card animation (very short, 2 seconds)
        'played-card-float': {
          '0%': { transform: 'scale(0.5) translateX(50px)', opacity: '0' },
          '25%': { transform: 'scale(1.05) translateX(0)', opacity: '1' },
          '65%': { transform: 'scale(1) translateX(0)', opacity: '1' },
          '100%': { transform: 'scale(0.9) translateX(30px)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 1s ease-out both',
        'fade-in-fast': 'fade-in 0.2s ease-out both',
        'scale-in': 'scale-in 0.3s ease-out forwards',
        'pulse-subtle': 'pulse-subtle 3s ease-in-out infinite',
        'fadeInScale': 'fadeInScale 0.5s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'shimmer': 'shimmer 2s ease-in-out infinite',
        'bounce-slow': 'bounce-slow 2s ease-in-out infinite',
        'attention-pulse': 'attention-pulse 8s ease-in-out infinite',
        'slide-up': 'slide-up 0.4s ease-out',
        // Scroll storytelling animations
        'scroll-fade-up': 'scroll-fade-up 0.8s ease-out both',
        'scroll-fade-left': 'scroll-fade-left 0.8s ease-out both',
        'scroll-fade-right': 'scroll-fade-right 0.8s ease-out both',
        'scroll-zoom-in': 'scroll-zoom-in 0.8s ease-out both',
        'bounce-down': 'bounce-down 2s ease-in-out infinite',
        // Premium/Luxe animations
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 8s ease-in-out infinite',
        'gold-pulse': 'gold-pulse 3s ease-in-out infinite',
        'gold-shine': 'gold-shine 3s ease-in-out infinite',
        'particle-rise': 'particle-rise 10s linear infinite',
        'carousel-scroll': 'carousel-scroll 30s linear infinite',
        // Floating action card
        'action-card-float': 'action-card-float 5s ease-out forwards',
        // Floating inked card (2 seconds)
        'inked-card-float': 'inked-card-float 2s ease-out forwards',
        // Floating played card (2 seconds)
        'played-card-float': 'played-card-float 2s ease-out forwards',
      },
    },
  },
  plugins: [
    require('@tailwindcss/container-queries'),
  ],
}
