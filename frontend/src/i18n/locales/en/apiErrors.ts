export const apiErrors = {
  // Tournament errors
  TOURNAMENT_NOT_FOUND: 'Tournament not found',
  TOURNAMENT_FULL: 'The tournament is full',
  TOURNAMENT_NOT_PUBLISHED: 'The tournament is not yet published',
  TOURNAMENT_ALREADY_STARTED: 'The tournament has already started',
  TOURNAMENT_ALREADY_COMPLETED: 'The tournament is already completed',
  UNAUTHORIZED_TOURNAMENT_UPDATE: 'You are not authorized to update this tournament',
  UNAUTHORIZED_TOURNAMENT_DELETE: 'You are not authorized to delete this tournament',
  UNAUTHORIZED_START_TOURNAMENT: 'You are not authorized to start this tournament',
  UNAUTHORIZED_CANCEL_TOURNAMENT: 'You are not authorized to cancel this tournament',
  ONLY_ADMIN_CAN_CANCEL_ONGOING_TOURNAMENT: 'Only an administrator can cancel an ongoing tournament',
  MINIMUM_TWO_PLAYERS_REQUIRED: 'Minimum 2 approved players required to start the tournament',
  MAX_PLAYERS_BELOW_APPROVED_COUNT: 'Maximum number of participants cannot be lower than the number of already approved players',
  ONLY_PLAYERS_CAN_BE_WAITLISTED: 'Only players can be waitlisted',
  PARTICIPANT_NOT_APPROVED: 'Participant is not approved',
  UNAUTHORIZED_WAITLIST_PARTICIPANT: 'You are not authorized to waitlist this participant',
  PREVIOUS_ROUND_NOT_COMPLETED: 'The previous round must be completed before generating a new round',
  // Generic errors
  UNAUTHORIZED: 'You are not authorized to perform this action',
  FORBIDDEN: 'Access denied',
  NOT_FOUND: 'Resource not found',
  BAD_REQUEST: 'Invalid request',
  INTERNAL_SERVER_ERROR: 'Internal server error',
  // Deck folders
  FOLDER_NOT_FOUND: 'Folder not found',
  FOLDER_LIMIT_REACHED: 'Maximum number of folders reached (50)',
  DECK_NOT_IN_TEAM: 'This deck is not shared with the team',
};
