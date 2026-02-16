import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { deckService } from '@/services/deckService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcons } from './ColorIcon';

interface CardDecksSectionProps {
  cardId: string;
}

export function CardDecksSection({ cardId }: CardDecksSectionProps) {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const { data } = useQuery({
    queryKey: ['my-decks-with-card', cardId],
    queryFn: () => deckService.getMyDecksWithCard(cardId),
    enabled: isAuthenticated && !!cardId,
  });

  if (!isAuthenticated || !data?.decks?.length) return null;

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
        {t.cardDetails.myDecks}
      </h3>
      <div className="space-y-2">
        {data.decks.map(deck => (
          <a
            key={deck.id}
            href={`/decks/${deck.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between bg-gray-700/50 rounded-lg p-2.5 hover:bg-gray-600/50 transition-colors group"
          >
            <span className="text-sm text-white group-hover:text-purple-300 truncate">
              {deck.name}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-mono">×{deck.quantity}</span>
              <ColorIcons colors={deck.colors} size="sm" />
              <ExternalLink size={14} className="text-gray-500 group-hover:text-purple-400" />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
