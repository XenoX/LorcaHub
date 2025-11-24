import { useEffect } from 'react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface ActionCardAnimationProps {
  card: CardInGame | null;
  onComplete: () => void;
}

export function ActionCardAnimation({ card, onComplete }: ActionCardAnimationProps) {
  const { language } = useLanguage();

  useEffect(() => {
    if (card) {
      // Animation duration: 500ms
      const timer = setTimeout(() => {
        onComplete();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [card, onComplete]);

  if (!card) return null;

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 pointer-events-none">
      <div className="animate-[fadeInScale_0.5s_ease-out]">
        <img
          src={imageUrl}
          alt={cardName}
          className="w-64 h-auto rounded-2xl shadow-2xl"
        />
      </div>
    </div>
  );
}
