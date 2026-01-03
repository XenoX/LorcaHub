import { CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

type Permission = [boolean, boolean, boolean]; // [Creator/Admin, HeadJudge, Judge]

interface PermissionRow {
  labelKey: string;
  fallback: string;
  permissions: Permission;
}

export function PermissionsTable() {
  const t = useTranslation();

  const permissionRows: PermissionRow[] = [
    {
      labelKey: 'fullManagement',
      fallback: 'Gestion complète (modifier, publier, démarrer, annuler, supprimer, gérer staff et participants)',
      permissions: [true, false, false],
    },
    {
      labelKey: 'roundsAndMatches',
      fallback: 'Gérer les rondes et modifier les matchs',
      permissions: [true, false, false],
    },
    {
      labelKey: 'publishDecklistsAndTimer',
      fallback: 'Publier les decklists, lancer le timer',
      permissions: [true, true, false],
    },
    {
      labelKey: 'resultsAndOverride',
      fallback: 'Saisir et modifier les résultats',
      permissions: [true, true, false],
    },
    {
      labelKey: 'reportResultsOnly',
      fallback: 'Saisir les résultats (sans modifier)',
      permissions: [true, true, true],
    },
    {
      labelKey: 'timeExtension',
      fallback: 'Ajouter une extension de temps',
      permissions: [true, true, true],
    },
    {
      labelKey: 'viewDecklistsDuringTournament',
      fallback: 'Voir les decklists (pendant le tournoi)',
      permissions: [false, true, true],
    },
    {
      labelKey: 'viewAdminPage',
      fallback: 'Accéder à la page admin, historique, classement',
      permissions: [true, true, true],
    },
  ];

  const PermissionIcon = ({ allowed }: { allowed: boolean }) =>
    allowed ? (
      <CheckCircle size={16} className="text-green-500 mx-auto" />
    ) : (
      <XCircle size={16} className="text-red-500/50 mx-auto" />
    );

  return (
    <div className="overflow-x-auto -mx-4">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-gray-600">
            <th className="text-left py-2 px-3 text-gray-300 font-semibold">
              {t.tournaments.admin.permissionsTable.action || 'Action'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.creatorAdmin || 'Créateur / Admin'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.headJudge || 'Juge en chef'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.judge || 'Juge'}
            </th>
          </tr>
        </thead>
        <tbody className="text-gray-300">
          {permissionRows.map((row) => (
            <tr key={row.labelKey} className="border-b border-gray-700/30 hover:bg-gray-700/20">
              <td className="py-2 px-3 text-gray-300">
                {(t.tournaments.admin.permissionsTable as any)[row.labelKey] || row.fallback}
              </td>
              {row.permissions.map((allowed, idx) => (
                <td key={idx} className="text-center py-2 px-2">
                  <PermissionIcon allowed={allowed} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
