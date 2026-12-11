export const apiErrors = {
  // Tournament errors
  TOURNAMENT_NOT_FOUND: 'Torneo no encontrado',
  TOURNAMENT_FULL: 'El torneo está lleno',
  TOURNAMENT_NOT_PUBLISHED: 'El torneo aún no está publicado',
  TOURNAMENT_ALREADY_STARTED: 'El torneo ya ha comenzado',
  TOURNAMENT_ALREADY_COMPLETED: 'El torneo ya ha finalizado',
  UNAUTHORIZED_TOURNAMENT_UPDATE: 'No estás autorizado para actualizar este torneo',
  UNAUTHORIZED_TOURNAMENT_DELETE: 'No estás autorizado para eliminar este torneo',
  UNAUTHORIZED_START_TOURNAMENT: 'No estás autorizado para iniciar este torneo',
  UNAUTHORIZED_CANCEL_TOURNAMENT: 'No estás autorizado para cancelar este torneo',
  ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT: 'Solo un administrador puede cancelar un torneo en curso',
  MINIMUM_TWO_PLAYERS_REQUIRED: 'Se requieren al menos 2 jugadores aprobados para iniciar el torneo',
  MAX_PLAYERS_BELOW_APPROVED_COUNT: 'El número máximo de participantes no puede ser inferior al número de jugadores ya aprobados',
  ONLY_PLAYERS_CAN_BE_WAITLISTED: 'Solo los jugadores pueden ser puestos en lista de espera',
  PARTICIPANT_NOT_APPROVED: 'El participante no está aprobado',
  UNAUTHORIZED_WAITLIST_PARTICIPANT: 'No estás autorizado para poner en lista de espera a este participante',
  PREVIOUS_ROUND_NOT_COMPLETED: 'La ronda anterior debe completarse antes de generar una nueva ronda',
  // Generic errors
  UNAUTHORIZED: 'No estás autorizado para realizar esta acción',
  FORBIDDEN: 'Acceso denegado',
  NOT_FOUND: 'Recurso no encontrado',
  BAD_REQUEST: 'Solicitud inválida',
  INTERNAL_SERVER_ERROR: 'Error interno del servidor',
  // Deck folders
  FOLDER_NOT_FOUND: 'Carpeta no encontrada',
  FOLDER_LIMIT_REACHED: 'Número máximo de carpetas alcanzado (50)',
  DECK_NOT_IN_TEAM: 'Este mazo no está compartido con el equipo',
};
