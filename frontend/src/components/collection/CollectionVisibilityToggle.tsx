import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';

interface CollectionVisibilityToggleProps {
  className?: string;
}

export function CollectionVisibilityToggle({ className = '' }: CollectionVisibilityToggleProps) {
  const { user, toggleCollectionVisibility } = useAuth();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);

  if (!user) return null;

  const handleToggle = async () => {
    try {
      setIsLoading(true);
      await toggleCollectionVisibility(!user.isPublicCollection);
    } catch (error) {
      console.error('Failed to toggle collection visibility:', error);
      alert(t.collection?.toggleError || 'Failed to toggle collection visibility');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div>
        <label htmlFor="collection-visibility-toggle" className="text-white font-semibold">
          {t.collection?.publicCollection || 'Public Collection'}
        </label>
        <p className="text-sm text-gray-400 mt-1">
          {t.collection?.publicCollectionDescription ||
            'Allow others to view your collection via a shareable link'}
        </p>
      </div>
      <button
        id="collection-visibility-toggle"
        onClick={handleToggle}
        disabled={isLoading}
        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${
          user.isPublicCollection ? 'bg-purple-600' : 'bg-gray-600'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-label={t.collection?.toggleVisibility || 'Toggle collection visibility'}
      >
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
            user.isPublicCollection ? 'translate-x-7' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}
