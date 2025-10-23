import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useLanguage } from '@/i18n/LanguageContext';
import { Link } from 'react-router-dom';

export function LegalNoticePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-4xl mx-auto">
          {/* Title */}
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-8">
            {t.legal?.notice?.title || 'Mentions Légales'}
          </h1>

          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 space-y-6 text-gray-300">
            {/* Site Editor */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.editorTitle || '1. Éditeur du site'}
              </h2>
              <div className="space-y-2">
                <p>
                  <strong className="text-amber-400">{t.legal?.notice?.siteName || 'Nom du site'}:</strong>{' '}
                  LorcaHub
                </p>
                <p>
                  <strong className="text-amber-400">{t.legal?.notice?.editor || 'Éditeur'}:</strong>{' '}
                  {t.legal?.notice?.editorInfo || 'Projet personnel - xenox'}
                </p>
                <p>
                  <strong className="text-amber-400">{t.legal?.notice?.location || 'Localisation'}:</strong>{' '}
                  {t.legal?.notice?.locationInfo || 'France'}
                </p>
                <p>
                  <strong className="text-amber-400">{t.legal?.notice?.contact || 'Contact'}:</strong>{' '}
                  <a href="mailto:contact@lorcahub.com" className="text-purple-400 hover:text-purple-300 transition">
                    {t.legal?.notice?.contactEmail || 'Via le formulaire de contact du site'}
                  </a>
                </p>
              </div>
            </section>

            {/* Hosting */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.hostingTitle || '2. Hébergement'}
              </h2>
              <div className="space-y-2">
                <p>
                  <strong className="text-amber-400">{t.legal?.notice?.hostingProvider || 'Hébergeur'}:</strong>{' '}
                  {t.legal?.notice?.hostingName || 'Hostinger International Ltd.'}
                </p>
                <p>
                  <strong className="text-amber-400">Adresse:</strong>{' '}
                  {t.legal?.notice?.hostingAddress || '61 Lordou Vironos Street, 6023 Larnaca, Chypre'}
                </p>
                <p>
                  <strong className="text-amber-400">Site web:</strong>{' '}
                  <a
                    href={`https://${t.legal?.notice?.hostingWebsite || 'www.hostinger.com'}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:text-purple-300 transition"
                  >
                    {t.legal?.notice?.hostingWebsite || 'www.hostinger.com'}
                  </a>
                </p>
              </div>
            </section>

            {/* Intellectual Property */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.ipTitle || '3. Propriété Intellectuelle'}
              </h2>
              <div className="space-y-3">
                <p>
                  {t.legal?.notice?.ipWebsite ||
                    'Le site LorcaHub, sa structure générale, ainsi que les textes, graphiques, images, sons et vidéos la composant, sont la propriété de l\'éditeur ou de ses partenaires.'}
                </p>
                <p className="font-semibold text-amber-400">
                  {t.legal?.notice?.ipLorcana || 'Disney Lorcana'}
                </p>
                <p>
                  {t.legal?.notice?.ipLorcanaText ||
                    'Disney Lorcana, tous les noms de cartes, images de cartes, logos, et contenus associés sont la propriété exclusive de Disney et Ravensburger. LorcaHub est un site non-officiel créé par des fans, sans affiliation avec Disney ou Ravensburger.'}
                </p>
                <p className="font-semibold text-amber-400">
                  {t.legal?.notice?.ipUserContent || 'Contenu utilisateur'}
                </p>
                <p>
                  {t.legal?.notice?.ipUserContentText ||
                    'Les decks, collections et autres contenus créés par les utilisateurs restent la propriété de leurs créateurs respectifs.'}
                </p>
              </div>
            </section>

            {/* Personal Data */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.dataTitle || '4. Données personnelles'}
              </h2>
              <p>
                {t.legal?.notice?.dataText || 'Conformément au Règlement Général sur la Protection des Données (RGPD) et à la loi Informatique et Libertés, vous disposez d\'un droit d\'accès, de rectification et de suppression de vos données personnelles.'}{' '}
                <Link to="/privacy-policy" className="text-purple-400 hover:text-purple-300 transition underline">
                  {t.legal?.notice?.dataLink || 'Consultez notre Politique de Confidentialité'}
                </Link>
                .
              </p>
            </section>

            {/* Cookies */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.cookiesTitle || '5. Cookies'}
              </h2>
              <p>
                {t.legal?.notice?.cookiesText ||
                  'Ce site utilise uniquement des cookies techniques essentiels au fonctionnement du site (authentification, préférences). Aucun cookie de tracking ou publicitaire n\'est utilisé.'}
              </p>
            </section>

            {/* Applicable Law */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.notice?.lawTitle || '6. Droit applicable'}
              </h2>
              <p>
                {t.legal?.notice?.lawText ||
                  'Les présentes mentions légales sont soumises au droit français. En cas de litige, les tribunaux français seront seuls compétents.'}
              </p>
            </section>

            {/* Last Update */}
            <section className="pt-6 border-t border-gray-700">
              <p className="text-sm text-gray-500">
                {t.legal?.notice?.lastUpdate || 'Dernière mise à jour'}: {new Date().toLocaleDateString()}
              </p>
            </section>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
