import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useLanguage } from '@/i18n/LanguageContext';

export function PrivacyPolicyPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-4xl mx-auto">
          {/* Title */}
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-8">
            {t.legal?.privacy?.title || 'Politique de Confidentialité'}
          </h1>

          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 space-y-6 text-gray-300">
            {/* Introduction */}
            <section>
              <p className="mb-4">
                {t.legal?.privacy?.intro ||
                  'La protection de vos données personnelles est une priorité pour LorcaHub. Cette politique de confidentialité vous informe sur la manière dont nous collectons, utilisons et protégeons vos données conformément au Règlement Général sur la Protection des Données (RGPD).'}
              </p>
            </section>

            {/* 1. Data Controller */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.controllerTitle || '1. Responsable du traitement'}
              </h2>
              <p>
                {t.legal?.privacy?.controllerText ||
                  'Le responsable du traitement des données personnelles est l\'éditeur du site LorcaHub (xenox), joignable à'}{' '}
                <a href="mailto:contact@lorcahub.com" className="text-purple-400 hover:text-purple-300 transition underline">
                  contact@lorcahub.com
                </a>
              </p>
            </section>

            {/* 2. Data Collected */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.dataTitle || '2. Données collectées'}
              </h2>
              <div className="space-y-4">
                <div>
                  <p className="font-semibold text-amber-400">
                    {t.legal?.privacy?.dataAuth || '2.1 Données d\'authentification (via Discord)'}
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                    <li>{t.legal?.privacy?.dataAuthId || 'Identifiant Discord unique'}</li>
                    <li>{t.legal?.privacy?.dataAuthUsername || 'Nom d\'utilisateur Discord'}</li>
                    <li>{t.legal?.privacy?.dataAuthAvatar || 'Avatar Discord'}</li>
                    <li>{t.legal?.privacy?.dataAuthEmail || 'Adresse e-mail Discord'}</li>
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-amber-400">
                    {t.legal?.privacy?.dataProfile || '2.2 Données de profil'}
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                    <li>{t.legal?.privacy?.dataProfileUsername || 'Pseudo personnalisé (optionnel)'}</li>
                    <li>{t.legal?.privacy?.dataProfileLanguage || 'Langue préférée'}</li>
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-amber-400">
                    {t.legal?.privacy?.dataContent || '2.3 Données de contenu'}
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                    <li>{t.legal?.privacy?.dataContentDecks || 'Decks créés'}</li>
                    <li>{t.legal?.privacy?.dataContentCollection || 'Collection de cartes'}</li>
                    <li>{t.legal?.privacy?.dataContentLikes || 'Likes sur les decks'}</li>
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-amber-400">
                    {t.legal?.privacy?.dataTechnical || '2.4 Données techniques'}
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                    <li>{t.legal?.privacy?.dataTechnicalAuth || 'Jetons d\'authentification (JWT)'}</li>
                    <li>
                      {t.legal?.privacy?.dataTechnicalCookies ||
                        'Cookies techniques nécessaires au fonctionnement du site'}
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 3. Purpose */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.purposeTitle || '3. Finalités du traitement'}
              </h2>
              <p className="mb-3">{t.legal?.privacy?.purposeIntro || 'Vos données sont utilisées pour :'}</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>{t.legal?.privacy?.purpose1 || 'Gérer votre compte utilisateur et votre authentification'}</li>
                <li>{t.legal?.privacy?.purpose2 || 'Sauvegarder vos decks et votre collection de cartes'}</li>
                <li>{t.legal?.privacy?.purpose3 || 'Permettre le partage de vos decks et collections publics'}</li>
                <li>{t.legal?.privacy?.purpose4 || 'Améliorer et personnaliser votre expérience utilisateur'}</li>
                <li>{t.legal?.privacy?.purpose5 || 'Assurer la sécurité et le bon fonctionnement du site'}</li>
              </ul>
            </section>

            {/* 4. Legal Basis */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.basisTitle || '4. Base légale'}
              </h2>
              <p>
                {t.legal?.privacy?.basisText ||
                  'Le traitement de vos données repose sur votre consentement (création de compte) et sur l\'exécution du contrat (fourniture du service). Vous pouvez retirer votre consentement à tout moment en supprimant votre compte.'}
              </p>
            </section>

            {/* 5. Data Retention */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.retentionTitle || '5. Durée de conservation'}
              </h2>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>
                  {t.legal?.privacy?.retention1 ||
                    'Données de compte : Conservées tant que votre compte est actif'}
                </li>
                <li>
                  {t.legal?.privacy?.retention2 ||
                    'Données de connexion : 30 jours maximum après la dernière connexion'}
                </li>
                <li>
                  {t.legal?.privacy?.retention3 ||
                    'Données supprimées : Suppression définitive dans les 30 jours suivant la suppression du compte'}
                </li>
              </ul>
            </section>

            {/* 6. Data Sharing */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.sharingTitle || '6. Partage des données'}
              </h2>
              <div className="space-y-3">
                <p>
                  {t.legal?.privacy?.sharingIntro ||
                    'Vos données personnelles ne sont jamais vendues à des tiers. Elles peuvent être partagées uniquement dans les cas suivants :'}
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    {t.legal?.privacy?.sharing1 ||
                      'Avec Discord (pour l\'authentification OAuth2) - consultez la politique de confidentialité de Discord'}
                  </li>
                  <li>
                    {t.legal?.privacy?.sharingGoogle ||
                      'Avec Google Places API (pour l\'autocomplétion de localisation des équipes) - consultez la politique de confidentialité de Google. Google peut collecter vos requêtes de recherche et votre adresse IP lors de l\'utilisation de cette fonctionnalité.'}
                  </li>
                  <li>
                    {t.legal?.privacy?.sharingKofi ||
                      'Avec Ko-fi (pour les dons volontaires) - consultez la politique de confidentialité de Ko-fi. Ko-fi collecte vos informations de paiement et votre adresse e-mail lorsque vous effectuez un don. Les dons sont entièrement volontaires et optionnels.'}
                  </li>
                  <li>
                    {t.legal?.privacy?.sharing2 ||
                      'Contenu public : Les decks et collections que vous rendez publics sont visibles par tous les utilisateurs'}
                  </li>
                  <li>
                    {t.legal?.privacy?.sharing3 ||
                      'Obligations légales : En cas de demande légale ou judiciaire'}
                  </li>
                </ul>
                <p className="mt-4 font-semibold text-amber-400">
                  {t.legal?.privacy?.sharingNoAnalytics || 'Aucun outil de tracking ou analytics'}
                </p>
                <p>
                  {t.legal?.privacy?.sharingNoAnalyticsText ||
                    'LorcaHub n\'utilise aucun outil de tracking tiers (Google Analytics, Facebook Pixel, etc.). Vos données de navigation ne sont pas collectées ni partagées avec des services tiers à des fins publicitaires.'}
                </p>
              </div>
            </section>

            {/* 7. Your Rights */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.rightsTitle || '7. Vos droits (RGPD)'}
              </h2>
              <p className="mb-3">
                {t.legal?.privacy?.rightsIntro ||
                  'Conformément au RGPD, vous disposez des droits suivants concernant vos données personnelles :'}
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>
                  <strong className="text-amber-400">{t.legal?.privacy?.rightAccess || 'Droit d\'accès'}:</strong>{' '}
                  {t.legal?.privacy?.rightAccessText || 'Obtenir une copie de vos données'}
                </li>
                <li>
                  <strong className="text-amber-400">
                    {t.legal?.privacy?.rightRectification || 'Droit de rectification'}:
                  </strong>{' '}
                  {t.legal?.privacy?.rightRectificationText || 'Corriger vos données inexactes'}
                </li>
                <li>
                  <strong className="text-amber-400">{t.legal?.privacy?.rightErasure || 'Droit à l\'effacement'}:</strong>{' '}
                  {t.legal?.privacy?.rightErasureText || 'Supprimer vos données (via suppression de compte)'}
                </li>
                <li>
                  <strong className="text-amber-400">
                    {t.legal?.privacy?.rightPortability || 'Droit à la portabilité'}:
                  </strong>{' '}
                  {t.legal?.privacy?.rightPortabilityText ||
                    'Récupérer vos données dans un format structuré (export JSON/CSV)'}
                </li>
                <li>
                  <strong className="text-amber-400">{t.legal?.privacy?.rightOppose || 'Droit d\'opposition'}:</strong>{' '}
                  {t.legal?.privacy?.rightOpposeText || 'Vous opposer au traitement de vos données'}
                </li>
                <li>
                  <strong className="text-amber-400">
                    {t.legal?.privacy?.rightComplaint || 'Droit de réclamation'}:
                  </strong>{' '}
                  {t.legal?.privacy?.rightComplaintText ||
                    'Déposer une plainte auprès de la CNIL (Commission Nationale de l\'Informatique et des Libertés)'}
                </li>
              </ul>
              <p className="mt-4">
                {t.legal?.privacy?.rightsExercise ||
                  'Pour exercer ces droits, contactez-nous à'}{' '}
                <a href="mailto:contact@lorcahub.com" className="text-purple-400 hover:text-purple-300 transition underline">
                  contact@lorcahub.com
                </a>
              </p>
            </section>

            {/* 8. Data Security */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.securityTitle || '8. Sécurité des données'}
              </h2>
              <p className="mb-3">
                {t.legal?.privacy?.securityIntro ||
                  'Nous mettons en œuvre des mesures de sécurité appropriées pour protéger vos données :'}
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>{t.legal?.privacy?.security1 || 'Chiffrement HTTPS pour toutes les communications'}</li>
                <li>{t.legal?.privacy?.security2 || 'Mots de passe hachés avec bcrypt'}</li>
                <li>{t.legal?.privacy?.security3 || 'Jetons JWT sécurisés pour l\'authentification'}</li>
                <li>{t.legal?.privacy?.security4 || 'Base de données PostgreSQL sécurisée'}</li>
                <li>
                  {t.legal?.privacy?.security5 ||
                    'Accès aux données limité au strict nécessaire au fonctionnement du service'}
                </li>
              </ul>
            </section>

            {/* 9. Cookies */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.cookiesTitle || '9. Cookies'}
              </h2>
              <div className="space-y-3">
                <p className="font-semibold text-amber-400">
                  {t.legal?.privacy?.cookiesEssential || 'Cookies essentiels uniquement'}
                </p>
                <p>
                  {t.legal?.privacy?.cookiesEssentialText ||
                    'LorcaHub utilise uniquement des cookies techniques strictement nécessaires au fonctionnement du site :'}
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>{t.legal?.privacy?.cookiesAuth || 'Authentification (JWT token)'}</li>
                  <li>{t.legal?.privacy?.cookiesPrefs || 'Préférences utilisateur (langue, thème)'}</li>
                </ul>
                <p className="mt-3 font-semibold text-amber-400">
                  {t.legal?.privacy?.cookiesNoTracking || 'Aucun cookie de tracking'}
                </p>
                <p>
                  {t.legal?.privacy?.cookiesNoTrackingText ||
                    'Nous n\'utilisons aucun cookie de tracking, publicitaire ou d\'analyse tiers. Votre navigation reste privée.'}
                </p>
              </div>
            </section>

            {/* 10. Children */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.childrenTitle || '10. Données des mineurs'}
              </h2>
              <p>
                {t.legal?.privacy?.childrenText ||
                  'LorcaHub ne collecte pas sciemment de données personnelles d\'enfants de moins de 13 ans. Si vous pensez qu\'un enfant nous a fourni des données personnelles, veuillez nous contacter pour que nous puissions supprimer ces informations.'}
              </p>
            </section>

            {/* 11. International Transfers */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.transferTitle || '11. Transferts internationaux'}
              </h2>
              <p>
                {t.legal?.privacy?.transferText ||
                  'Vos données sont stockées au sein de l\'Union Européenne. Si des transferts hors UE sont nécessaires (via Discord, Google Places API ou Ko-fi par exemple), ils sont effectués conformément au RGPD avec des garanties appropriées.'}
              </p>
            </section>

            {/* 12. Modifications */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.modificationsTitle || '12. Modifications de la politique'}
              </h2>
              <p>
                {t.legal?.privacy?.modificationsText ||
                  'Nous nous réservons le droit de modifier cette politique de confidentialité. Les modifications seront publiées sur cette page avec une date de mise à jour. Nous vous encourageons à consulter régulièrement cette page.'}
              </p>
            </section>

            {/* 13. Contact */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.privacy?.contactTitle || '13. Contact'}
              </h2>
              <p>
                {t.legal?.privacy?.contactText ||
                  'Pour toute question concernant cette politique de confidentialité ou l\'exercice de vos droits, contactez-nous à'}{' '}
                <a href="mailto:contact@lorcahub.com" className="text-purple-400 hover:text-purple-300 transition underline">
                  contact@lorcahub.com
                </a>
              </p>
            </section>

            {/* Last Update */}
            <section className="pt-6 border-t border-gray-700">
              <p className="text-sm text-gray-500">
                {t.legal?.privacy?.lastUpdate || 'Dernière mise à jour'}: {new Date().toLocaleDateString()}
              </p>
            </section>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
