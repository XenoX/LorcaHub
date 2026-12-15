import { createPortal } from 'react-dom';
import { Droplet, Eye, Play, Layers2, Trash } from 'lucide-react';

interface FloatingActionCardProps {
  imageUrl: string;
  position: 'top' | 'bottom'; // top = adversaire, bottom = joueur
  onComplete: () => void;
  variant?: 'action' | 'played' | 'inked' | 'reveal' | 'alter' | 'discard'; // action: 5s, played: 2s, inked: 3s, reveal: 3s, alter: 2s, discard: 2s
  label?: string; // Optional label for reveal variant
}

export function FloatingActionCard({ imageUrl, position, onComplete, variant = 'action', label }: FloatingActionCardProps) {
  const animationClass = variant === 'inked' || variant === 'reveal'
    ? 'animate-inked-card-float'
    : variant === 'played' || variant === 'alter' || variant === 'discard'
      ? 'animate-played-card-float'
      : 'animate-action-card-float';

  const borderClass = variant === 'inked'
    ? 'border-4 border-blue-500'
    : variant === 'reveal'
      ? 'border-4 border-amber'
      : variant === 'discard'
        ? 'border-4 border-red-500'
        : 'border-4 border-green-500'; // green for played, action, and alter

  return createPortal(
    <div
      className={`fixed right-[5%] z-[100] pointer-events-none ${
        position === 'top' ? 'top-[10%]' : 'bottom-[10%]'
      }`}
      onAnimationEnd={onComplete}
    >
      <div className={`relative ${animationClass}`}>
        <img
          src={imageUrl}
          alt="Card"
          className={`h-[30vh] max-h-[380px] w-auto rounded-lg shadow-2xl
                     drop-shadow-[0_0_25px_rgba(255,255,255,0.3)] ${borderClass} box-border`}
        />
        <div className={`absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/70 rounded-full flex items-center gap-2 ${label ? 'px-3 py-2' : 'p-2.5'}`}>
          {variant === 'inked' ? (
            <>
              <Droplet className="w-7 h-7 text-cyan-400" strokeWidth={2.5} />
              {label && <span className="text-cyan-400 font-bold text-sm">{label}</span>}
            </>
          ) : variant === 'reveal' ? (
            <>
              <Eye className="w-7 h-7 text-amber" strokeWidth={2.5} />
              {label && <span className="text-amber font-bold text-sm">{label}</span>}
            </>
          ) : variant === 'alter' ? (
            <>
              <Layers2 className="w-7 h-7 text-green-400" strokeWidth={2.5} />
              {label && <span className="text-green-400 font-bold text-sm">{label}</span>}
            </>
          ) : variant === 'discard' ? (
            <>
              <Trash className="w-7 h-7 text-red-400" strokeWidth={2.5} />
              {label && <span className="text-red-400 font-bold text-sm">{label}</span>}
            </>
          ) : (
            <>
              <Play className="w-7 h-7 text-green-400" strokeWidth={2.5} />
              {label && <span className="text-green-400 font-bold text-sm">{label}</span>}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
