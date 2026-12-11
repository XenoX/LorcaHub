export const apiErrors = {
  // Tournament errors
  TOURNAMENT_NOT_FOUND: 'Turnier nicht gefunden',
  TOURNAMENT_FULL: 'Das Turnier ist voll',
  TOURNAMENT_NOT_PUBLISHED: 'Das Turnier ist noch nicht veröffentlicht',
  TOURNAMENT_ALREADY_STARTED: 'Das Turnier hat bereits begonnen',
  TOURNAMENT_ALREADY_COMPLETED: 'Das Turnier ist bereits beendet',
  UNAUTHORIZED_TOURNAMENT_UPDATE: 'Sie sind nicht berechtigt, dieses Turnier zu aktualisieren',
  UNAUTHORIZED_TOURNAMENT_DELETE: 'Sie sind nicht berechtigt, dieses Turnier zu löschen',
  UNAUTHORIZED_START_TOURNAMENT: 'Sie sind nicht berechtigt, dieses Turnier zu starten',
  UNAUTHORIZED_CANCEL_TOURNAMENT: 'Sie sind nicht berechtigt, dieses Turnier abzusagen',
  ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT: 'Nur ein Administrator kann ein laufendes Turnier abbrechen',
  MINIMUM_TWO_PLAYERS_REQUIRED: 'Mindestens 2 genehmigte Spieler erforderlich, um das Turnier zu starten',
  MAX_PLAYERS_BELOW_APPROVED_COUNT: 'Die maximale Teilnehmerzahl kann nicht niedriger sein als die Anzahl der bereits genehmigten Spieler',
  ONLY_PLAYERS_CAN_BE_WAITLISTED: 'Nur Spieler können auf die Warteliste gesetzt werden',
  PARTICIPANT_NOT_APPROVED: 'Der Teilnehmer ist nicht genehmigt',
  UNAUTHORIZED_WAITLIST_PARTICIPANT: 'Sie sind nicht berechtigt, diesen Teilnehmer auf die Warteliste zu setzen',
  PREVIOUS_ROUND_NOT_COMPLETED: 'Die vorherige Runde muss abgeschlossen sein, bevor eine neue Runde generiert werden kann',
  // Generic errors
  UNAUTHORIZED: 'Sie sind nicht berechtigt, diese Aktion auszuführen',
  FORBIDDEN: 'Zugriff verweigert',
  NOT_FOUND: 'Ressource nicht gefunden',
  BAD_REQUEST: 'Ungültige Anfrage',
  INTERNAL_SERVER_ERROR: 'Interner Serverfehler',
  // Deck folders
  FOLDER_NOT_FOUND: 'Ordner nicht gefunden',
  FOLDER_LIMIT_REACHED: 'Maximale Anzahl an Ordnern erreicht (50)',
  DECK_NOT_IN_TEAM: 'Dieses Deck ist nicht mit dem Team geteilt',
};
