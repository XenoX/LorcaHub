export const tournaments = {
  // Common statuses
  statuses: {
    draft: 'Draft',
    published: 'Registrations Open',
    ongoing: 'Ongoing',
    completed: 'Completed',
    cancelled: 'Cancelled',
  },

  // Participant roles
  roles: {
    player: 'Player',
    judge: 'Judge',
    headJudge: 'Head Judge',
    streamer: 'Streamer',
    admin: 'Admin',
  },

  // Staff manager
  staffManager: {
    title: 'Tournament Staff',
    addStaff: 'Add Staff',
    addStaffTitle: 'Add Staff Member',
    searchUser: 'Search User',
    searchPlaceholder: 'Search by username...',
    selectRole: 'Select Role',
    add: 'Add',
    changeRole: 'Change role',
    remove: 'Remove',
    confirmRemove: 'Remove this staff member?',
    creator: 'Creator',
    creatorRole: 'Tournament Creator',
    noStaff: 'No staff members yet',
    addStaffHint: 'Click "Add Staff" to add admins or judges',
    addSuccess: 'Staff member added successfully',
    addError: 'Failed to add staff member',
    updateSuccess: 'Role updated successfully',
    updateError: 'Failed to update role',
    removeSuccess: 'Staff member removed',
    removeError: 'Failed to remove staff member',
  },

  // Participant statuses
  participantStatuses: {
    approved: 'Approved',
    registered: 'Registered',
    pending: 'Pending Approval',
    waitlisted: 'Waitlisted',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
    dropped: 'Dropped',
    droppedAfterRound: 'Dropped after round {round}',
    active: 'Active',
  },

  // Match results
  matchResults: {
    win: 'Win',
    draw: 'Draw',
    bye: 'Bye',
    forfeit: 'Forfeit',
  },

  // Tournament list page
  list: {
    title: 'Tournaments',
    description: 'Discover and participate in Lorcana tournaments',
    searchPlaceholder: 'Search for a tournament...',
    clearSearch: 'Clear search',
    locationPlaceholder: 'Filter by location...',
    clearLocation: 'Clear location filter',
    allFormats: 'All Formats',
    allTypes: 'All Types',
    physical: 'In-Person',
    remote: 'Remote',
    proxiesAll: 'Proxies (all)',
    proxiesAllowed: 'Proxies Allowed',
    proxiesForbidden: 'Proxies Forbidden',
    createTournament: '+ Create Tournament',
    createTournamentShort: 'Create',
    organizerGuide: 'Organizer Guide',
    organizerGuideShort: 'Guide',
    players: 'players',
    entryFee: 'Entry Fee',
    organizedBy: 'Organized by',
    noTournaments: 'No tournaments available',
    beFirstToCreate: 'Be the first to create a tournament!',
    loginToCreate: 'Log in to create a tournament',
    errorLoading: 'Error loading tournaments',
  },

  // Tournament detail page
  detail: {
    backToTournaments: '← Back to Tournaments',
    tournamentNotFound: 'Tournament Not Found',
    share: 'Share',
    manageTournament: 'Manage Tournament',
    register: 'Register',
    withdraw: 'Withdraw',
    drop: 'Drop from Tournament',

    // Waiting for tournament start
    waitingForStartTitle: 'Waiting for Start',
    waitingForStartMatch: 'Once the tournament starts, your match will appear here automatically',
    waitingForStartSound: 'A sound will play to notify you when a new match is available',
    waitingForStartNoRefresh: 'No need to refresh the page, updates are in real-time',
    testSound: 'Test Sound',
    soundPermissionHint: 'How to enable sound notifications?',
    soundPermissionInstructions: 'To enable sounds: click the 🔒 icon in the address bar → Site permissions → Sound → Allow',
    soundEnabled: 'Sound enabled! You will be notified when the tournament starts.',
    soundBlocked: 'Sounds are blocked by your browser. Click again or allow sounds in site settings.',
    soundNotificationsTitle: 'Sound notifications',
    soundNewMatch: 'New match available',
    soundTimerStarted: 'Round timer started',
    soundTimerEnded: 'Time\'s up',
    soundTimer10min: '10 minutes remaining',

    // Match chat
    chat: {
      title: 'Chat with Opponent',
      placeholder: 'Type a message...',
      noMessages: 'No messages yet. Say hello!',
      send: 'Send',
    },

    // Section headers
    essentialInfo: 'Essential Information',
    schedule: 'Schedule',
    configuration: 'Configuration',
    locationAccess: 'Location & Access',
    rulesAndFees: 'Rules & Fees',
    deckRegistration: 'Deck Registration',
    required: 'Required',
    optional: 'Optional',
    notRequired: 'Not required',
    decklistExternal: 'Decklist required (external)',
    swissRoundsCount: 'Swiss round',
    eliminationRoundsCount: 'Elimination rounds',

    // Draft warning
    draftWarning: 'This tournament is currently in draft mode and is not publicly visible. Open registrations to allow players to register.',

    // Tabs
    infoTab: 'Information',
    roundsTab: 'Rounds',
    standingsTab: 'Standings',
    bracketTab: 'Bracket',
    statsTab: 'Stats',

    stats: {
      title: 'Color Statistics',
      totalPlayers: 'Participants',
      monoColor: 'Mono-color',
      biColor: 'Bi-color',
      triColor: 'Tri-color',
      fourPlusColor: '4+ colors',
      colorPresence: 'Color Presence',
      colorCombinations: 'Color Combinations',
      players: 'players',
      player: 'player',
      noColorData: 'No color data available yet.',
    },

    // My participation section
    myParticipation: 'My Participation',
    registeredForTournament: 'You are registered for this tournament',
    pendingApprovalMessage: 'Your registration is pending approval',
    waitlistedForTournament: 'You are on the waitlist for this tournament',
    checkInRequired: 'Check-in required',
    checkInWindow: 'Check-in window',
    checkInCompleted: 'Check-in completed',
    checkInNotYetOpen: 'Check-in not yet open',
    checkInClosed: 'Check-in closed',
    deckRequired: 'Deck required',
    deckRegistered: 'Deck registered',
    deckNotSelected: 'Not selected',
    selectDuringCheckIn: 'Selection during check-in',
    selectDeck: 'Select a deck',
    viewMyDeck: 'View my deck',
    modifyDeck: 'Modify deck',
    deckHidden: 'Deck hidden',
    showDeckInfo: 'Show deck',
    hideDeckInfo: 'Hide deck',
    // Colors (for requireColors tournaments)
    colorsRequired: 'Colors required',
    colorsRegistered: 'Colors registered',
    colorsNotSelected: 'Not selected',
    selectColors: 'Select colors',
    modifyColors: 'Modify colors',
    colorsHidden: 'Colors hidden',
    showColors: 'Show colors',
    hideColors: 'Hide colors',
    colorsUpdated: 'Colors updated',
    colorsUpdateError: 'Error updating colors',
    currentMatch: 'Current Match',
    currentMatchRound: 'Current Match - Round {round}',
    round: 'Round',
    table: 'Table',
    vs: 'VS',
    you: 'You',
    opponent: 'Opponent',
    lore: 'Lore',
    inProgress: 'In Progress',
    reportResult: 'Report Result',
    callJudge: 'Call a Judge',
    resetLore: 'Reset Lore',
    confirmResetLore: 'Are you sure you want to reset your lore counter to 0?',
    contestResult: 'Contest Result',
    completedMatch: 'Completed Match',
    winner: 'Winner',
    victoryPossible: 'Victory possible! Report your result below.',
    updatedByOpponent: 'Updated by opponent',
    byeMatchTitle: 'BYE - Automatic Win',
    byeMatchMessage: 'You have a BYE for this round. You automatically win and advance to the next round. Please wait for the next match.',
    roundCompletedTitle: 'Round Completed',
    roundCompletedMessage: 'The round is complete. Please wait for the organizer to start the next round.',
    lastRoundCompletedMessage: 'The final round is complete. Please wait for the organizer to end the tournament.',
    tournamentFinishedTitle: 'Tournament Finished',
    tournamentFinishedMessage: 'Your tournament is over. Thank you for participating!',
    eliminatedTitle: 'You have been eliminated',
    eliminatedMessage: 'Your tournament is over. Thank you for participating!',
    registeredDeck: 'Registered Deck',
    tournamentProgress: 'Tournament Progress',
    ranking: 'Ranking',
    matchPoints: 'Match Points',
    matches: 'Matches',
    games: 'Games',
    wl: 'W-L',
    wld: 'W-L-D',
    roundsCount: 'rounds',
    swissOnly: 'Swiss rounds',
    swissRounds: 'Swiss rounds',
    singleElimination: 'Single elimination',
    hybrid: 'Swiss + Playoffs',
    active: 'Active',
    droppedAfterRound: 'Dropped after round {round}',
    dropped: 'Dropped',
    dropTournament: 'Drop from tournament',
    dropDescription: 'No longer wish to participate in the tournament? You can withdraw.',
    dropButton: 'Drop',
    error: 'Error',
    unknownError: 'Unknown error',

    // Elimination rounds
    eliminationRounds: {
      FINALS: 'Finals',
      SEMIFINALS: 'Semifinals',
      QUARTERFINALS: 'Quarterfinals',
      ROUND_OF_16: 'Round of 16',
      THIRD_PLACE: '3rd Place Match',
    },

    // Tournament standings
    tournamentStandings: 'Tournament Standings',
    noPublishedRounds: 'No published rounds yet.',
    standingsHidden: 'The organizer has hidden the standings until the end of the tournament.',
    standingsHiddenStaffNotice: 'Standings hidden: only staff can see them until the end of the tournament.',
    standingsBetweenRoundsNotice: 'Standings are updated at the end of each round.',

    // Tournament information
    startDate: 'Start Date',
    endDate: 'End Date',
    checkInPeriod: 'Check-in Period',
    startsIn: 'Starts in',
    checkInOpensIn: 'Check-in in',
    format: 'Format',
    type: 'Type',
    typePhysical: 'In-Person',
    typeRemote: 'Remote',
    matchFormat: 'Match Format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',
    structure: 'Tournament Structure',
    topCutPlayers: 'players',
    rounds: 'Number of Rounds',
    roundsFlexible: 'May be less depending on number of participants',
    roundDuration: 'Round Duration',
    minutes: 'minutes',
    topCutDuration: 'Playoff',
    participants: 'Participants',
    spots: 'spots',
    spot: 'spot',
    waitlist: 'waitlisted',
    remaining: 'remaining',
    remainingSingular: 'remaining',
    proxies: 'Proxies',
    allowed: 'Allowed',
    forbidden: 'Forbidden',
    allowedForChapters: 'Allowed for',
    allChapters: 'all chapters',
    entryFee: 'Entry Fee',
    free: 'Free',
    location: 'Location',
    streamUrl: 'Stream',
    watchStream: 'Watch Stream',
    locationTitle: 'Location',
    description: 'Description',

    // Staff section
    creator: 'Creator',
    organizer: 'Organizer',
    createdBy: 'Created by',
    tournamentOrganizer: 'Tournament Organizer',
    organizationManager: 'Responsible for organization and tournament logistics',
    headJudge: 'Head Judge',
    chiefJudge: 'Chief tournament judge, responsible for rules enforcement',

    // Participants section
    participantsList: 'Participants',
    pendingApproval: 'Pending Approval',
    waitlistedStatus: 'Waitlist',
    droppedStatus: 'Dropped',

    // Messages
    withdrawnSuccess: 'You have withdrawn from the tournament',
    withdrawnError: 'Error withdrawing',
    droppedSuccess: 'You have dropped from the tournament',
    droppedError: 'Error dropping',
    incidentReported: 'Incident reported to judge',

    // Share modal
    shareTitle: 'Share Tournament',
    linkLabel: 'Tournament Link',
    copyButton: 'Copy',
    copied: 'Copied',
    shareOnSocial: 'Share on Social Media',
    nativeShare: 'Share',
    shareMessage: 'Join me at the {name} tournament on LorcaHub!',
    linkCopied: 'Link copied to clipboard!',
    linkCopyError: 'Error copying link',
    discordCopyMessage: 'Link copied! Paste it in Discord',
    qrCodeLabel: 'QR Code',
    qrCodeDescription: 'Scan this QR code to access the tournament directly',
    qrCodeEnlarge: 'Click to enlarge',
    copyQrCode: 'Copy QR code',
    qrCodeCopied: 'QR code copied to clipboard!',
    qrCodeDownloaded: 'QR code downloaded!',
    downloadImage: 'Download image',
    copyImage: 'Copy image',
    imageCopied: 'Image copied!',
    generatingImage: 'Generating...',
    imageLabel: 'Tournament Image',
    close: 'Close',
    teamShareInfoCompleted: 'To share your team members\' results, go to the Standings > Teams tab.',
    teamShareInfoPending: 'Team standings sharing will be available once the tournament is completed.',

    // Dialogs
    withdrawTitle: 'Withdraw from Tournament',
    withdrawMessage: 'Are you sure you want to withdraw from the tournament?',
    withdrawConfirm: 'Withdraw',
    withdrawCancel: 'Cancel',
    dropTitle: 'Drop from Tournament',
    dropMessage: 'Are you sure you want to drop from this tournament? This action is irreversible. All your pending matches will be declared forfeit and you will remain in the standings but marked as dropped.',
    dropConfirm: 'Drop',
    dropCancel: 'Cancel',
  },

  // Tournament create/edit page
  form: {
    // Titles
    createTitle: 'Create Tournament',
    editTitle: 'Edit Tournament',
    modifyTitle: 'Edit - {name}',
    backToTournaments: '← Back to Tournaments',
    backToAdmin: '← Back to Admin',
    needHelp: 'Need help creating your tournament?',
    consultGuide: 'Check out our complete guide',

    // Sections
    generalInfo: 'General Information',
    settings: 'Settings',
    tournamentConfiguration: 'Tournament Configuration',
    locationOrganization: 'Location & Organization',
    matchSettings: 'Match Settings',
    gameRules: 'Game Rules',
    playerCapacity: 'Player Capacity',
    staffInfo: 'After creating the tournament, you can add admins and judges from the edit page.',
    locationTitle: 'Location',
    organizationTitle: 'Organization',

    // Fields
    name: 'Tournament Name',
    nameRequired: 'Tournament Name *',
    namePlaceholder: 'Sunday Lorcana Tournament',
    nameValidation: 'Tournament name is required',

    format: 'Format',
    formatRequired: 'Format *',
    formatCannotChange: 'Format cannot be changed once tournament is published',

    type: 'Type',
    typeRequired: 'Type *',
    physical: 'In-Person',
    remote: 'Remote',

    matchFormat: 'Match Format',
    matchFormatRequired: 'Match Format *',
    matchFormatCannotChange: 'Match format cannot be changed once tournament is published',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    startDate: 'Start Date',
    startDateRequired: 'Start Date *',
    startDateValidation: 'Start date is required',
    startDatePastValidation: 'Start date cannot be in the past',
    startDateCannotChange: 'Date cannot be changed for an ongoing or completed tournament',

    endDate: 'End Date',
    endDateValidation: 'End date cannot be before start date',

    location: 'Venue Address',
    locationPlaceholder: 'Full address or store name',
    discordLink: 'Discord Link',
    discordPlaceholder: 'https://discord.gg/...',

    organizedBy: 'Organized by',
    organizedByPlaceholder: 'Association, company name, etc.',
    organizedByHelp: 'If filled, this name will replace your username as the organizer name',

    organizer: 'Tournament Organizer',
    organizerPlaceholder: 'Search for a user...',
    organizerHelp: 'User who will have organizer rights for the tournament',

    headJudge: 'Head Judge',
    headJudgeHelp: 'Head judge who will have extended rights to manage rounds and incidents',

    permissionsInfo: 'A detailed permissions table is available in the',
    permissionsGuideLink: 'tournament guide',

    description: 'Description',
    descriptionPlaceholder: 'Tournament description (optional)...',

    structure: 'Tournament Structure',
    structureRequired: 'Tournament Structure *',
    structureSwiss: 'Swiss Rounds',
    structureSingleElimination: 'Single Elimination',
    structureHybrid: 'Hybrid (Swiss + Top Cut)',
    structureSwissHelp: 'All players face each other in multiple rounds. Matches are paired using the Swiss system.',
    structureSingleEliminationHelp: 'Direct elimination: lose once and you\'re out. Ideal for short tournaments.',
    structureHybridHelp: 'Start with Swiss rounds, then run a Top Cut elimination bracket with the best players.',
    structureCannotChange: 'Cannot change structure after tournament is published',
    topCutSize: 'Top Cut Size',
    topCutSizeRequired: 'Top Cut Size *',
    topCutSizePlaceholder: 'Select Top Cut size',
    topCutSizeHelp: 'Number of players who will advance to the elimination bracket after Swiss rounds (must be a power of 2)',
    topCutMatchFormat: 'Top Cut Match Format',
    topCutMatchFormatPlaceholder: 'Same as main format if not specified',
    topCutMatchFormatHelp: 'Match format for elimination bracket. If not specified, uses the same format as Swiss rounds.',
    topCutRoundDuration: 'Playoff Round Duration',
    topCutRoundDurationHelp: 'Round duration in minutes for Top Cut (defaults to Swiss rounds duration)',
    thirdPlaceMatch: '3rd Place Match',
    thirdPlaceMatchHelp: 'Include a match between semifinal losers to determine 3rd place',
    isInterTeam: 'Inter-Team Tournament',
    isInterTeamHelp: 'Avoid same-team matchups and display team rankings',

    maxPlayers: 'Maximum Number of Players',
    maxPlayersRequired: 'Maximum Number of Players *',
    maxPlayersValidation: 'Number of players must be at least 2',

    entryFee: 'Entry Fee (€)',
    entryFeePlaceholder: '0',
    entryFeeHelp: 'Entry price in euros (optional)',

    requireApproval: 'Require Approval',
    requireApprovalHelp: 'If enabled, player registrations must be manually approved',
    requireApprovalCannotChange: 'This setting cannot be changed once the tournament is published.',

    numberOfRounds: 'Number of Rounds',
    numberOfRoundsPlaceholder: 'Leave blank to use recommendation',
    numberOfRoundsHelp: 'If not specified, the number of rounds will be calculated automatically according to Swiss system recommendations',
    numberOfSwissRounds: 'Number of Swiss Rounds',
    numberOfSwissRoundsHelp: 'Number of Swiss rounds before Top Cut (auto-calculated if not set)',
    swissRecommendations: '📊 Swiss System Recommendations:',
    swissTable: {
      players: 'Players',
      rounds: 'Rounds',
    },

    roundDuration: 'Round Duration in Minutes',
    roundDurationPlaceholder: '50',
    roundDurationHelp: 'If specified, a countdown will appear at the top of the page during the tournament',

    estimatedDuration: 'Estimated Duration',
    estimatedDurationHelp: 'Approximate total time based on number of rounds, match format, and round duration. Actual duration may vary.',

    // Deck/Colors requirement
    deckRequirement: 'Deck Requirement',
    requireNothing: 'No requirement',
    requireNothingHelp: 'Players can register without deck or colors',
    requireColors: 'Colors required',
    requireColorsHelp: 'Players must indicate their deck colors without revealing the full list',
    requireDecklist: 'Decklist required (external management)',
    requireDecklistHelp: 'Decklist management is delegated to tournament admins (e.g., paper decklist in store). Players don\'t need to register anything on LorcaHub. Unlike "Deck required", admins can add manual participants (without a LorcaHub account).',
    requireDeck: 'Deck required',
    requireDeckHelp: 'Players must register their full deck during registration or check-in',
    requireDeckCannotChange: 'This setting can only be changed before tournament publication',

    // Check-in settings
    checkInSettings: 'Check-in Settings',
    checkInEnabled: 'Enable Player Check-in',
    checkInEnabledHelp: 'When enabled, registered players must check-in before the tournament starts to confirm their attendance',
    checkInStartMinutes: 'Check-in Opens (minutes before start)',
    checkInStartMinutesHelp: 'How many minutes before the tournament start time the check-in window opens',
    checkInEndMinutes: 'Check-in Closes (minutes before start)',
    checkInEndMinutesHelp: 'How many minutes before the tournament start time the check-in window closes (0 = until tournament starts)',

    timezone: 'Timezone',
    timezoneRequired: 'Timezone *',
    timezoneWarning: '⚠️ Tournament dates will be interpreted in this timezone',

    // Banner upload
    banner: {
      label: 'Tournament Banner',
      upload: 'Upload Banner',
      change: 'Change Banner',
      delete: 'Delete',
      noBanner: 'No banner uploaded',
      help: 'Max 2MB • PNG, JPG, WEBP • Min 600x200px • Ratio 3:1',
      errorSize: 'File size must be less than 2MB',
      errorType: 'Invalid file type. Only JPEG, PNG and WEBP are allowed.',
      errorDimensions: 'Image dimensions must be at least 600x200px',
    },

    streamUrl: 'Stream Link',
    streamUrlPlaceholder: 'https://twitch.tv/...',

    proxiesAllowed: 'Proxies Allowed',
    proxyChaptersLabel: 'Proxy-allowed chapters',
    proxyChaptersHelp: 'Select chapters for which proxies are allowed. If none selected, proxies are allowed for all chapters.',
    proxyAllChapters: 'All chapters',
    proxyChaptersSelected: 'chapters selected',

    isPublic: 'Public Tournament',
    isPublicHelp: 'The tournament will be visible to everyone in the site\'s tournament list (once registrations are open)',

    // Buttons
    cancel: 'Cancel',
    create: 'Create Tournament',
    creating: 'Creating...',
    save: 'Save Changes',
    saving: 'Saving...',

    // Messages
    createSuccess: 'Tournament created successfully',
    createError: 'Error creating tournament',
    dailyLimitReached: 'Daily tournament creation limit reached',
    updateSuccess: 'Tournament updated successfully',
    updateError: 'Error updating tournament',
    noPermission: 'You do not have permission to edit this tournament',
    notFound: 'Tournament not found',
    dangerZone: 'Danger Zone',
    cancelTournamentWarning: 'This action is irreversible. All participants will be notified.',
  },

  // Admin tournaments list page
  adminList: {
    title: 'Tournaments',
    subtitle: 'Manage platform tournaments',
    backToDashboard: 'Back to Dashboard',

    // Filters
    search: 'Search',
    searchPlaceholder: 'Tournament name...',
    status: 'Status',
    allStatuses: 'All',
    format: 'Format',
    allFormats: 'All',
    type: 'Type',
    allTypes: 'All',
    physical: 'In-Person',
    remote: 'Remote',

    // Table
    showing: 'Showing {count} of {total} tournaments',
    name: 'Name',
    creator: 'Creator',
    startDate: 'Start',
    statusCol: 'Status',
    formatCol: 'Format',
    typeCol: 'Type',
    participants: 'Participants',
    actions: 'Actions',
    by: 'By',
    view: 'View',
    edit: 'Edit',
    manage: 'Manage',

    // Messages
    loading: 'Loading...',
    error: 'An error occurred while loading tournaments',
    retry: 'Retry',
    noTournaments: 'No tournaments found',
  },

  // Registration modal
  registration: {
    title: 'Tournament Registration',
    fullWarning: 'Warning: The tournament is full. You will be added to the waitlist.',

    // Role selection
    role: 'Role',
    roleRequired: 'Role *',
    roleFullWarning: 'Tournament Full: All player spots are taken. You will be added to the waitlist.',
    roleHeadJudgeWarning: 'Head Judge: You are already the head judge of this tournament.',
    player: 'Player',
    full: '(Full)',
    alreadyHeadJudge: '(Head Judge)',

    // Stream URL
    streamUrl: 'Stream URL',
    streamUrlRequired: 'Stream URL *',
    streamUrlPlaceholder: 'https://twitch.tv/your-channel',
    streamUrlHelp: 'URL of your Twitch, YouTube, or other streaming platform channel',

    // Notes
    notes: 'Notes',
    notesOptional: 'Notes (optional)',
    notesPlaceholder: 'Additional information...',
    notesHelp: 'Additional information for the organizer (transportation, accommodation, etc.)',

    // Buttons
    cancel: 'Cancel',
    register: 'Register',
    registering: 'Registering...',

    // Messages
    success: 'Registration successful!',
    error: 'Registration error',
    deckRequired: 'Please select a deck',
    streamUrlValidation: 'Please provide your stream URL',
  },

  // Rounds view component
  rounds: {
    loading: 'Loading rounds...',
    title: 'Rounds',
    swissRoundsTab: 'Swiss Rounds',
    playoffsTab: 'Playoffs',
    listView: 'List',
    bracketView: 'Bracket',
    roundsCreated: '{count} round(s) created',
    noRounds: 'No rounds created',
    updatedAgo: 'Updated {seconds}s ago',
    finishTournament: 'Finish Tournament',
    startTopCut: 'Start Top Cut',
    generateNext: 'Generate Next Round',
    generateNextShort: 'Round',
    noRoundsYet: 'No rounds have been generated yet',
    clickToGenerate: 'Click "Generate Next Round" to begin',
    noMatchingPlayers: 'No matches found for this search',

    // Round card
    round: 'Round {number}',
    matchesCompletedWithPercent: '{completed}/{total} matches completed ({percent}%)',
    ongoing: 'Ongoing',
    completed: 'Completed',
    draft: 'Draft',
    finals: 'Finals',
    semifinals: 'Semifinals',
    quarterfinals: 'Quarterfinals',
    roundOf16: 'Round of 16',
    roundOf32: 'Round of 32',
    roundOf64: 'Round of 64',
    thirdPlace: '3rd Place Match',
    eliminationRound: 'Elimination',
    publish: 'Publish',
    delete: 'Delete',
    deleteTooltip: 'Delete this round',
    notPublishedWarning: 'This round is not yet published. Players cannot see it. You can still modify the matches.',

    // Messages
    generateSuccess: 'New round generated successfully',
    generateError: 'Error generating round',
    publishSuccess: 'Round published successfully',
    publishError: 'Error publishing round',
    deleteSuccess: 'Round deleted successfully',
    deleteError: 'Error deleting round',
    finishSuccess: 'Tournament finished successfully',
    finishError: 'Error finishing tournament',
    startTopCutSuccess: 'Top Cut started successfully',
    startTopCutError: 'Error starting Top Cut',

    // Dialogs
    generateTitle: 'Generate New Round',
    generateMessage: 'Are you sure you want to generate the next round? Pairings will be automatically calculated using Swiss system.',
    generateConfirm: 'Generate',
    generateCancel: 'Cancel',

    publishTitle: 'Publish Round',
    publishMessage: 'Are you sure you want to publish this round? Once published, you will not be able to modify pairings and players will be able to see their matches.',
    publishConfirm: 'Publish',
    publishCancel: 'Cancel',

    deleteTitle: 'Delete Round',
    deleteMessage: 'Are you sure you want to delete this round? All matches in this round will also be deleted. This action is irreversible.',
    deleteConfirm: 'Delete',
    deleteCancel: 'Cancel',
    deletePublishedTitle: 'Delete Published Round',
    deletePublishedMessage: 'WARNING: This round is already published and visible to players. Deleting it may disrupt the tournament. All results and standings will be recalculated. This action is irreversible.',
    deletePublishedConfirmLabel: 'Type SUPPRIMER to confirm:',
    deletePublishedTooltip: 'Delete this published round (dangerous action)',

    finishTitle: 'Finish Tournament',
    finishMessage: 'Are you sure you want to finish this tournament? All rounds are complete and the final standings will be locked. This action is irreversible.',
    finishConfirm: 'Finish Tournament',
    finishCancel: 'Cancel',

    startTopCutTitle: 'Start Top Cut',
    startTopCutMessage: 'Are you sure you want to start the Top {topCutSize} phase? The top {topCutSize} players will advance to single elimination bracket. This action cannot be undone.',
    startTopCutConfirm: 'Start Top Cut',
    startTopCutCancel: 'Cancel',
    cancelTopCut: 'Cancel Top Cut',
    cancelTopCutTitle: 'Cancel Top Cut',
    cancelTopCutMessage: 'All Top Cut rounds (pairings and any results already reported) will be deleted. You can then fix the Swiss rounds and start the Top Cut again.',
    cancelTopCutConfirm: 'Cancel Top Cut',
    cancelTopCutSuccess: 'Top Cut cancelled',
    cancelTopCutError: 'Error cancelling Top Cut',

    // Filter
    showOnlyUnfinished: 'Unfinished only',
    allMatchesCompleted: 'All matches in this round are completed',
    disableFilterToSee: 'Disable the filter to see the matches',
    showAllMatches: 'Show all matches',

    // Timer
    startTimer: 'Start timer',
    timerStarted: 'Timer started',
    timerNotStarted: 'Timer not started',
    timerStartError: 'Failed to start timer',
    startTimerTitle: 'Start Timer',
    startTimerMessage: 'Start the timer for this round? All participants will be notified with a sound.',
    startTimerConfirm: 'Start Timer',
    startTimerCancel: 'Cancel',
    addMinutes: 'Add 5 minutes',
    removeMinutes: 'Remove 5 minutes',
    timerAdjusted: 'Timer adjusted: {minutes} min',
    timerAdjustment: 'Timer adjustment',

    // Tournament completed modal
    completedModalTitle: 'Tournament Completed!',
    completedModalMessage: 'Thank you for hosting your tournament on LorcaHub! We hope everything went smoothly.',
    completedModalFeedback: 'Questions or feedback? Join us on Discord!',
    joinDiscord: 'Join Discord',
    viewTournament: 'View Tournament',
  },

  // Matches table component
  matches: {
    noMatches: 'No matches for this round',

    // Warnings
    pairingErrorTitle: 'Pairing Error Detected',
    pairingErrorMessage: 'One or more players appear in multiple matches in this round. This should not happen. Affected players are highlighted below.',
    missingPlayersTitle: 'Players without matches in this round',
    missingPlayersMessage: '{count} approved player(s) do not have a match assigned in this round:',

    // Table headers
    table: 'Table',
    match: 'Match',
    player1: 'Player 1',
    vs: 'VS',
    player2: 'Player 2',
    result: 'Result',
    status: 'Status',
    actions: 'Actions',

    // Match statuses
    completed: 'Completed',
    inProgress: 'In Progress',
    pending: 'Pending',

    // Result types
    bye: 'Bye',
    draw: 'Draw',
    forfeit: 'Forfeit',

    // Deleted user
    deletedUser: '[Deleted user]',

    // Actions
    editMatch: 'Edit match',
    viewIncidents: 'View incidents',
    callJudge: 'Call a judge',
    reportResult: 'Report result',
    reportResultButton: 'Result',
    overrideResult: 'Override result',
    overrideResultButton: 'Override',

    // Edit match modal
    tableNumber: 'Table number',
    selectPlayer: '-- Select a player --',
    byeOption: '-- Bye (no opponent) --',
    player: 'Player',
    warning: 'Warning',
    editWarning: 'Matches can only be edited before the round is published.',
    edit: 'Edit',
    editing: 'Editing...',
    editSuccess: 'Match edited successfully',
    editError: 'Error editing match',
    selectPlayer1: 'Please select player 1',
    playersMustBeDifferent: 'Both players must be different',
    viewDecklistButton: 'View decklist',

    // Time extension
    addTimeExtension: 'Add time',
    timeExtensionGranted: 'Time extension of {minutes} minutes granted',
    timeExtensionError: 'Failed to add time extension',
    invalidTimeExtension: 'Please select a valid time extension (1-60 minutes)',
    currentExtension: 'Current extension',
    selectTimeExtension: 'Select time to add',
    customTimeExtension: 'Or enter custom minutes (1-60)',
    cancel: 'Cancel',
    adding: 'Adding...',
    addTime: 'Add Time',
  },

  // Result modal component
  result: {
    title: 'Report Result',
    editTitle: 'Edit Result',
    tableNumber: 'Table {number}',
    currentResult: 'Current Result: {result}',
    reportedBy: 'Reported by: {name}',
    judgeEditWarning: 'As a judge/organizer, you can correct the result reported by players.',

    // Match format
    matchFormat: 'Match Format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Game selection
    selectWinner: 'Select the winner of each game',
    currentScore: 'Current Score: {p1}-{p2}-{draws}',
    game: 'Game {number}',
    draw: 'Draw',

    // Forfeit
    orDeclareForfeit: 'or declare a forfeit',
    declareForfeit: 'Declare Forfeit',
    forfeitHelp: 'A player didn\'t show up or dropped? Select the winner by forfeit.',
    forfeit: 'Forfeit',

    // Edit reason
    editReason: 'Reason for Edit',
    editReasonRequired: 'Reason for Edit *',
    editReasonPlaceholder: 'E.g., Input error, player complaint...',

    // Buttons
    cancel: 'Cancel',
    submit: 'Submit Result',
    update: 'Update Result',
    submitting: 'Submitting...',

    // Messages
    success: 'Result submitted successfully',
    error: 'Error submitting result',
    updateSuccess: 'Result updated successfully',
    updateError: 'Error updating result',
    reasonRequired: 'Please provide a reason for the edit',
    invalidResult: 'Invalid result. Please check your selections.',

    // Result types
    bye: 'Bye',
    drawResult: 'Draw',
    forfeitResult: 'Forfeit',
  },

  // Standings table component
  standings: {
    noStandings: 'No standings available',
    afterFirstMatch: 'Standings will appear after the first match',

    // Tabs (for Hybrid tournaments)
    roundsStandingsTab: 'Rounds Standings',
    roundsStandingsTabShort: 'Rounds',
    playoffStandingsTab: 'Playoff Standings',
    playoffStandingsTabShort: 'Playoff',
    finalStandingsTab: 'Final Standings',
    finalStandingsTabShort: 'Final',
    remainingStandings: 'Remaining Standings',
    individualStandingsTab: 'Individual Rankings',
    individualStandingsTabShort: 'Players',

    // Headers
    rank: 'Rank',
    player: 'Player',
    points: 'Points',
    record: 'W-L-D',
    recordSE: 'W-L',
    gamesRecord: 'Games',
    omw: 'OMW%',
    gw: 'GW%',
    ogw: 'OGW%',
    status: 'Status',

    // Tooltips
    omwTooltip: 'Opponent Match Win Percentage',
    gwTooltip: 'Game Win Percentage',
    ogwTooltip: 'Opponent Game Win Percentage',
    tiebreaker1: '(Tie-breaker 1)',
    tiebreaker2: '(Tie-breaker 2)',
    tiebreaker3: '(Tie-breaker 3)',

    // Status
    active: 'Active',
    dropped: 'Dropped',

    // Legend
    legend: 'Tiebreaker Legend:',
    omwDescription: 'Your opponents\' win percentage (minimum 33.33% per opponent)',
    gwDescription: 'Games won percentage (minimum 33.33%)',
    ogwDescription: 'Your opponents\' game win percentage',
    tiebreakOrder: 'In case of a tie in points, ranking is determined by OMW%, then GW%, then OGW%',
  },

  // Team standings (for inter-team tournaments)
  teamStandings: {
    team: 'Team',
    members: 'Participants',
    avgPlacement: 'Avg. Placement',
    avgPoints: 'Avg. Points',
    noTeams: 'No teams with 2+ members participating',
    tab: 'Team Rankings',
    tabShort: 'Teams',
    podiumTitle: 'Team Podium',
    minParticipantsNote: 'Only teams with at least 2 participants in the tournament are displayed.',
    ourResults: 'Our Results',
  },

  // Match incidents component
  incidents: {
    callJudge: 'Call a Judge',
    matchIncidents: 'Match Incidents',
    match: 'Match',
    player1: 'Player 1',
    player2: 'Player 2',
    reportedIncidents: 'Reported Incidents ({count})',
    resolveAll: 'Resolve All',
    noUnresolvedIncidents: 'No unresolved incidents for this match',
    describeIssue: 'Describe the issue encountered',
    placeholder: 'Ex: My opponent played a banned card, there is a rules disagreement, etc.',
    characterCount: '{current}/500 characters',
    noteLabel: 'Note',
    noteText: 'Your report will be visible to judges and organizers. A judge will contact you shortly to resolve the issue.',
    sending: 'Sending...',
    reportIncident: 'Report Incident',
    mustBePlayer: 'You must be a player in this match to report an incident',
    resolveTitle: 'Resolve Incidents',
    resolveMessage: 'Are you sure you want to resolve all incidents for this match? This action will mark all incidents as resolved.',
    resolveConfirm: 'Resolve',
    createSuccess: 'Incident reported successfully. A judge will be notified.',
    createError: 'Error reporting incident',
    resolveSuccess: 'Incident(s) resolved successfully',
    resolveError: 'Error resolving incidents',
  },

  // Podium component
  podium: {
    title: 'Podium',
    points: '{points} pts',
  },

  // Bracket component
  bracket: {
    noEliminationYet: 'No elimination rounds yet',
    eliminationBracket: 'Elimination Bracket',
    bye: 'Bye',
    forfeit: 'Forfeit',
    draw: 'Draw',
    notStartedYet: 'The bracket will be available once the first round is started',
    waitForOrganizer: 'Please wait for the organizer to start the first elimination round.',
  },

  // Tournament admin page
  admin: {
    // Page metadata
    pageTitle: 'Tournament Administration',
    backToTournament: '← Back to tournament',

    // Tabs
    participantsTab: 'Participants',
    roundsTab: 'Rounds',
    bracketTab: 'Bracket',
    staffTab: 'Staff',
    historyTab: 'History',
    permissionsTab: 'Permissions',
    settingsTab: 'Settings & Actions',

    // Settings
    publicDecklists: 'Public Decklists',
    publicDecklistsDescription: 'Make decklists visible to all participants during the tournament',
    publicColors: 'Public Colors',
    publicColorsDescription: 'Make deck colors visible to all participants during the tournament',
    publicStandings: 'Visible standings',
    publicStandingsDescription: 'Show the standings to players and spectators during the tournament. Staff can always see them, and they are revealed to everyone once the tournament is completed.',
    liveStandings: 'Live standings',
    liveStandingsDescription: 'Update the standings after every match. When off, they only update once all matches of the round are finished. This also applies to staff.',
    tools: 'Tools',
    quickOptions: 'Quick Options',
    publicTournament: 'Public Tournament',
    publicTournamentDescription: 'The tournament will be visible to everyone in the site\'s tournament list',
    broadcastMessageTitle: 'Broadcast Message',

    // Actions
    actions: 'Actions',
    view: 'View',
    edit: 'Edit',
    duplicate: 'Duplicate',
    publish: 'Open Registrations',
    start: 'Start',
    cancelStart: 'Cancel Start',
    startTopCut: 'Start Top Cut',
    cancel: 'Cancel',
    judgeViewMode: 'View Mode (Judge)',

    // Recalculate standings
    recalculateStandings: 'Recalculate standings',
    recalculateStandingsTooltip: 'Force standings recalculation',
    standingsRecalculated: 'Standings recalculated successfully',
    recalculateError: 'Error recalculating standings',

    // Broadcast message
    broadcastMessage: 'Broadcast Message',
    broadcastMessageButton: 'Broadcast Message',
    broadcastMessageDescription: 'This message will be visible to all participants',
    broadcastMessagePlaceholder: 'Example: Tournament ends tonight, resumes tomorrow at 8pm',
    broadcastMessageUpdated: 'Broadcast message updated',
    broadcastMessageError: 'Error updating message',
    characters: 'characters',
    clearMessage: 'Clear message',
    save: 'Save',
    saving: 'Saving...',

    // Staff section
    tournamentOrganizerTitle: 'Tournament Organizer',
    you: '(you)',
    organizerResponsibilities: 'In charge of organization',
    headJudgeTitle: 'Head Judge',
    headJudgeResponsibilities: 'Chief judge of the tournament',
    judgesTitle: 'Judges',

    // Participants section
    decklistVisibility: 'Decklist Visibility',
    decklistVisibilityHelp: 'Head judge and approved judges can view decklists of registered players.',
    refreshDecklists: 'Refresh Lists',
    searchParticipants: 'Search participants...',
    filterAll: 'All',
    filterPending: 'Pending',
    filterWaitlisted: 'Waitlisted',
    filterNotCheckedIn: 'Not checked-in',
    filterNoDeck: 'No deck',
    filterNoColors: 'No colors',
    refreshHistory: 'Refresh History',
    droppedAfterRound: 'Dropped',
    registeredOn: 'Registered on',
    note: 'Note: ',
    staffNote: 'Staff: ',
    staffNotesButton: 'Staff notes',
    staffNotesTitle: 'Staff Notes',
    staffNotesDescription: 'This note is visible to all tournament staff',
    staffNotesPlaceholder: 'Add a note about this participant...',
    staffNotesUpdated: 'Staff notes updated',
    staffNotesError: 'Failed to update staff notes',
    staffNotesClear: 'Clear note',
    filterHasNote: 'With note',
    filterHasStaffNote: 'With staff note',
    viewDecklist: 'View Decklist',
    dropFromTournament: 'Drop from Tournament',
    cancelDrop: 'Cancel Drop',
    recentDropsTitle: 'Players who dropped this round',
    recentDropsDescription: 'These players can be reinstated in the tournament.',
    approve: 'Approve',
    reject: 'Reject',
    waitlist: 'Move to Waitlist',
    remove: 'Remove',
    noParticipants: 'No participants yet',

    // Toast messages - Success
    participantApproved: 'Participant approved',
    participantRejected: 'Participant rejected',
    participantWaitlisted: 'Player moved to waitlist',
    participantRemoved: 'Participant removed',
    playerDropped: 'Player dropped from tournament',
    playerUndropped: 'Player drop has been cancelled',
    tournamentStarted: 'Tournament started',
    tournamentCancelled: 'Tournament cancelled',
    tournamentPublished: 'Registrations opened',
    topCutStarted: 'Top Cut started successfully',

    // Toast messages - Errors
    noAccess: 'You don\'t have access to this page',
    approvalError: 'Error approving participant',
    rejectionError: 'Error rejecting participant',
    waitlistError: 'Error moving to waitlist',
    removalError: 'Error removing participant',
    dropError: 'Error dropping player',
    undropError: 'Error cancelling player drop',
    startError: 'Error starting tournament',
    cancelStartError: 'Error cancelling tournament start',
    cannotCancelStartWithRounds: 'Cannot cancel start: rounds have already been generated',
    cancelError: 'Error cancelling tournament',
    publishError: 'Error opening registrations',
    topCutStartError: 'Error starting Top Cut',
    updateError: 'Error updating',
    noApprovedPlayers: 'No approved players to start tournament',
    minimumTwoPlayers: 'Minimum 2 approved players required',
    tournamentNotFound: 'Tournament not found',

    // Dialogs
    publishDialog: {
      title: 'Open Registrations',
      message: 'Are you sure you want to open registrations? Players will be able to register for the tournament.',
      confirm: 'Open Registrations',
      cancel: 'Cancel',
    },
    startDialog: {
      title: 'Start Tournament',
      message: 'Are you sure you want to start the tournament? Registration will be closed and you won\'t be able to modify it.',
      confirm: 'Start',
      cancel: 'Cancel',
    },
    startWithExclusionsDialog: {
      title: 'Players Not Checked-In',
      message: 'The following players have not checked in and will be excluded from the tournament:',
      confirm: 'Start Anyway',
      cancel: 'Cancel',
    },
    cancelStartDialog: {
      title: 'Cancel Start',
      message: 'Are you sure you want to cancel the tournament start? The tournament will return to published status and registration will be reopened.',
      confirm: 'Cancel Start',
      cancel: 'Go Back',
    },
    cancelDialog: {
      title: 'Cancel Tournament',
      message: 'Are you sure you want to cancel the tournament? This action is irreversible.',
      confirm: 'Yes, cancel',
      cancel: 'No, keep',
    },
    approveDialog: {
      title: 'Approve Participant',
      message: 'Are you sure you want to approve this participant?',
      confirm: 'Approve',
      cancel: 'Cancel',
      overwriteStreamUrl: 'Overwrite tournament stream link with streamer\'s link',
    },
    rejectDialog: {
      title: 'Reject Participant',
      message: 'Are you sure you want to reject this participant?',
      confirm: 'Reject',
      cancel: 'Cancel',
    },
    removeDialog: {
      title: 'Remove Participant',
      message: 'Are you sure you want to remove this participant?',
      confirm: 'Remove',
      cancel: 'Cancel',
    },
    dropDialog: {
      title: 'Drop from Tournament',
      message: 'Are you sure you want to drop this player from the tournament? This action is irreversible. All pending matches will be forfeited and the player will remain in standings but marked as dropped.',
      confirm: 'Drop',
      cancel: 'Cancel',
    },
    topCutDialog: {
      title: 'Start Top Cut',
      message: 'All Swiss rounds are complete. Do you want to start the elimination bracket with the top {size} players based on standings?',
      confirm: 'Start Top Cut',
      cancel: 'Cancel',
    },

    // Permissions table
    permissionsTitle: 'Permissions Table',
    permissionsNote: 'Note:',
    permissionsNoteText: 'The permissions shown above are based on the current code analysis. Judges have read-only access to the tournament admin page.',
    permissionsTable: {
      action: 'Action',
      creatorAdmin: 'Creator / Admin',
      headJudge: 'Head Judge',
      judge: 'Judge',
      // Simplified permissions
      fullManagement: 'Full management (edit, publish, start, cancel, delete, manage staff & participants)',
      roundsAndMatches: 'Manage rounds and edit matches',
      publishDecklistsAndTimer: 'Publish decklists, start timer',
      resultsAndOverride: 'Enter and modify results',
      reportResultsOnly: 'Enter results (without modifying)',
      timeExtension: 'Add time extension',
      viewDecklistsDuringTournament: 'View decklists (during tournament)',
      viewAdminPage: 'Access admin page, history, standings',
      // Legacy keys kept for compatibility
      tournamentManagement: 'Tournament Management',
      createTournament: 'Create tournament',
      editTournament: 'Edit tournament',
      deleteTournament: 'Delete tournament',
      publishTournament: 'Open registrations',
      startTournament: 'Start tournament',
      cancelTournamentDraft: 'Cancel tournament (Draft/Published)',
      cancelTournamentOngoing: 'Cancel tournament (Ongoing)',
      cancelStart: 'Cancel start',
      editPublishStart: 'Edit, publish, start, cancel tournament',
      publishDecklists: 'Publish decklists',
      manageStaff: 'Manage staff (add/remove)',
      participantManagement: 'Participant Management',
      manageParticipants: 'Approve, reject, remove, drop, check-in',
      approveParticipant: 'Approve participant',
      rejectParticipant: 'Reject participant',
      waitlistParticipant: 'Waitlist participant',
      removeParticipant: 'Remove participant',
      dropPlayer: 'Drop player',
      manualCheckIn: 'Manual check-in (if deck not required)',
      cancelCheckIn: 'Cancel check-in',
      roundManagement: 'Round Management',
      manageRounds: 'Generate, publish, delete rounds, edit matches',
      generateRounds: 'Generate rounds',
      publishRounds: 'Publish rounds',
      deleteRounds: 'Delete rounds',
      editMatches: 'Edit matches',
      startTimer: 'Start timer',
      addTimeExtension: 'Add time extension',
      resultReporting: 'Result Reporting',
      reportResults: 'Report results',
      overrideResults: 'Override completed results',
      consultation: 'Consultation',
      viewDecklists: 'View decklists',
      viewDecklistsCompleted: 'View decklists (completed tournament)',
      viewHistory: 'View history',
      viewStandings: 'View standings',
      viewAll: 'History, standings, decklists (post-tournament), admin page',
    },
  },

  // Result modal
  resultModal: {
    // Titles
    reportResult: 'Report Result',
    editResult: 'Edit Result',
    table: 'Table',

    // Current result section
    currentResult: 'Current result:',
    winner: 'Winner',
    reportedBy: 'Reported by:',

    // Override section
    overrideCheckbox: 'Override existing result',
    overrideHelp: 'As a judge/organizer, you can correct the reported result',
    overrideReasonLabel: 'Reason for override',
    overrideReasonRequired: 'Reason for override *',
    overrideReasonPlaceholder: 'E.g.: Input error, player complaint...',

    // Format section
    matchFormat: 'Match format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Elimination warning
    eliminationWarning: 'Elimination Match',
    eliminationWarningMessage: 'This match cannot end in a draw. A game can be a draw, but the match must have a winner.',

    // Game selection
    selectWinner: 'Select the winner of each game',
    currentScore: 'Current score: {score}',
    game: 'Game {number}',
    draw: 'Draw',
    you: '(you)',

    // Forfeit section
    orDeclare: 'or declare a forfeit',
    declareForfeit: 'Declare forfeit',
    forfeitHelp: 'A player did not show up or conceded? Click on their name to declare their loss by forfeit.',
    forfeit: 'Forfeit',

    // Actions
    cancel: 'Cancel',
    submit: 'Report result',
    submitEdit: 'Edit result',
    submitting: 'Saving...',

    // Toast messages
    successReport: 'Result reported successfully',
    successEdit: 'Result edited successfully',
    errorReport: 'Error reporting result',
    errorEdit: 'Error editing result',
    errorReasonRequired: 'Please provide a reason for the override',
    errorInvalidResult: 'Invalid result. Please check your selections.',

    // Validation messages
    validation: {
      tooManyGames: 'Too many games played',
      winsExceedRequired: '{wins} wins are enough',
      noDrawAfterWin: 'No draw possible after a decisive win',
      onlyOneDrawAllowed: 'Only one draw allowed per match',
      matchIncomplete: 'Match incomplete - timer not expired',
      noDrawInElimination: 'No draw in elimination round',
      availableWhenExpired: 'This result will be available when timer expires',
      timerExpired: 'Timer expired - all results are available',
      timerRunning: 'Timer running - some results require timer to expire',
    },
  },

  // Registration modal
  registrationModal: {
    // Title
    title: 'Tournament Registration',

    // Warnings
    waitlistWarning: 'The tournament is full. You will be added to the waitlist.',
    waitlistWarningStrong: 'Warning:',
    fullWarning: 'All player spots (including waitlist) are taken. You can register as a judge or streamer.',
    fullWarningStrong: 'Tournament full:',
    headJudgeWarning: 'You are already the head judge of this tournament. You cannot register as a judge.',
    headJudgeWarningStrong: 'Head judge:',

    // Role section
    roleLabel: 'Role',
    roleRequired: 'Role *',
    playerRole: 'Player',
    playerDescription: 'Participate in the tournament as a player',
    judgeRole: 'Judge',
    judgeDescription: 'Judge tournament matches',
    streamerRole: 'Streamer',
    streamerDescription: 'Stream the tournament',
    fullBadge: '(Full)',
    headJudgeBadge: '(Head judge)',

    // Stream URL section
    streamUrlLabel: 'Stream URL',
    streamUrlRequired: 'Stream URL *',
    streamUrlPlaceholder: 'https://twitch.tv/your-channel',
    streamUrlHelp: 'URL of your Twitch, YouTube or other streaming platform channel',

    // Notes section
    notesLabel: 'Notes',
    notesPlaceholder: 'Additional information...',
    notesHelp: 'Additional information for the organizer (availability, preferences, etc.).',
    notesDeckWarning: 'Do not put your deck list here.',

    // Actions
    cancel: 'Cancel',
    register: 'Register',
    registering: 'Registering...',

    // Colors section (when requireColors is enabled)
    colorsLabel: 'Deck colors',
    colorsHelp: 'Select 1 or 2 colors matching your deck',
    selectedColors: 'Selected colors',
    colorsAtCheckInTitle: 'Colors required for check-in',
    colorsAtCheckInMessage: 'You will need to select your colors during check-in before the tournament. You can select them now or during check-in.',

    // Toast messages
    successRegister: 'Registration successful!',
    errorRegister: 'Error during registration',
    errorDeckRequired: 'Please select a deck',
    errorColorsRequired: 'Please select at least one color',
    errorStreamUrlRequired: 'Please provide your stream URL',

    // Important reminder
    importantLabel: 'Important:',
    rulesReminder: 'By registering, you commit to respecting the tournament rules. Please carefully read the complete tournament description before confirming your registration.',

    // Check-in info (when registering outside check-in period)
    deckAtCheckInTitle: 'Deck required for check-in',
    deckAtCheckInMessage: 'You must register your deck before you can check-in. You can select and modify your deck at any time after registration.',
    deckModifiableUntilStart: 'You can modify your deck until the tournament starts.',
  },

  // Check-in
  checkIn: {
    // Modal
    title: 'Check-in',
    confirmPresenceTitle: 'Confirm your presence',
    confirmPresenceMessage: 'You are about to confirm your participation in the tournament.',
    deckRequiredTitle: 'Deck required',
    deckRequiredMessage: 'You must select your deck for this tournament. Once checked in, you will not be able to change it.',
    deckRequiredBeforeCheckIn: 'You must select a deck before you can check in. Close this window and use the "Select a deck" button in the "My participation" section.',
    colorsRequiredTitle: 'Colors required',
    colorsRequiredBeforeCheckIn: 'You must select your colors before you can check in. Close this window and use the "Select colors" button in the "My participation" section.',

    // Buttons
    checkInButton: 'Check-in',
    checkingIn: 'Checking in...',

    // Status
    checkedIn: 'Checked-in',
    notCheckedIn: 'Not checked-in',

    // Toast messages
    successCheckIn: 'Check-in successful!',
    errorCheckIn: 'Error during check-in',

    // Admin
    manualCheckIn: 'Manual check-in',
    adminCheckInSuccess: 'Participant checked in successfully',
    adminCheckInError: 'Error during manual check-in',
    cancelCheckIn: 'Cancel check-in',
    cancelCheckInSuccess: 'Check-in cancelled successfully',
    cancelCheckInError: 'Error cancelling check-in',

    // Modify deck
    modifyDeck: 'Modify deck',
    modifyDeckSuccess: 'Deck updated successfully',
    modifyDeckError: 'Error updating deck',
  },

  // Deck selector
  deckSelector: {
    // Label
    deckLabel: 'Deck',
    deckRequired: 'Deck *',
    deckOptional: 'Deck (optional)',

    // Loading & Error states
    loadingDecks: 'Loading your decks...',
    errorLoadingDecks: 'Error loading decks',

    // No decks found
    noDeckFound: 'No compatible deck found',
    noDeckFoundHelp: 'You must create a {format} deck to participate in this tournament.',
    formatCore: 'CORE',
    formatCoreOrInfinity: 'CORE or INFINITY',
    formatUnrestricted: 'UNRESTRICTED',

    // Dropdown
    selectDeck: 'Select a deck',
    validDecks: 'Valid decks',
    invalidDecks: 'Invalid decks (not selectable)',

    // Deck info
    invalidDeckWarning: 'This deck is not valid for the tournament',
    coreOnlyHelp: 'Only valid CORE format decks can be selected',
    coreAndInfinityHelp: 'Valid CORE and INFINITY decks can be selected',
    unrestrictedHelp: 'All decks can be selected, no restrictions',
    deckModifiableUntilStart: 'You can modify your deck until the tournament starts.',
    noDeck: 'No deck',

    // Info notice
    deckCopyNotice: 'Please note:',
    deckCopyNoticeText: 'Upon registration, a copy of your deck will be created for the tournament. Future changes to your deck will not be taken into account.',
    deckReselectNotice: 'If you select the same deck, the current version will replace the one registered for the tournament.',
  },

  // Tournament history
  history: {
    noActions: 'No actions recorded yet',
    system: 'System',

    // Action types
    tournamentCreated: 'Tournament created',
    tournamentUpdated: 'Tournament updated',
    tournamentPublished: 'Registrations opened',
    tournamentStarted: 'Tournament started',
    tournamentStartCancelled: 'Tournament start cancelled',
    tournamentCompleted: 'Tournament completed',
    tournamentCancelled: 'Tournament cancelled',
    roundGenerated: 'Round {number} generated',
    roundPublished: 'Round {number} published',
    roundDeleted: 'Round {number} deleted ({count} match{plural})',
    timerStarted: 'Timer started - Round {number}',
    matchEdited: 'Match edited (Round {number})',
    resultReported: 'Result reported (Round {number}){players}',
    resultOverridden: 'Result overridden by judge (Round {number}){players}',
    playerDropped: 'DROP (R{number}) "{name}"',
    playerUndropped: 'UNDROP (R{number}) "{name}"',
    timeExtensionAdded: 'Time extension (+{minutes}min) - Round {number}{players}',

    // Player labels
    player1: 'Player 1',
    vs: 'vs',
    bye: 'BYE',

    // Result details
    type: 'Type',
    reason: 'Reason',
    totalExtension: 'Total',

    // Filters
    filter: 'Filter',
    filterByType: 'Filter by action type',
    selectAll: 'All',
    selectNone: 'None',
    noMatchingActions: 'No actions match the filters',
    filterLabels: {
      created: 'Created',
      updated: 'Updated',
      published: 'Published',
      started: 'Started',
      startCancelled: 'Start cancelled',
      roundGenerated: 'Round generated',
      roundPublished: 'Round published',
      roundDeleted: 'Round deleted',
      timerStarted: 'Timer started',
      matchEdited: 'Match edited',
      resultReported: 'Result reported',
      resultOverridden: 'Result overridden',
      playerDropped: 'Player dropped',
      playerUndropped: 'Player undropped',
      completed: 'Completed',
      cancelled: 'Cancelled',
      timeExtension: 'Time extension',
    },
  },

  // Tournament Guide
  tournamentGuide: {
    title: 'Tournament Organizer Guide',
    description: 'Learn how to create and manage a Lorcana tournament on LorcaHub',
    subtitle: 'Complete guide to successfully organize and run your Lorcana tournament',
    backToTournaments: 'Back to Tournaments',
    tableOfContents: 'Table of Contents',
    tipsLabel: 'Tips',

    sections: {
      introduction: 'Introduction',
      beforeStarting: 'Before You Start',
      creating: 'Creating a Tournament',
      during: 'During the Tournament',
      after: 'After the Tournament',
      glossary: 'Glossary',
      faq: 'Frequently Asked Questions',
    },

    introduction: {
      paragraphs: [
        'Welcome to the complete guide for organizing Lorcana tournaments on LorcaHub! This guide will walk you through every step of creating and managing a successful tournament.',
        'LorcaHub offers a comprehensive tournament management system with multiple formats: Swiss Rounds, Single Elimination, and Hybrid (Swiss + Top Cut). Our platform automates pairings, calculates standings according to official rules, and handles all technical aspects for you.',
        'Whether you\'re running a small local tournament or a major event, this guide will provide you with all the information needed to deliver the best possible experience for your players.',
      ],
    },

    beforeStarting: {
      items: [
        {
          title: 'Define the Format',
          description: 'Choose between CORE (regular set cards only) or INFINITY (all cards available). The format determines which cards players can use in their decks.',
        },
        {
          title: 'Determine the Structure',
          description: 'Swiss Rounds (all players play the same number of rounds), Single Elimination (bracket elimination), or Hybrid (Swiss rounds then Top Cut elimination).',
        },
        {
          title: 'Choose Match Format',
          description: 'Best of 1 (BO1) for quick tournaments, Best of 3 (BO3) for standard balance, or Best of 5 (BO5) for important final stages.',
        },
        {
          title: 'Plan Logistics',
          description: 'Book the venue, calculate estimated duration (50min per round in BO3), prepare prize announcements, and ensure you have necessary equipment.',
        },
        {
          title: 'Build Your Team (Staff)',
          description: 'For important tournaments, build a staff team: Admins (can manage the tournament like you), Head Judge (manages rulings and can view decklists), and Judges (assist the head judge). Ensure they know the official Lorcana rules.',
        },
      ],
    },

    creating: {
      steps: [
        {
          title: 'General Information',
          description: 'Enter basic tournament information: catchy name, game format (CORE/INFINITY), structure (Swiss/Elimination/Hybrid), and dates.',
          tips: [
            'Choose a descriptive name that includes format and date',
            'Add an attractive image for your tournament',
            'Select the correct timezone for online tournaments',
            'Dates cannot be modified once tournament is published',
          ],
        },
        {
          title: 'Tournament Configuration',
          description: 'Configure game settings: match format (BO1/BO3/BO5), number of rounds, round duration, and special rules.',
          tips: [
            'Use the Swiss recommendations table based on player count',
            'Plan 50-60 minutes per round in BO3',
            'For Hybrid tournaments, Top Cut format can differ from Swiss rounds',
            'Estimated duration displays automatically to help you',
          ],
        },
        {
          title: 'Location and Organization',
          description: 'Specify location (physical address or Discord link for online tournaments), organizer, and manage your staff team.',
          tips: [
            'For physical tournaments, use complete address',
            'For remote tournaments, provide Discord link',
            'Enter association/store name if applicable',
            'Add staff members: Admins, Head Judges, Judges',
            'Admins have the same rights as you on the tournament',
            'Head Judges can view decklists and manage incidents',
          ],
        },
        {
          title: 'Capacity and Participation',
          description: 'Set maximum number of players, entry fee, registration approval, and configure proxies.',
          tips: [
            'Limit players based on your available space',
            'Entry fee is optional and does not affect registration approval',
            'Enable "Require approval" if you want to manually validate each registration',
            'For proxies, you can forbid them, allow them for all chapters, or select specific chapters',
            'For example, allow proxies only for recent chapters that players might not have yet',
          ],
        },
        {
          title: 'Deck Registration and Check-in',
          description: 'Configure when and how players must register their deck, with or without a check-in phase.',
          tips: [
            'If check-in is DISABLED and deck is required: players select their deck during registration',
            'If check-in is ENABLED and deck is required: players can select/modify their deck at any time after registration, but must have it registered before check-in',
            'Check-in allows confirming player presence before the tournament starts',
            'Define the check-in window (e.g., 60 min before start until tournament launch)',
            'If check-in AND deck required: players who don\'t check-in will be automatically excluded at start',
            'Use "Decklist required (external)" for physical tournaments where decklist management is done on paper by admins',
          ],
        },
        {
          title: 'Hybrid Configuration (optional)',
          description: 'For Hybrid tournaments, configure Top Cut size (4, 8, 16 players) and elimination match format.',
          tips: [
            'Top Cut must be a power of 2 (4, 8, 16, etc.)',
            'BO5 formats are recommended for finals',
            'Third place match is optional but appreciated',
            'Maximum 50% of players can advance to Top Cut',
          ],
        },
        {
          title: 'Presentation and Visibility',
          description: 'Add detailed description, custom banner, stream link, and set tournament visibility.',
          tips: [
            'Upload a custom banner to give your tournament a visual identity',
            'You can crop the image after upload for optimal display',
            'Include prize information in the description',
            'Mention specific house rules if applicable',
            'Add stream link for major tournaments',
            'Public tournaments appear in the general list',
          ],
        },
        {
          title: 'Publication',
          description: 'Once all settings are configured, publish your tournament to allow registrations. Tournament remains in DRAFT mode until published.',
          tips: [
            'Check all settings before publishing',
            'Once published, some settings cannot be modified',
            'Players can register as soon as tournament is published',
            'You can modify registration deadline anytime',
          ],
        },
      ],
    },

    during: {
      tasks: [
        {
          title: 'Starting the Tournament',
          description: 'Once registrations are closed and check-in is done (if enabled), start the tournament from the administration page.',
          actions: [
            'If approval is required: manually validate pending participants',
            'If check-in is enabled: wait for the check-in period to end',
            'If check-in enabled AND deck required: players who haven\'t checked in will be automatically excluded',
            'Verify that all required players have checked in (if enabled with deck)',
            'Click "Start Tournament" to create the first round',
            'First round pairings are generated automatically',
          ],
        },
        {
          title: 'Round Management',
          description: 'Each round follows a cycle of publication, play, result entry, and moving to the next round.',
          actions: [
            'Publish the round so players see their pairings',
            'The round timer starts automatically if you defined a duration',
            'Players can report their results themselves',
            'You can override results as organizer',
            'Once all matches are complete, create the next round',
          ],
        },
        {
          title: 'Incident Management',
          description: 'Handle special situations: late players, intentional draws, infractions, etc.',
          actions: [
            'Use the incident system to document problems',
            'Game Loss and Match Loss can be assigned if necessary',
            'You can force a match result in case of dispute',
            'BYE is assigned automatically if odd number of players',
          ],
        },
        {
          title: 'Top Cut (Hybrid Tournaments)',
          description: 'After Swiss rounds, launch Top Cut to start the elimination phase.',
          actions: [
            'Check final Swiss standings',
            'Click "Start Top Cut" once rounds are complete',
            'Elimination bracket is generated automatically',
            'Elimination matches cannot end in a tie',
            'Third place match plays in parallel with finals',
          ],
        },
        {
          title: 'Communication',
          description: 'Maintain clear communication with players throughout the tournament.',
          actions: [
            'Clearly announce the start of each round',
            'Regularly indicate remaining time',
            'Remind important rules (proxies, deck changes, etc.)',
            'Be available to answer questions',
          ],
        },
      ],
    },

    after: {
      items: [
        'Finish the tournament from the administration page',
        'Final standings are calculated automatically',
        'For Hybrid tournaments, final standings reflect bracket results',
        'Players can view complete tournament history',
        'You can export results for your archives',
        'Thank your players and announce upcoming events',
        'Request feedback to improve your future tournaments',
      ],
    },

    glossary: {
      terms: [
        {
          term: 'Swiss Rounds',
          definition: 'Pairing system where each player faces an opponent with a similar score each round. All players play the same number of rounds, nobody is eliminated.',
        },
        {
          term: 'Single Elimination',
          definition: 'Tournament bracket format where losing one match eliminates the player. Quarterfinals → Semifinals → Finals.',
        },
        {
          term: 'Hybrid',
          definition: 'Combines Swiss rounds followed by a Top Cut in single elimination with the best players.',
        },
        {
          term: 'Top Cut',
          definition: 'Single elimination phase with the top X players after Swiss rounds (e.g., Top 8, Top 16).',
        },
        {
          term: 'BYE',
          definition: 'A player with a BYE doesn\'t play this round but automatically receives the win. Assigned when the number of players is odd.',
        },
        {
          term: 'Match Points',
          definition: 'Match points: 3 for a win, 1 for a draw, 0 for a loss.',
        },
        {
          term: 'OMW% (Opponent Match Win Percentage)',
          definition: 'Win percentage of your opponents\' matches. First tiebreaker in the Swiss system.',
        },
        {
          term: 'GW% (Game Win Percentage)',
          definition: 'Win percentage of games. Second tiebreaker.',
        },
        {
          term: 'OGW% (Opponent Game Win Percentage)',
          definition: 'Win percentage of your opponents\' games. Third tiebreaker.',
        },
        {
          term: 'Best of 1 (BO1)',
          definition: 'A single game decides the match. Quick but more random.',
        },
        {
          term: 'Best of 3 (BO3)',
          definition: 'First to win 2 games wins the match. Recommended standard format.',
        },
        {
          term: 'Best of 5 (BO5)',
          definition: 'First to win 3 games wins the match. Used for important final stages.',
        },
        {
          term: 'CORE',
          definition: 'Format using only cards from regular sets, excluding promotional and special cards.',
        },
        {
          term: 'INFINITY',
          definition: 'Format allowing all available Lorcana cards, including promos and special cards.',
        },
        {
          term: 'Proxies',
          definition: 'Printed replacement cards representing official cards. The organizer can forbid them, allow them for all chapters, or select specific chapters (e.g., allow proxies only for recent chapters).',
        },
        {
          term: 'Tournament Staff',
          definition: 'Team managing the tournament. Includes the creator (full rights), Admins (same rights as creator), Head Judges (manage rulings, view decklists), and Judges (assist the head judge).',
        },
        {
          term: 'Check-in',
          definition: 'Presence confirmation phase before the tournament starts. Players must confirm their participation during a defined period. If a deck is required, it must be registered before check-in (deck selection can be done at any time after registration). Players who don\'t check-in are automatically excluded at start.',
        },
        {
          term: 'Registration Approval',
          definition: 'Option allowing the organizer to manually validate each player registration. Independent of entry fee.',
        },
        {
          term: 'Drop',
          definition: 'A player who withdraws from the tournament. They remain in standings but aren\'t paired for subsequent rounds.',
        },
        {
          term: 'Incident',
          definition: 'Event requiring judge intervention: lateness, deck problem, unsportsmanlike behavior, etc.',
        },
        {
          term: 'Game Loss',
          definition: 'Penalty where the player automatically loses one game of the current match.',
        },
        {
          term: 'Match Loss',
          definition: 'Penalty where the player automatically loses the entire match.',
        },
        {
          term: 'Decklist Required (External)',
          definition: 'Tournament option where the decklist is mandatory but managed externally by admins (e.g., paper decklist in store). Players don\'t need to register anything on LorcaHub, and admins can add manual participants without accounts.',
        },
      ],
    },

    faq: {
      questions: [
        {
          question: 'How many Swiss rounds should I run for my tournament?',
          answer: 'Use the recommendations table in the creation form. General rule: 3 rounds for 8 players, 4 rounds for 16, 5 rounds for 32, etc. The goal is to ideally have one undefeated player at the end.',
        },
        {
          question: 'What happens if the number of players is odd?',
          answer: 'One player will automatically receive a BYE for that round. They don\'t play but receive an automatic win (3 points). The system avoids giving multiple BYEs to the same player as much as possible.',
        },
        {
          question: 'Can I modify tournament settings once published?',
          answer: 'Some settings can be modified (description, end date, number of rounds), but others are locked once the tournament is published (format, structure) to ensure fairness.',
        },
        {
          question: 'How do Swiss pairings work?',
          answer: 'Each round, players are paired with opponents who have similar scores. The system avoids pairing the same opponents twice and accounts for previous BYEs.',
        },
        {
          question: 'What if two players have the same final score?',
          answer: 'The system uses official tiebreakers in order: OMW% > GW% > OGW%. These statistics are calculated automatically.',
        },
        {
          question: 'How to handle a player who cheats?',
          answer: 'Use the incident system to document the problem. Depending on severity, you can give a warning, Game Loss, Match Loss, or disqualify the player. Disqualification removes the player from the tournament.',
        },
        {
          question: 'When should I launch Top Cut for a Hybrid tournament?',
          answer: 'Launch Top Cut once all Swiss rounds are complete and all results are confirmed. The "Start Top Cut" button appears on the administration page.',
        },
        {
          question: 'What is the difference between registration approval and entry fee?',
          answer: 'Registration approval is an independent setting that allows you to manually validate each registration. Entry fee is simply the tournament entrance price and does not affect approval. You can have a free tournament with approval required, or a paid tournament with automatic registration.',
        },
        {
          question: 'When do players need to register their deck?',
          answer: 'It depends on your configuration: If check-in is DISABLED and deck is required, players select their deck during registration. If check-in is ENABLED and deck is required, players can select and modify their deck at any time after registration, but must have it registered before they can check-in.',
        },
        {
          question: 'What is the check-in phase for?',
          answer: 'Check-in allows confirming player presence before the tournament starts. You define a time window (e.g., 60 minutes before start) during which players must confirm their participation. If a deck is required, it must be registered before check-in. Important: players who don\'t check-in are automatically excluded at start.',
        },
        {
          question: 'Can players modify their deck during the tournament?',
          answer: 'No, once the tournament has started, decks are locked. Players can modify their deck anytime before the tournament starts (if check-in is enabled, until the tournament starts, not just until check-in ends).',
        },
        {
          question: 'Can I cancel a tournament after starting it?',
          answer: 'Yes, but only an administrator can cancel an ongoing tournament. This restriction prevents accidental cancellations during an event.',
        },
        {
          question: 'How long does a typical round last?',
          answer: 'Plan 30-40 minutes for BO1, 50-60 minutes for BO3, and 80-100 minutes for BO5. Add time between rounds for pairings and breaks.',
        },
        {
          question: 'Can I add participants without a Discord account?',
          answer: 'Yes, if deck registration is not required, you can add participants manually from the admin page. This allows you to register players who don\'t have a Discord/LorcaHub account, such as children. If colors are required (but not the full deck), you can specify them when adding.',
        },
        {
          question: 'What is the difference between "Deck required" and "Decklist required"?',
          answer: '"Deck required" forces players to register their full deck on LorcaHub before the tournament starts. "Decklist required (external)" means the decklist is mandatory but managed outside of LorcaHub (e.g., paper decklist in store). With the external option, players have nothing to fill in on LorcaHub and admins can add manual participants without accounts.',
        },
      ],
    },

    cta: {
      title: 'Ready to create your tournament?',
      description: 'You now have all the information needed to organize a successful tournament. Get started!',
      button: 'Create a Tournament',
    },

    discord: {
      title: 'Need help or a demonstration?',
      description: 'Join our Discord server to ask questions, request a demonstration of the tournament system, or chat with the organizer community!',
      button: 'Join Discord',
    },
  },

  // Common translations
  // My Tournaments page
  myTournaments: {
    title: 'My Tournaments',
    description: 'View and manage your tournaments',
    createTournament: 'Create Tournament',
    createFirstTournament: 'Create your first tournament',
    filters: 'Filters',
    roleFilter: 'Role',
    statusFilter: 'Status',
    formatFilter: 'Format',
    allRoles: 'All',
    created: 'Created',
    organizer: 'Tournament Organizer',
    headJudge: 'Head Judge',
    participant: 'Participant',
    noTournaments: 'You have no tournaments yet',
    noTournamentsWithFilters: 'No tournaments match your filters',
    errorLoading: 'Error loading tournaments. Please try again.',
    view: 'View',
    manage: 'Manage',
    participantStatuses: {
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      withdrawn: 'Withdrawn',
      waitlisted: 'Waitlisted',
    },
  },

  // Export decks
  exportDecks: 'Export Decks',
  deckAvailable: 'deck available',
  decksAvailable: 'decks available',
  exportDecksTop: 'Top (optional)',
  exportDecksTopPlaceholder: 'All players',
  exportDecksTopHint: 'Leave empty to export all decks',
  exportDecksTournamentName: 'Tournament name (optional)',
  exportDecksTournamentNameHint: 'Will be displayed in each deck name',
  exportDecksNamePreview: 'Name format:',
  exportDecksNoDecks: 'No decks to export',
  exporting: 'Exporting...',
  exportDecksButton: 'Export',

  common: {
    loading: 'Loading...',
    error: 'Error',
    retry: 'Retry',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    view: 'View',
    back: 'Back',
    warning: 'Warning',
  },

  // Manual participants
  manualParticipants: {
    title: 'Add Manual Participants',
    description: 'For players without a Discord/LorcaHub account (e.g. children)',
    buttonText: 'Add Manually',
    pseudoPlaceholder: 'Player nickname',
    addAnother: 'Add another participant',
    removeParticipant: 'Remove',
    cancel: 'Cancel',
    add: 'Add',
    adding: 'Adding...',
    badge: 'Manual',
    successMessage: '{count} participant(s) added',
    errorNoParticipants: 'Please add at least one participant',
    errorDuplicatePseudo: 'Duplicate nicknames found',
    errorColorsRequired: 'Please select colors for all participants',
    errorPseudoExists: 'A participant with this nickname already exists',
    errorTournamentFull: 'The tournament is full',
    errorGeneric: 'An error occurred',
    bulkLabel: 'One nickname per line',
    bulkPlaceholder: 'Player1\nPlayer2\nPlayer3',
    participantCount: 'participant(s)',
    validate: 'Validate',
    checkingPseudos: 'Checking nicknames...',
    validationTitle: 'Participant Validation',
    validationDescription: 'Check matches with existing accounts',
    validationWarning: 'Some nicknames match existing users. Choose to link their account or create a manual participant.',
    originalPseudo: 'Entered nickname',
    userAlreadyInTournament: 'This user is already registered',
    pseudoAlreadyUsed: 'This nickname is already used',
    linkAccount: 'Link account',
    keepManual: 'Create manual',
    newPseudo: 'New nickname',
    pseudo: 'Nickname',
    colors: 'Colors',
    back: 'Back',
    errorUserAlreadyInTournament: 'This user is already registered in the tournament',
  },
};
