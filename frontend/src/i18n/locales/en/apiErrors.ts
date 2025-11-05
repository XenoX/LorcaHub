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
  // Generic errors
  UNAUTHORIZED: 'You are not authorized to perform this action',
  FORBIDDEN: 'Access denied',
  NOT_FOUND: 'Resource not found',
  BAD_REQUEST: 'Invalid request',
  INTERNAL_SERVER_ERROR: 'Internal server error',
};
