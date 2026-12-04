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
        'draw-card': {
          '0%': { transform: 'translateY(-100px) scale(0.8)', opacity: '0' },
          '50%': { transform: 'translateY(-20px) scale(1.1)', opacity: '1' },
          '70%': { transform: 'translateY(-10px) scale(1.05)' },
          '100%': { transform: 'translateY(-16px) scale(1.05)' },
        },
        // Gaming/esport animations for duel room
        'pulse-glow-purple': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(139, 92, 246, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(139, 92, 246, 0.6)' },
        },
        'pulse-glow-amber': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(245, 158, 11, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(245, 158, 11, 0.6)' },
        },
        'pulse-glow-blue': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(59, 130, 246, 0.6)' },
        },
        'pulse-glow-green': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(16, 185, 129, 0.6)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'border-flow': {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        'coin-flip': {
          '0%': { transform: 'rotateY(0deg)' },
          '100%': { transform: 'rotateY(1800deg)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'vs-pulse': {
          '0%, 100%': { transform: 'scale(1)', textShadow: '0 0 20px rgba(255, 255, 255, 0.3)' },
          '50%': { transform: 'scale(1.1)', textShadow: '0 0 40px rgba(255, 255, 255, 0.6)' },
        },
        // Turn overlay animations
        'your-turn': {
          '0%': { transform: 'scale(0.5)', opacity: '0' },
          '15%': { transform: 'scale(1.2)', opacity: '1' },
          '30%': { transform: 'scale(1)', opacity: '1' },
          '80%': { transform: 'scale(1)', opacity: '1' },
          '100%': { transform: 'scale(1.1)', opacity: '0' },
        },
        'opponent-turn': {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '20%': { opacity: '1', transform: 'translateY(0)' },
          '80%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(20px)' },
        },
        'pulse-glow-red': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)' },
          '50%': { boxShadow: '0 0 50px rgba(239, 68, 68, 0.9)' },
        },
        'card-played': {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '40%': { transform: 'scale(1.1)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'separator-pulse': {
          '0%, 100%': { opacity: '0.6', boxShadow: '0 0 10px currentColor' },
          '50%': { opacity: '1', boxShadow: '0 0 25px currentColor' },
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
        'draw-card': 'draw-card 0.5s ease-out forwards',
        // Gaming/esport animations
        'pulse-glow-purple': 'pulse-glow-purple 2s ease-in-out infinite',
        'pulse-glow-amber': 'pulse-glow-amber 2s ease-in-out infinite',
        'pulse-glow-blue': 'pulse-glow-blue 2s ease-in-out infinite',
        'pulse-glow-green': 'pulse-glow-green 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.4s ease-out',
        'slide-down': 'slide-down 0.4s ease-out',
        'border-flow': 'border-flow 3s ease infinite',
        'coin-flip': 'coin-flip 1s ease-out',
        'pop-in': 'pop-in 0.3s ease-out',
        'vs-pulse': 'vs-pulse 2s ease-in-out infinite',
        // Turn overlay animations
        'your-turn': 'your-turn 2s ease-out forwards',
        'opponent-turn': 'opponent-turn 1.5s ease-out forwards',
        'pulse-glow-red': 'pulse-glow-red 1s ease-in-out infinite',
        'card-played': 'card-played 0.4s ease-out forwards',
        'separator-pulse': 'separator-pulse 2s ease-in-out infinite',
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
