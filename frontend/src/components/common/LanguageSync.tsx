import { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

/**
 * Composant qui synchronise la langue avec le serveur pour les utilisateurs connectés
 * - Initialise la langue depuis les préférences de l'utilisateur au login
 * - Sauvegarde automatiquement les changements de langue en base de données
 */
export function LanguageSync() {
  const { user, isAuthenticated, updateLanguage } = useAuth();
  const { language, setLanguage } = useLanguage();

  // Initialiser la langue depuis les préférences de l'utilisateur
  useEffect(() => {
    if (user?.preferredLanguage && user.preferredLanguage !== language) {
      setLanguage(user.preferredLanguage as any);
    }
  }, [user?.preferredLanguage]);

  // Sauvegarder les changements de langue en base de données
  useEffect(() => {
    if (isAuthenticated && user && language !== user.preferredLanguage) {
      updateLanguage(language).catch((error) => {
        console.error('Failed to update language preference:', error);
      });
    }
  }, [language, isAuthenticated]);

  return null; // Ce composant ne rend rien
}
