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
    <div className={`flex items-center gap-3 ${className}`}>
      <label htmlFor="collection-visibility-toggle" className="text-gray-400 text-sm">
        <span className="hidden sm:inline">{t.collection?.publicCollection || 'Public Collection'}</span>
        <span className="sm:hidden">{t.collection?.public || 'Publique'}</span>
      </label>
      <button
        id="collection-visibility-toggle"
        onClick={handleToggle}
        disabled={isLoading}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${
          user.isPublicCollection ? 'bg-purple-600' : 'bg-gray-600'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-label={t.collection?.toggleVisibility || 'Toggle collection visibility'}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            user.isPublicCollection ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}
