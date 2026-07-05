import { Coffee } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const KOFI_URL = 'https://ko-fi.com/J3J31LTBYI';

export function SupportBanner() {
  const { t } = useLanguage();

  return (
    <div className="w-full bg-gray-950/80 border-b border-amber-500/20">
      <div className="container py-2 flex flex-col sm:flex-row items-center justify-center gap-2 text-center text-sm">
        <span className="text-gray-300">{t.home.support.message}</span>
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold bg-amber-500 hover:bg-amber-400 text-gray-900 transition-colors"
        >
          <Coffee className="w-4 h-4" />
          {t.home.support.cta}
        </a>
      </div>
    </div>
  );
}
