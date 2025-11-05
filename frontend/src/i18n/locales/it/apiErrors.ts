export const apiErrors = {
    // Tournament errors
    TOURNAMENT_NOT_FOUND: 'Torneo non trovato',
    TOURNAMENT_FULL: 'Il torneo è al completo',
    TOURNAMENT_NOT_PUBLISHED: 'Il torneo non è ancora pubblicato',
    TOURNAMENT_ALREADY_STARTED: 'Il torneo è già iniziato',
    TOURNAMENT_ALREADY_COMPLETED: 'Il torneo è già terminato',
    UNAUTHORIZED_TOURNAMENT_UPDATE: 'Non sei autorizzato ad aggiornare questo torneo',
    UNAUTHORIZED_TOURNAMENT_DELETE: 'Non sei autorizzato a eliminare questo torneo',
    UNAUTHORIZED_START_TOURNAMENT: 'Non sei autorizzato ad avviare questo torneo',
    UNAUTHORIZED_CANCEL_TOURNAMENT: 'Non sei autorizzato ad annullare questo torneo',
    ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT: 'Solo un amministratore può annullare un torneo in corso',
    MINIMUM_TWO_PLAYERS_REQUIRED: 'Minimo 2 giocatori approvati richiesti per avviare il torneo',
    // Generic errors
    UNAUTHORIZED: 'Non sei autorizzato a eseguire questa azione',
    FORBIDDEN: 'Accesso negato',
    NOT_FOUND: 'Risorsa non trovata',
    BAD_REQUEST: 'Richiesta non valida',
    INTERNAL_SERVER_ERROR: 'Errore interno del server',
  };
