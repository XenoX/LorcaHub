import { useEffect, useState } from 'react';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotation: number;
  color: string;
  size: number;
  speedY: number;
  speedX: number;
  speedRotation: number;
}

const COLORS = [
  '#f94144', // red
  '#f3722c', // orange
  '#f8961e', // yellow-orange
  '#f9c74f', // yellow
  '#90be6d', // green
  '#43aa8b', // teal
  '#577590', // blue
  '#9b5de5', // purple
  '#f15bb5', // pink
  '#00bbf9', // cyan
];

interface ConfettiProps {
  active?: boolean;
  duration?: number; // in milliseconds
  particleCount?: number;
}

export function Confetti({ active = true, duration = 5000, particleCount = 150 }: ConfettiProps) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
  const [isVisible, setIsVisible] = useState(active);

  useEffect(() => {
    if (!active) {
      setIsVisible(false);
      return;
    }

    // Generate confetti pieces
    const newPieces: ConfettiPiece[] = [];
    for (let i = 0; i < particleCount; i++) {
      newPieces.push({
        id: i,
        x: Math.random() * 100, // percentage
        y: -10 - Math.random() * 20, // start above viewport
        rotation: Math.random() * 360,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 8 + Math.random() * 8,
        speedY: 2 + Math.random() * 3,
        speedX: (Math.random() - 0.5) * 2,
        speedRotation: (Math.random() - 0.5) * 10,
      });
    }
    setPieces(newPieces);
    setIsVisible(true);

    // Animate
    let animationFrame: number;
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      const deltaTime = (currentTime - lastTime) / 16; // normalize to ~60fps
      lastTime = currentTime;

      setPieces(prevPieces =>
        prevPieces.map(piece => ({
          ...piece,
          y: piece.y + piece.speedY * deltaTime,
          x: piece.x + piece.speedX * deltaTime,
          rotation: piece.rotation + piece.speedRotation * deltaTime,
        }))
      );

      animationFrame = requestAnimationFrame(animate);
    };

    animationFrame = requestAnimationFrame(animate);

    // Stop after duration
    const timeout = setTimeout(() => {
      cancelAnimationFrame(animationFrame);
      setIsVisible(false);
    }, duration);

    return () => {
      cancelAnimationFrame(animationFrame);
      clearTimeout(timeout);
    };
  }, [active, duration, particleCount]);

  if (!isVisible || pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
      {pieces.map(piece => (
        <div
          key={piece.id}
          className="absolute"
          style={{
            left: `${piece.x}%`,
            top: `${piece.y}%`,
            width: piece.size,
            height: piece.size * 0.6,
            backgroundColor: piece.color,
            transform: `rotate(${piece.rotation}deg)`,
            opacity: piece.y > 100 ? 0 : 1,
            transition: 'opacity 0.5s',
          }}
        />
      ))}
    </div>
  );
}
