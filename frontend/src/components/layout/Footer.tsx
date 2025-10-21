import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';

export function Footer() {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-950 border-t border-gray-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Disclaimer */}
        <div className="text-center text-xs text-gray-500 space-y-2 mb-4">
          <p className="font-semibold text-gray-400">{t.footer.disclaimer.title}</p>
          <p>{t.footer.disclaimer.text}</p>
          <p>{t.footer.disclaimer.trademark}</p>
        </div>

        {/* External Links */}
        <div className="flex justify-center gap-6 mb-3 text-xs">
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
        </div>

        {/* Legal Links */}
        <div className="flex justify-center gap-4 mb-4 text-xs">
          <Link
            to="/legal-notice"
            className="text-gray-500 hover:text-purple-400 transition"
          >
            {t.footer.links.legalNotice}
          </Link>
          <span className="text-gray-700">•</span>
          <Link
            to="/terms-of-service"
            className="text-gray-500 hover:text-purple-400 transition"
          >
            {t.footer.links.terms}
          </Link>
          <span className="text-gray-700">•</span>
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
