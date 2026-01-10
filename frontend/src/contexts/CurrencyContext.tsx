import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useLanguage } from '../i18n/LanguageContext';

// Types
export type Currency = 'EUR' | 'USD' | 'GBP';

interface ExchangeRates {
  USD: number;
  GBP: number;
}

interface FormatPriceOptions {
  decimals?: boolean; // true = 2 decimals, false = rounded (default: true)
}

interface CurrencyContextType {
  currency: Currency;
  exchangeRates: ExchangeRates;
  formatPrice: (priceInEur: number | null | undefined, options?: FormatPriceOptions) => string | null;
  isLoading: boolean;
}

// Default exchange rates (fallback if API fails)
const DEFAULT_RATES: ExchangeRates = {
  USD: 1.08,
  GBP: 0.85,
};

// API endpoint (rates are cached in Redis server-side for 4 hours)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Create context
const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

// Provider props
interface CurrencyProviderProps {
  children: ReactNode;
}

export function CurrencyProvider({ children }: CurrencyProviderProps) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>(DEFAULT_RATES);
  const [isLoading, setIsLoading] = useState(true);

  // Get user's preferred currency (default to EUR)
  const currency: Currency = (user?.preferredCurrency as Currency) || 'EUR';

  // Fetch exchange rates from our backend (cached in Redis for 4 hours)
  // Only fetch if user's currency is not EUR (prices are already in EUR)
  useEffect(() => {
    if (currency === 'EUR') {
      setIsLoading(false);
      return;
    }

    const fetchRates = async () => {
      try {
        const response = await fetch(`${API_URL}/api/exchange-rates`);
        const data = await response.json();

        if (data.rates) {
          setExchangeRates({
            USD: data.rates.USD || DEFAULT_RATES.USD,
            GBP: data.rates.GBP || DEFAULT_RATES.GBP,
          });
        }
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
        // Use default rates on error
        setExchangeRates(DEFAULT_RATES);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRates();
  }, [currency]);

  // Format price with currency conversion
  const formatPrice = useCallback((
    priceInEur: number | null | undefined,
    options: FormatPriceOptions = {}
  ): string | null => {
    if (priceInEur === null || priceInEur === undefined) {
      return null;
    }

    const { decimals = true } = options;

    // Convert price if not EUR
    let convertedPrice = priceInEur;
    if (currency !== 'EUR') {
      const rate = exchangeRates[currency];
      convertedPrice = priceInEur * rate;
    }

    // Round if no decimals
    if (!decimals) {
      convertedPrice = Math.round(convertedPrice);
    }

    // Format with locale
    return convertedPrice.toLocaleString(language, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0,
    });
  }, [currency, exchangeRates, language]);

  const value: CurrencyContextType = {
    currency,
    exchangeRates,
    formatPrice,
    isLoading,
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

// Custom hook to use the context
export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
