import { useMemo } from 'react';

interface Particle {
  id: number;
  left: string;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
}

interface GoldParticlesProps {
  count?: number;
  className?: string;
}

export function GoldParticles({ count = 30, className = '' }: GoldParticlesProps) {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 4 + 2, // 2-6px
      delay: Math.random() * 10, // 0-10s delay
      duration: Math.random() * 10 + 8, // 8-18s duration
      opacity: Math.random() * 0.5 + 0.3, // 0.3-0.8 opacity
    }));
  }, [count]);

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute rounded-full"
          style={{
            left: particle.left,
            bottom: '-20px',
            width: particle.size,
            height: particle.size,
            background: `radial-gradient(circle, rgba(255, 184, 0, ${particle.opacity}) 0%, rgba(255, 184, 0, 0) 70%)`,
            boxShadow: `0 0 ${particle.size * 2}px rgba(255, 184, 0, ${particle.opacity * 0.5})`,
            animation: `particle-rise ${particle.duration}s linear infinite`,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
