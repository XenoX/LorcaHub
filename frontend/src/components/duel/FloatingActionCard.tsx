import { createPortal } from 'react-dom';

interface FloatingActionCardProps {
  imageUrl: string;
  position: 'top' | 'bottom'; // top = adversaire, bottom = joueur
  onComplete: () => void;
}

export function FloatingActionCard({ imageUrl, position, onComplete }: FloatingActionCardProps) {
  return createPortal(
    <div
      className={`fixed right-[5%] z-[100] pointer-events-none ${
        position === 'top' ? 'top-[10%]' : 'bottom-[10%]'
      }`}
      onAnimationEnd={onComplete}
    >
      <img
        src={imageUrl}
        alt="Action card"
        className="h-[40vh] max-h-[500px] w-auto rounded-xl shadow-2xl animate-action-card-float
                   drop-shadow-[0_0_30px_rgba(255,255,255,0.3)]"
      />
    </div>,
    document.body
  );
}
