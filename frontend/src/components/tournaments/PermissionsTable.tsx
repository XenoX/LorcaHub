import { CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

export function PermissionsTable() {
  const t = useTranslation();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="text-left py-3 px-4 text-gray-300 font-semibold">{t.tournaments.admin.permissionsTable.action || 'Action'}</th>
            <th className="text-center py-3 px-4 text-gray-300 font-semibold">{t.tournaments.admin.permissionsTable.creator || 'Créateur'}</th>
            <th className="text-center py-3 px-4 text-gray-300 font-semibold">{t.tournaments.admin.permissionsTable.to || 'Organisateur'}</th>
            <th className="text-center py-3 px-4 text-gray-300 font-semibold">{t.tournaments.admin.permissionsTable.headJudge || 'Arbitre principal'}</th>
            <th className="text-center py-3 px-4 text-gray-300 font-semibold">{t.tournaments.admin.permissionsTable.judge || 'Arbitre'}</th>
            <th className="text-center py-3 px-4 text-gray-300 font-semibold">LorcaHub Admin</th>
          </tr>
        </thead>
        <tbody className="text-gray-300">
          {/* Tournament Management */}
          <tr className="border-b border-gray-700/50">
            <td colSpan={6} className="py-3 px-4 bg-gray-700/30 font-semibold text-white">
              {t.tournaments.admin.permissionsTable.tournamentManagement || 'Gestion du tournoi'}
            </td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.editTournament || 'Modifier le tournoi'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.deleteTournament || 'Supprimer le tournoi'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.publishTournament || 'Publier le tournoi'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.startTournament || 'Démarrer le tournoi'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.cancelTournamentDraft || 'Annuler le tournoi (Brouillon/Publié)'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.cancelTournamentOngoing || 'Annuler le tournoi (En cours)'}</td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.cancelStart || 'Annuler le démarrage'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>

          {/* Participant Management */}
          <tr className="border-b border-gray-700/50">
            <td colSpan={6} className="py-3 px-4 bg-gray-700/30 font-semibold text-white">
              {t.tournaments.admin.permissionsTable.participantManagement || 'Gestion des participants'}
            </td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.approveParticipant || 'Approuver un participant'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.rejectParticipant || 'Refuser un participant'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.waitlistParticipant || 'Mettre en liste d\'attente'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.removeParticipant || 'Retirer un participant'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.dropPlayer || 'Drop un joueur'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.manualCheckIn || 'Check-in manuel (si deck non requis)'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.cancelCheckIn || 'Annuler un check-in'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>

          {/* Round Management */}
          <tr className="border-b border-gray-700/50">
            <td colSpan={6} className="py-3 px-4 bg-gray-700/30 font-semibold text-white">
              {t.tournaments.admin.permissionsTable.roundManagement || 'Gestion des rondes'}
            </td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.generateRounds || 'Générer les rondes'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.publishRounds || 'Publier les rondes'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.deleteRounds || 'Supprimer les rondes'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.editMatches || 'Modifier les matchs'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.startTimer || 'Lancer le timer'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.addTimeExtension || 'Ajouter une extension de temps'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>

          {/* Result Reporting */}
          <tr className="border-b border-gray-700/50">
            <td colSpan={6} className="py-3 px-4 bg-gray-700/30 font-semibold text-white">
              {t.tournaments.admin.permissionsTable.resultReporting || 'Saisie des résultats'}
            </td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.reportResults || 'Saisir les résultats'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.overrideResults || 'Modifier les résultats terminés'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>

          {/* Consultation */}
          <tr className="border-b border-gray-700/50">
            <td colSpan={6} className="py-3 px-4 bg-gray-700/30 font-semibold text-white">
              {t.tournaments.admin.permissionsTable.consultation || 'Consultation'}
            </td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.viewDecklistsDuringTournament || 'Voir les decklists (pendant le tournoi)'}</td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><XCircle size={18} className="text-red-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.viewDecklistsCompleted || 'Voir les decklists (tournoi terminé)'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.viewHistory || 'Voir l\'historique'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.viewStandings || 'Voir le classement'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
          <tr className="border-b border-gray-700/30 hover:bg-gray-700/20">
            <td className="py-2 px-4">{t.tournaments.admin.permissionsTable.viewAdminPage || 'Accéder à la page admin'}</td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
            <td className="text-center py-2 px-4"><CheckCircle size={18} className="text-green-500 mx-auto" /></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
