import { Link } from 'react-router-dom';
import { Instagram } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { KofiButton } from '../common/KofiButton';
import { GitHubIcon, GITHUB_REPO_URL } from '../common/GitHubIcon';

export function Footer() {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-950 border-t border-gray-800 mt-auto">
      <div className="container py-6">
        {/* Disclaimer */}
        <div className="text-center text-xs text-gray-500 space-y-2 mb-4">
          <p className="font-semibold text-gray-400">{t.footer.disclaimer.title}</p>
          <p>{t.footer.disclaimer.text}</p>
          <p>{t.footer.disclaimer.trademark}</p>
        </div>

        {/* External Links */}
        <div className="flex flex-wrap justify-center gap-3 sm:gap-6 mb-3 text-xs">
          <a
            href="https://www.disneylorcana.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-amber-400 transition"
          >
            {t.footer.links.officialSite}
          </a>
          <a
            href="https://www.ravensburger.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-amber-400 transition"
          >
            Ravensburger
          </a>
          <a
            href="https://discord.gg/Sz6u6Uv2Nr"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-purple-400 transition flex items-center gap-1"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
            {t.footer.links.discordCommunity}
          </a>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white transition flex items-center gap-1"
          >
            <GitHubIcon className="w-4 h-4" />
            {t.footer.links.github}
          </a>
          <a
            href="https://www.instagram.com/lorcahub"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-pink-400 transition flex items-center gap-1"
          >
            <Instagram className="w-4 h-4" />
            Instagram
          </a>
        </div>

        {/* Ko-fi Support Button */}
        <KofiButton />

        {/* Legal Links */}
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-1 sm:gap-x-4 mb-4 text-xs">
          <Link
            to="/brand-kit"
            className="text-gray-500 hover:text-amber-400 transition"
          >
            {t.footer.links.brandKit}
          </Link>
          <span className="text-gray-700 hidden sm:inline">•</span>
          <Link
            to="/developers"
            className="text-gray-500 hover:text-amber-400 transition"
          >
            {t.footer.links.developers}
          </Link>
          <span className="text-gray-700 hidden sm:inline">•</span>
          <Link
            to="/legal-notice"
            className="text-gray-500 hover:text-purple-400 transition"
          >
            {t.footer.links.legalNotice}
          </Link>
          <span className="text-gray-700 hidden sm:inline">•</span>
          <Link
            to="/terms-of-service"
            className="text-gray-500 hover:text-purple-400 transition"
          >
            {t.footer.links.terms}
          </Link>
          <span className="text-gray-700 hidden sm:inline">•</span>
          <Link
            to="/privacy-policy"
            className="text-gray-500 hover:text-purple-400 transition"
          >
            {t.footer.links.privacy}
          </Link>
        </div>

        {/* Copyright */}
        <div className="text-center text-xs text-gray-600">
          <p>© {currentYear} LorcaHub - {t.footer.community}</p>
        </div>
      </div>
    </footer>
  );
}
