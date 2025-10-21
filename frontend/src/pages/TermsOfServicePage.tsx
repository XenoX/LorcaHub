import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useLanguage } from '@/i18n/LanguageContext';

export function TermsOfServicePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-4xl mx-auto">
          {/* Title */}
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-8">
            {t.legal?.terms?.title || 'Conditions d\'Utilisation'}
          </h1>

          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 space-y-6 text-gray-300">
            {/* Introduction */}
            <section>
              <p className="mb-4">
                {t.legal?.terms?.intro ||
                  'En accédant et en utilisant LorcaHub, vous acceptez d\'être lié par les présentes conditions d\'utilisation. Si vous n\'acceptez pas ces conditions, veuillez ne pas utiliser le site.'}
              </p>
            </section>

            {/* 1. Service Description */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.serviceTitle || '1. Description du service'}
              </h2>
              <p>
                {t.legal?.terms?.serviceText ||
                  'LorcaHub est un site communautaire gratuit dédié aux joueurs de Disney Lorcana. Il offre des outils pour gérer sa collection de cartes, créer et partager des decks, et simuler des parties.'}
              </p>
              <p className="mt-3 font-semibold text-amber-400">
                {t.legal?.terms?.serviceDisclaimer ||
                  'Important : LorcaHub est un projet non-officiel créé par des fans. Il n\'est ni affilié, ni approuvé, ni sponsorisé par Disney ou Ravensburger.'}
              </p>
            </section>

            {/* 2. User Account */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.accountTitle || '2. Compte utilisateur'}
              </h2>
              <div className="space-y-3">
                <p>
                  <strong className="text-amber-400">
                    {t.legal?.terms?.accountCreation || '2.1 Création de compte'}
                  </strong>
                </p>
                <p>
                  {t.legal?.terms?.accountCreationText ||
                    'Vous pouvez créer un compte via Discord. Vous êtes responsable de la sécurité de votre compte et de toutes les activités qui s\'y déroulent.'}
                </p>

                <p className="mt-4">
                  <strong className="text-amber-400">
                    {t.legal?.terms?.accountProhibited || '2.2 Comportements interdits'}
                  </strong>
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>{t.legal?.terms?.prohibited1 || 'Créer plusieurs comptes pour contourner les limitations'}</li>
                  <li>{t.legal?.terms?.prohibited2 || 'Vendre ou transférer votre compte à un tiers'}</li>
                  <li>
                    {t.legal?.terms?.prohibited3 ||
                      'Utiliser des bots ou scripts automatisés sans autorisation'}
                  </li>
                  <li>
                    {t.legal?.terms?.prohibited4 ||
                      'Tenter d\'accéder à des comptes ou données d\'autres utilisateurs'}
                  </li>
                </ul>

                <p className="mt-4">
                  <strong className="text-amber-400">
                    {t.legal?.terms?.accountTermination || '2.3 Suppression de compte'}
                  </strong>
                </p>
                <p>
                  {t.legal?.terms?.accountTerminationText ||
                    'Vous pouvez supprimer votre compte à tout moment depuis vos paramètres. Nous nous réservons le droit de suspendre ou supprimer des comptes en cas de violation de ces conditions.'}
                </p>
              </div>
            </section>

            {/* 3. User Content */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.contentTitle || '3. Contenu utilisateur'}
              </h2>
              <div className="space-y-3">
                <p>
                  <strong className="text-amber-400">
                    {t.legal?.terms?.contentOwnership || '3.1 Propriété'}
                  </strong>
                </p>
                <p>
                  {t.legal?.terms?.contentOwnershipText ||
                    'Vous conservez tous les droits sur le contenu que vous créez (decks, descriptions, etc.). En publiant du contenu public, vous accordez à LorcaHub une licence non-exclusive pour l\'afficher et le partager sur le site.'}
                </p>

                <p className="mt-4">
                  <strong className="text-amber-400">
                    {t.legal?.terms?.contentResponsibility || '3.2 Responsabilité'}
                  </strong>
                </p>
                <p>
                  {t.legal?.terms?.contentResponsibilityText ||
                    'Vous êtes seul responsable du contenu que vous publiez. Vous ne devez pas publier de contenu illégal, offensant, diffamatoire, ou qui viole les droits de tiers.'}
                </p>

                <p className="mt-4">
                  <strong className="text-amber-400">
                    {t.legal?.terms?.contentModeration || '3.3 Modération'}
                  </strong>
                </p>
                <p>
                  {t.legal?.terms?.contentModerationText ||
                    'Nous nous réservons le droit de supprimer tout contenu qui viole ces conditions ou que nous jugeons inapproprié, sans préavis.'}
                </p>
              </div>
            </section>

            {/* 4. Intellectual Property */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.ipTitle || '4. Propriété intellectuelle'}
              </h2>
              <div className="space-y-3">
                <p className="font-semibold text-amber-400">
                  {t.legal?.terms?.ipLorcana || 'Disney Lorcana'}
                </p>
                <p>
                  {t.legal?.terms?.ipLorcanaText ||
                    'Tous les contenus liés à Disney Lorcana (noms de cartes, images, logos, etc.) sont la propriété de Disney et Ravensburger. Leur utilisation sur ce site relève du fair use à des fins informatives et communautaires.'}
                </p>

                <p className="mt-4 font-semibold text-amber-400">
                  {t.legal?.terms?.ipSite || 'Site LorcaHub'}
                </p>
                <p>
                  {t.legal?.terms?.ipSiteText ||
                    'Le code source, la structure et le design de LorcaHub sont protégés par les droits d\'auteur. Toute reproduction ou utilisation non autorisée est interdite.'}
                </p>
              </div>
            </section>

            {/* 5. Service Availability */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.availabilityTitle || '5. Disponibilité du service'}
              </h2>
              <p>
                {t.legal?.terms?.availabilityText ||
                  'LorcaHub est fourni "tel quel" sans garantie d\'aucune sorte. Nous ne garantissons pas que le service sera ininterrompu ou exempt d\'erreurs. Nous nous réservons le droit de modifier, suspendre ou interrompre le service à tout moment, sans préavis.'}
              </p>
            </section>

            {/* 6. Limitation of Liability */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.liabilityTitle || '6. Limitation de responsabilité'}
              </h2>
              <p>
                {t.legal?.terms?.liabilityText ||
                  'LorcaHub est un projet gratuit fourni sans garantie. L\'éditeur ne saurait être tenu responsable de tout dommage direct ou indirect résultant de l\'utilisation ou de l\'impossibilité d\'utiliser le service, y compris la perte de données.'}
              </p>
            </section>

            {/* 7. Modifications */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.modificationsTitle || '7. Modifications des conditions'}
              </h2>
              <p>
                {t.legal?.terms?.modificationsText ||
                  'Nous nous réservons le droit de modifier ces conditions à tout moment. Les modifications prendront effet dès leur publication sur le site. Votre utilisation continue du site après la publication de modifications constitue votre acceptation de ces nouvelles conditions.'}
              </p>
            </section>

            {/* 8. Applicable Law */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.lawTitle || '8. Droit applicable'}
              </h2>
              <p>
                {t.legal?.terms?.lawText ||
                  'Les présentes conditions sont régies par le droit français. Tout litige relatif à ces conditions sera soumis à la compétence exclusive des tribunaux français.'}
              </p>
            </section>

            {/* 9. Contact */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">
                {t.legal?.terms?.contactTitle || '9. Contact'}
              </h2>
              <p>
                {t.legal?.terms?.contactText || 'Pour toute question concernant ces conditions d\'utilisation, vous pouvez nous contacter à'}{' '}
                <a href="mailto:contact@lorcahub.com" className="text-purple-400 hover:text-purple-300 transition underline">
                  contact@lorcahub.com
                </a>
              </p>
            </section>

            {/* Last Update */}
            <section className="pt-6 border-t border-gray-700">
              <p className="text-sm text-gray-500">
                {t.legal?.terms?.lastUpdate || 'Dernière mise à jour'}: {new Date().toLocaleDateString()}
              </p>
            </section>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
