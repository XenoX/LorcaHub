import { useTranslation } from '../i18n/LanguageContext';

/**
 * Hook to get a translated API error message
 * Returns a function that translates error codes to localized messages
 */
export function useApiError() {
  const t = useTranslation();

  /**
   * Translate an API error code to a localized message
   * @param errorCode - The error code from the API response
   * @param fallbackMessage - Optional fallback message if translation not found
   * @returns Translated error message
   */
  const translateError = (errorCode: string | undefined | null, fallbackMessage?: string): string => {
    if (!errorCode) {
      return fallbackMessage || t.apiErrors.INTERNAL_SERVER_ERROR;
    }

    // Check if the error code exists in translations
    const translatedMessage = (t.apiErrors as any)[errorCode];

    if (translatedMessage) {
      return translatedMessage;
    }

    // If no translation found, return the error code or fallback
    return fallbackMessage || errorCode;
  };

  return { translateError };
}
