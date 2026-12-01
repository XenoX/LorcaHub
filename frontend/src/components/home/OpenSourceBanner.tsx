import { useLanguage } from '../../i18n/LanguageContext';
import { GitHubIcon, GITHUB_REPO_URL } from '../common/GitHubIcon';

export function OpenSourceBanner() {
  const { t } = useLanguage();

  return (
    <div className="w-full bg-gradient-to-r from-purple-700 via-purple-600 to-amber-500 shadow-lg shadow-purple-900/40">
      <div className="container py-3 sm:py-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-center sm:text-left">
        <div className="flex items-center gap-3">
          <span className="hidden sm:flex shrink-0 w-10 h-10 rounded-full bg-white/15 items-center justify-center">
            <GitHubIcon className="w-6 h-6 text-white" />
          </span>
          <div>
            <p className="text-base sm:text-lg font-bold text-white">{t.home.openSource.title}</p>
            <p className="text-sm text-purple-50/90">{t.home.openSource.message}</p>
          </div>
        </div>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold bg-white text-gray-900 hover:bg-gray-100 shadow transition-colors"
        >
          <GitHubIcon className="w-4 h-4" />
          {t.home.openSource.cta}
        </a>
      </div>
    </div>
  );
}
