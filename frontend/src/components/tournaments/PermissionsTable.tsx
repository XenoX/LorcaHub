import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

type Permission = [boolean, boolean, boolean, boolean, boolean]; // [Creator, TO, HeadJudge, Judge, Admin]

interface PermissionRow {
  labelKey: string;
  fallback: string;
  permissions: Permission;
}

interface PermissionGroup {
  titleKey: string;
  titleFallback: string;
  rows: PermissionRow[];
}

export function PermissionsTable() {
  const t = useTranslation();

  const permissionGroups: PermissionGroup[] = [
    {
      titleKey: 'tournamentManagement',
      titleFallback: 'Gestion du tournoi',
      rows: [
        {
          labelKey: 'editPublishStart',
          fallback: 'Modifier, publier, démarrer, annuler le tournoi',
          permissions: [true, true, false, false, true],
        },
        {
          labelKey: 'deleteTournament',
          fallback: 'Supprimer le tournoi',
          permissions: [true, false, false, false, true],
        },
        {
          labelKey: 'cancelTournamentOngoing',
          fallback: 'Annuler un tournoi en cours',
          permissions: [false, false, false, false, true],
        },
        {
          labelKey: 'publishDecklists',
          fallback: 'Publier les decklists',
          permissions: [true, true, true, false, true],
        },
      ],
    },
    {
      titleKey: 'participantManagement',
      titleFallback: 'Gestion des participants',
      rows: [
        {
          labelKey: 'manageParticipants',
          fallback: 'Approuver, refuser, retirer, drop, check-in',
          permissions: [true, true, false, false, true],
        },
      ],
    },
    {
      titleKey: 'roundManagement',
      titleFallback: 'Gestion des rondes',
      rows: [
        {
          labelKey: 'manageRounds',
          fallback: 'Générer, publier, supprimer les rondes, modifier les matchs',
          permissions: [true, true, false, false, true],
        },
        {
          labelKey: 'startTimer',
          fallback: 'Lancer le timer',
          permissions: [true, true, true, false, true],
        },
        {
          labelKey: 'addTimeExtension',
          fallback: 'Ajouter une extension de temps',
          permissions: [true, true, true, true, true],
        },
      ],
    },
    {
      titleKey: 'resultReporting',
      titleFallback: 'Saisie des résultats',
      rows: [
        {
          labelKey: 'reportResults',
          fallback: 'Saisir les résultats',
          permissions: [true, true, true, true, true],
        },
        {
          labelKey: 'overrideResults',
          fallback: 'Modifier les résultats terminés',
          permissions: [true, true, true, false, true],
        },
      ],
    },
    {
      titleKey: 'consultation',
      titleFallback: 'Consultation',
      rows: [
        {
          labelKey: 'viewDecklistsDuringTournament',
          fallback: 'Voir les decklists (pendant le tournoi)',
          permissions: [false, false, true, true, false],
        },
        {
          labelKey: 'viewAll',
          fallback: 'Historique, classement, decklists (après tournoi), page admin',
          permissions: [true, true, true, true, true],
        },
      ],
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
              {t.tournaments.admin.permissionsTable.creator || 'Créateur'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.to || 'TO'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.headJudge || 'HJ'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">
              {t.tournaments.admin.permissionsTable.judge || 'Arbitre'}
            </th>
            <th className="text-center py-2 px-2 text-gray-300 font-semibold whitespace-nowrap">Admin</th>
          </tr>
        </thead>
        <tbody className="text-gray-300">
          {permissionGroups.map((group) => (
            <React.Fragment key={group.titleKey}>
              <tr className="border-b border-gray-600/50">
                <td colSpan={6} className="py-2 px-3 bg-gray-600/30 font-semibold text-white text-xs">
                  {(t.tournaments.admin.permissionsTable as any)[group.titleKey] || group.titleFallback}
                </td>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.labelKey} className="border-b border-gray-700/30 hover:bg-gray-700/20">
                  <td className="py-1.5 px-3 text-gray-300">
                    {(t.tournaments.admin.permissionsTable as any)[row.labelKey] || row.fallback}
                  </td>
                  {row.permissions.map((allowed, idx) => (
                    <td key={idx} className="text-center py-1.5 px-2">
                      <PermissionIcon allowed={allowed} />
                    </td>
                  ))}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
