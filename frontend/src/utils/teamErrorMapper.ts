import type { TranslationKeys } from '../i18n/LanguageContext';

/**
 * Maps team-related error codes from the backend to translated error messages
 * @param errorCode - The error code from the backend API
 * @param t - Translation object from useLanguage hook
 * @returns Translated error message
 */
export function mapTeamError(errorCode: string | undefined, t: TranslationKeys): string {
  if (!errorCode) {
    return 'An unknown error occurred';
  }

  // Map error codes to translation keys
  const errorMap: Record<string, string> = {
    USER_ALREADY_HAS_TEAM: t.teams.alreadyHasTeam,
    TAG_TOO_LONG: t.teams.tagTooLong,
    TEAM_NOT_FOUND: t.teams.teamNotFound,
    TEAM_NOT_RECRUITING: t.teams.teamNotRecruiting,
    ALREADY_MEMBER: t.teams.alreadyMember,
    ALREADY_MEMBER_OF_TEAM: t.teams.alreadyMemberOfTeam,
    APPLICATION_COOLDOWN: t.teams.applicationCooldown,
    LEAVE_COOLDOWN: t.teams.leaveCooldown,
    INVALID_DATA: t.teams.invalidData,
    UNAUTHORIZED: t.teams.unauthorized,
    UNAUTHORIZED_TEAM_UPDATE: t.teams.unauthorizedTeamUpdate,
    UNAUTHORIZED_TEAM_DELETE: t.teams.unauthorizedTeamDelete,
    UNAUTHORIZED_VIEW_APPLICATIONS: t.teams.unauthorizedViewApplications,
    UNAUTHORIZED_ACCEPT_APPLICATION: t.teams.unauthorizedAcceptApplication,
    UNAUTHORIZED_REJECT_APPLICATION: t.teams.unauthorizedRejectApplication,
    UNAUTHORIZED_REMOVE_MEMBER: t.teams.unauthorizedRemoveMember,
    UNAUTHORIZED_CREATE_INVITE: t.teams.unauthorizedCreateInvite,
    APPLICATION_NOT_FOUND: t.teams.applicationNotFound,
    APPLICATION_NOT_PENDING: t.teams.applicationNotPending,
    MEMBER_NOT_FOUND: t.teams.memberNotFound,
    CANNOT_REMOVE_CREATOR: t.teams.cannotRemoveCreator,
    NOT_A_MEMBER: t.teams.notAMember,
    CREATOR_CANNOT_LEAVE: t.teams.creatorCannotLeave,
    INVITE_NOT_FOUND: t.teams.inviteNotFound,
    INVITE_EXPIRED: t.teams.inviteExpired,
    CANNOT_ASSIGN_CREATOR_ROLE: t.teams.cannotAssignCreatorRole,
    CANNOT_MODIFY_CREATOR_ROLE: t.teams.cannotModifyCreatorRole,
    ONLY_CREATOR_CAN_ASSIGN_ADMIN: t.teams.onlyCreatorCanAssignAdmin,
    CANNOT_MANAGE_EQUAL_OR_HIGHER_ROLE: t.teams.cannotManageEqualOrHigherRole,
    CANNOT_ASSIGN_EQUAL_OR_HIGHER_ROLE: t.teams.cannotAssignEqualOrHigherRole,
    ONLY_CREATOR_CAN_TRANSFER_OWNERSHIP: t.teams.onlyCreatorCanTransferOwnership,
    CANNOT_TRANSFER_TO_SELF: t.teams.cannotTransferToSelf,
    NEW_OWNER_NOT_A_MEMBER: t.teams.newOwnerNotAMember,
  };

  return errorMap[errorCode] || errorCode;
}
