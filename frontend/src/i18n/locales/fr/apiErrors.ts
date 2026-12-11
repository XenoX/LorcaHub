export const apiErrors = {
  // Tournament errors
  TOURNAMENT_NOT_FOUND: 'Tournoi introuvable',
  TOURNAMENT_FULL: 'Le tournoi est complet',
  TOURNAMENT_NOT_PUBLISHED: 'Le tournoi n\'est pas encore publié',
  TOURNAMENT_ALREADY_STARTED: 'Le tournoi a déjà commencé',
  TOURNAMENT_ALREADY_COMPLETED: 'Le tournoi est déjà terminé',
  UNAUTHORIZED_TOURNAMENT_UPDATE: 'Vous n\'êtes pas autorisé à modifier ce tournoi',
  UNAUTHORIZED_TOURNAMENT_DELETE: 'Vous n\'êtes pas autorisé à supprimer ce tournoi',
  UNAUTHORIZED_START_TOURNAMENT: 'Vous n\'êtes pas autorisé à démarrer ce tournoi',
  UNAUTHORIZED_CANCEL_TOURNAMENT: 'Vous n\'êtes pas autorisé à annuler ce tournoi',
  ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT: 'Seul un administrateur peut annuler un tournoi en cours',
  MINIMUM_TWO_PLAYERS_REQUIRED: 'Minimum 2 joueurs approuvés requis pour démarrer le tournoi',
  MAX_PLAYERS_BELOW_APPROVED_COUNT: 'Le nombre maximum de participants ne peut pas être inférieur au nombre de joueurs déjà approuvés',
  ONLY_PLAYERS_CAN_BE_WAITLISTED: 'Seuls les joueurs peuvent être mis en liste d\'attente',
  PARTICIPANT_NOT_APPROVED: 'Le participant n\'est pas approuvé',
  UNAUTHORIZED_WAITLIST_PARTICIPANT: 'Vous n\'êtes pas autorisé à mettre ce participant en liste d\'attente',
  PREVIOUS_ROUND_NOT_COMPLETED: 'La ronde précédente doit être terminée avant de générer une nouvelle ronde',
  // Generic errors
  UNAUTHORIZED: 'Vous n\'êtes pas autorisé à effectuer cette action',
  FORBIDDEN: 'Accès refusé',
  NOT_FOUND: 'Ressource introuvable',
  BAD_REQUEST: 'Requête invalide',
  INTERNAL_SERVER_ERROR: 'Erreur interne du serveur',
  // Deck folders
  FOLDER_NOT_FOUND: 'Dossier introuvable',
  FOLDER_LIMIT_REACHED: 'Nombre maximum de dossiers atteint (50)',
  DECK_NOT_IN_TEAM: 'Ce deck n\'est pas partagé avec l\'équipe',
};
