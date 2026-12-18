export const tournaments = {
  // Common statuses
  statuses: {
    draft: 'Brouillon',
    published: 'Inscriptions ouvertes',
    ongoing: 'En cours',
    completed: 'Terminé',
    cancelled: 'Annulé',
  },

  // Participant roles
  roles: {
    player: 'Joueur',
    judge: 'Arbitre',
    headJudge: 'Arbitre Principal',
    streamer: 'Streamer',
    admin: 'Admin',
  },

  // Staff manager
  staffManager: {
    title: 'Staff du tournoi',
    addStaff: 'Ajouter Staff',
    addStaffTitle: 'Ajouter un Membre du Staff',
    searchUser: 'Rechercher un Utilisateur',
    searchPlaceholder: 'Rechercher par nom d\'utilisateur...',
    selectRole: 'Sélectionner le Rôle',
    add: 'Ajouter',
    changeRole: 'Changer le rôle',
    remove: 'Supprimer',
    confirmRemove: 'Supprimer ce membre du staff ?',
    creator: 'Créateur',
    creatorRole: 'Créateur du Tournoi',
    noStaff: 'Aucun membre du staff',
    addStaffHint: 'Cliquez sur "Ajouter Staff" pour ajouter des admins ou des arbitres',
    addSuccess: 'Membre du staff ajouté avec succès',
    addError: 'Échec de l\'ajout du membre du staff',
    updateSuccess: 'Rôle mis à jour avec succès',
    updateError: 'Échec de la mise à jour du rôle',
    removeSuccess: 'Membre du staff supprimé',
    removeError: 'Échec de la suppression du membre du staff',
  },

  // Participant statuses
  participantStatuses: {
    approved: 'Approuvé',
    registered: 'Inscrits',
    pending: 'En attente d\'approbation',
    waitlisted: 'Liste d\'attente',
    rejected: 'Rejeté',
    withdrawn: 'Retiré',
    dropped: 'Abandonné',
    droppedAfterRound: 'Abandonné après la ronde {round}',
    active: 'Actif',
  },

  // Match results
  matchResults: {
    win: 'Victoire',
    draw: 'Égalité',
    bye: 'Bye',
    forfeit: 'Forfait',
  },

  // Tournament list page
  list: {
    title: 'Tournois',
    description: 'Découvrez et participez aux tournois Lorcana',
    searchPlaceholder: 'Rechercher un tournoi...',
    clearSearch: 'Effacer la recherche',
    locationPlaceholder: 'Filtrer par localité...',
    clearLocation: 'Effacer le filtre de localité',
    allFormats: 'Tous les formats',
    allTypes: 'Tous les types',
    physical: 'Sur place',
    remote: 'À distance',
    proxiesAll: 'Proxies (tous)',
    proxiesAllowed: 'Proxies autorisés',
    proxiesForbidden: 'Proxies interdits',
    createTournament: '+ Créer un tournoi',
    createTournamentShort: 'Créer',
    organizerGuide: 'Guide Organisateur',
    organizerGuideShort: 'Guide',
    players: 'joueurs',
    entryFee: 'PAF',
    organizedBy: 'Organisé par',
    noTournaments: 'Aucun tournoi disponible',
    beFirstToCreate: 'Soyez le premier à créer un tournoi !',
    loginToCreate: 'Connectez-vous pour créer un tournoi',
    errorLoading: 'Erreur lors du chargement des tournois',
  },

  // Tournament detail page
  detail: {
    backToTournaments: '← Retour aux tournois',
    tournamentNotFound: 'Tournoi non trouvé',
    share: 'Partager',
    manageTournament: 'Gérer le tournoi',
    register: 'S\'inscrire',
    withdraw: 'Se retirer',
    drop: 'Abandonner le tournoi',

    // Waiting for tournament start
    waitingForStartTitle: 'En attente du démarrage',
    waitingForStartMatch: 'Dès que le tournoi démarre, votre match s\'affichera ici automatiquement',
    waitingForStartSound: 'Un son retentira pour vous prévenir qu\'un nouveau match est disponible',
    waitingForStartNoRefresh: 'Pas besoin de rafraîchir la page, les mises à jour sont en temps réel',
    testSound: 'Tester le son',
    soundPermissionHint: 'Comment activer les notifications sonores ?',
    soundPermissionInstructions: 'Pour activer les sons : cliquez sur l\'icône 🔒 dans la barre d\'adresse → Autorisations du site → Son → Autoriser',
    soundEnabled: 'Son activé ! Vous serez notifié au démarrage du tournoi.',
    soundBlocked: 'Les sons sont bloqués par votre navigateur. Cliquez à nouveau ou autorisez les sons dans les paramètres du site.',
    soundNotificationsTitle: 'Notifications sonores',
    soundNewMatch: 'Nouveau match disponible',
    soundTimerStarted: 'Timer de ronde lancé',
    soundTimerEnded: 'Temps écoulé',
    soundTimer10min: '10 minutes restantes',

    // Match chat
    chat: {
      title: 'Chat avec l\'adversaire',
      placeholder: 'Tapez un message...',
      noMessages: 'Aucun message. Dites bonjour !',
      send: 'Envoyer',
    },

    // Section headers
    essentialInfo: 'Informations essentielles',
    schedule: 'Calendrier',
    configuration: 'Configuration',
    locationAccess: 'Lieu & Accès',
    rulesAndFees: 'Règles & Frais',
    deckRegistration: 'Enregistrement deck',
    required: 'Requis',
    optional: 'Optionnel',
    notRequired: 'Non requis',
    decklistExternal: 'Decklist obligatoire (externe)',
    swissRoundsCount: 'Rondes suisse',
    eliminationRoundsCount: 'Rondes élimination',

    // Draft warning
    draftWarning: 'Ce tournoi est actuellement en brouillon et n\'est pas visible publiquement. Ouvrez les inscriptions pour que les joueurs puissent s\'inscrire.',

    // Tabs
    infoTab: 'Informations',
    roundsTab: 'Rondes',
    standingsTab: 'Classement',
    bracketTab: 'Bracket',
    statsTab: 'Stats',

    stats: {
      title: 'Statistiques de couleurs',
      totalPlayers: 'Participants',
      monoColor: 'Mono-couleur',
      biColor: 'Bi-couleur',
      triColor: 'Tri-couleur',
      fourPlusColor: '4+ couleurs',
      colorPresence: 'Présence des couleurs',
      colorCombinations: 'Combinaisons de couleurs',
      players: 'joueurs',
      player: 'joueur',
      noColorData: 'Aucune donnée de couleur disponible.',
    },

    // My participation section
    myParticipation: 'Ma participation',
    registeredForTournament: 'Vous êtes inscrit à ce tournoi',
    pendingApprovalMessage: 'Votre inscription est en attente d\'approbation',
    waitlistedForTournament: 'Vous êtes en liste d\'attente pour ce tournoi',
    checkInRequired: 'Check-in requis',
    checkInWindow: 'Fenêtre de check-in',
    checkInCompleted: 'Check-in effectué',
    checkInNotYetOpen: 'Check-in pas encore ouvert',
    checkInClosed: 'Check-in fermé',
    deckRequired: 'Deck requis',
    deckRegistered: 'Deck enregistré',
    deckNotSelected: 'Non sélectionné',
    selectDuringCheckIn: 'Sélection lors du check-in',
    selectDeck: 'Sélectionner un deck',
    viewMyDeck: 'Voir mon deck',
    modifyDeck: 'Modifier le deck',
    deckHidden: 'Deck masqué',
    showDeckInfo: 'Afficher le deck',
    hideDeckInfo: 'Masquer le deck',
    // Colors (for requireColors tournaments)
    colorsRequired: 'Couleurs requises',
    colorsRegistered: 'Couleurs enregistrées',
    colorsNotSelected: 'Non sélectionnées',
    selectColors: 'Sélectionner les couleurs',
    modifyColors: 'Modifier les couleurs',
    colorsHidden: 'Couleurs masquées',
    showColors: 'Afficher les couleurs',
    hideColors: 'Masquer les couleurs',
    colorsUpdated: 'Couleurs mises à jour',
    colorsUpdateError: 'Erreur lors de la mise à jour des couleurs',
    currentMatch: 'Match en cours',
    currentMatchRound: 'Match en cours - Round {round}',
    round: 'Round',
    table: 'Table',
    vs: 'VS',
    you: 'Vous',
    opponent: 'Adversaire',
    lore: 'Lore',
    inProgress: 'En cours',
    reportResult: 'Reporter le résultat',
    callJudge: 'Appeler un juge',
    resetLore: 'Réinitialiser le Lore',
    confirmResetLore: 'Êtes-vous sûr de vouloir réinitialiser votre compteur de lore à 0 ?',
    contestResult: 'Contester le résultat',
    completedMatch: 'Match terminé',
    winner: 'Vainqueur',
    victoryPossible: 'Victoire possible ! Reportez votre résultat en bas de page.',
    updatedByOpponent: 'Mis à jour par l\'adversaire',
    byeMatchTitle: 'BYE - Victoire automatique',
    byeMatchMessage: 'Vous avez un BYE pour ce tour. Vous gagnez automatiquement et passez au tour suivant. Veuillez attendre le prochain match.',
    roundCompletedTitle: 'Ronde terminée',
    roundCompletedMessage: 'La ronde est terminée. Veuillez attendre que l\'organisateur lance la prochaine ronde.',
    lastRoundCompletedMessage: 'La dernière ronde est terminée. Veuillez attendre que l\'organisateur termine le tournoi.',
    tournamentFinishedTitle: 'Tournoi terminé',
    tournamentFinishedMessage: 'Votre tournoi est terminé. Merci d\'avoir participé !',
    eliminatedTitle: 'Vous avez été éliminé',
    eliminatedMessage: 'Votre tournoi est terminé. Merci d\'avoir participé !',
    registeredDeck: 'Deck inscrit',
    tournamentProgress: 'Progression du tournoi',
    ranking: 'Classement',
    matchPoints: 'Points de match',
    matches: 'Matchs',
    games: 'Games',
    wl: 'V-D',
    wld: 'V-D-N',
    roundsCount: 'rondes',
    swissOnly: 'Rondes suisses',
    swissRounds: 'Rondes suisses',
    singleElimination: 'Élimination directe',
    hybrid: 'Suisse + Playoffs',
    active: 'Actif',
    droppedAfterRound: 'Abandonné après la ronde {round}',
    dropped: 'Abandonné',
    dropTournament: 'Abandonner le tournoi',
    dropDescription: 'Vous ne souhaitez plus participer au tournoi ? Vous pouvez vous retirer.',
    dropButton: 'Abandonner',
    error: 'Erreur',
    unknownError: 'Erreur inconnue',

    // Elimination rounds
    eliminationRounds: {
      FINALS: 'Finale',
      SEMIFINALS: 'Demi-finales',
      QUARTERFINALS: 'Quarts de finale',
      ROUND_OF_16: '8èmes de finale',
      THIRD_PLACE: 'Match pour la 3ème place',
    },

    // Tournament standings
    tournamentStandings: 'Classement du tournoi',
    noPublishedRounds: 'Aucune ronde publiée pour le moment.',
    standingsHidden: 'L\'organisateur a masqué le classement jusqu\'à la fin du tournoi.',
    standingsHiddenStaffNotice: 'Classement masqué : seul le staff le voit jusqu\'à la fin du tournoi.',
    standingsBetweenRoundsNotice: 'Le classement est mis à jour à la fin de chaque ronde.',

    // Tournament information
    startDate: 'Date de début',
    endDate: 'Date de fin',
    checkInPeriod: 'Période de Check-in',
    startsIn: 'Commence dans',
    checkInOpensIn: 'Check-in dans',
    format: 'Format',
    type: 'Type',
    typePhysical: 'Sur place',
    typeRemote: 'À distance',
    matchFormat: 'Format des matchs',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',
    structure: 'Structure du tournoi',
    topCutPlayers: 'joueurs',
    rounds: 'Nombre de rondes',
    roundsFlexible: 'Peut être moins selon le nombre de participants',
    roundDuration: 'Durée d\'une ronde',
    minutes: 'minutes',
    topCutDuration: 'Playoff',
    participants: 'Participants',
    spots: 'places',
    spot: 'place',
    waitlist: 'en liste d\'attente',
    remaining: 'restantes',
    remainingSingular: 'restante',
    proxies: 'Proxies',
    allowed: 'Autorisés',
    forbidden: 'Interdits',
    allowedForChapters: 'Autorisés pour',
    allChapters: 'tous les chapitres',
    entryFee: 'PAF',
    free: 'Gratuit',
    location: 'Lieu',
    streamUrl: 'Stream',
    watchStream: 'Regarder le stream',
    locationTitle: 'Localisation',
    description: 'Description',

    // Staff section
    creator: 'Créateur',
    organizer: 'Organisateur',
    createdBy: 'Créé par',
    tournamentOrganizer: 'Organisateur du Tournoi',
    organizationManager: 'Responsable de l\'organisation et de la logistique du tournoi',
    headJudge: 'Arbitre Principal',
    chiefJudge: 'Arbitre en chef du tournoi, responsable de l\'application des règles',

    // Participants section
    participantsList: 'Participants',
    pendingApproval: 'En attente d\'approbation',
    waitlistedStatus: 'Liste d\'attente',
    droppedStatus: 'Abandon',

    // Messages
    withdrawnSuccess: 'Vous vous êtes retiré du tournoi',
    withdrawnError: 'Erreur lors du retrait',
    droppedSuccess: 'Vous avez abandonné le tournoi',
    droppedError: 'Erreur lors de l\'abandon',
    incidentReported: 'Incident signalé à l\'arbitre',

    // Share modal
    shareTitle: 'Partager le tournoi',
    linkLabel: 'Lien du tournoi',
    copyButton: 'Copier',
    copied: 'Copié',
    shareOnSocial: 'Partager sur les réseaux',
    nativeShare: 'Partager',
    shareMessage: 'Rejoignez-moi au tournoi {name} sur LorcaHub !',
    linkCopied: 'Lien copié dans le presse-papier !',
    linkCopyError: 'Erreur lors de la copie du lien',
    discordCopyMessage: 'Lien copié ! Collez-le dans Discord',
    qrCodeLabel: 'QR Code',
    qrCodeDescription: 'Scannez ce QR code pour accéder directement au tournoi',
    qrCodeEnlarge: 'Cliquez pour agrandir',
    copyQrCode: 'Copier le QR code',
    qrCodeCopied: 'QR code copié dans le presse-papier !',
    qrCodeDownloaded: 'QR code téléchargé !',
    downloadImage: 'Télécharger l\'image',
    copyImage: 'Copier l\'image',
    imageCopied: 'Image copiée !',
    generatingImage: 'Génération...',
    imageLabel: 'Image du tournoi',
    close: 'Fermer',
    teamShareInfoCompleted: 'Pour partager les résultats des membres de votre équipe, rendez-vous dans l\'onglet Classement > Teams.',
    teamShareInfoPending: 'Le partage du classement des joueurs d\'une équipe sera disponible une fois le tournoi terminé.',

    // Dialogs
    withdrawTitle: 'Se retirer du tournoi',
    withdrawMessage: 'Êtes-vous sûr de vouloir vous retirer du tournoi ?',
    withdrawConfirm: 'Se retirer',
    withdrawCancel: 'Annuler',
    dropTitle: 'Abandonner le tournoi',
    dropMessage: 'Êtes-vous sûr de vouloir abandonner ce tournoi ? Cette action est irréversible. Tous vos matchs en attente seront déclarés forfaits et vous resterez dans le classement mais serez marqué comme ayant abandonné.',
    dropConfirm: 'Abandonner',
    dropCancel: 'Annuler',
  },

  // Tournament create/edit page
  form: {
    // Titles
    createTitle: 'Créer un tournoi',
    editTitle: 'Modifier le tournoi',
    modifyTitle: 'Modifier - {name}',
    backToTournaments: '← Retour aux tournois',
    backToAdmin: '← Retour à l\'administration',
    needHelp: 'Besoin d\'aide pour créer votre tournoi ?',
    consultGuide: 'Consultez notre guide complet',

    // Sections
    generalInfo: 'Informations générales',
    settings: 'Paramètres',
    tournamentConfiguration: 'Configuration du tournoi',
    locationOrganization: 'Lieu & Organisation',
    matchSettings: 'Paramètres de match',
    gameRules: 'Règles du jeu',
    playerCapacity: 'Capacité de joueurs',
    staffInfo: 'Après la création du tournoi, vous pourrez ajouter des administrateurs et des arbitres depuis la page d\'édition.',
    locationTitle: 'Lieu',
    organizationTitle: 'Organisation',

    // Fields
    name: 'Nom du tournoi',
    nameRequired: 'Nom du tournoi *',
    namePlaceholder: 'Tournoi Lorcana du dimanche',
    nameValidation: 'Le nom du tournoi est requis',

    format: 'Format',
    formatRequired: 'Format *',
    formatCannotChange: 'Le format ne peut pas être modifié une fois le tournoi publié',

    type: 'Type',
    typeRequired: 'Type *',
    physical: 'Sur place',
    remote: 'À distance',

    matchFormat: 'Format de match',
    matchFormatRequired: 'Format de match *',
    matchFormatCannotChange: 'Le format de match ne peut pas être modifié une fois le tournoi publié',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    startDate: 'Date de début',
    startDateRequired: 'Date de début *',
    startDateValidation: 'La date de début est requise',
    startDatePastValidation: 'La date de début ne peut pas être dans le passé',
    startDateCannotChange: 'La date ne peut pas être modifiée pour un tournoi en cours ou terminé',

    endDate: 'Date de fin',
    endDateValidation: 'La date de fin ne peut pas être avant la date de début',

    location: 'Adresse du lieu',
    locationPlaceholder: 'Adresse complète ou nom de la boutique',
    discordLink: 'Lien Discord',
    discordPlaceholder: 'https://discord.gg/...',

    organizedBy: 'Organisé par',
    organizedByPlaceholder: 'Nom de l\'association, entreprise, etc.',
    organizedByHelp: 'Si renseigné, ce nom remplacera votre pseudo comme nom d\'organisateur',

    organizer: 'Organisateur du tournoi',
    organizerPlaceholder: 'Rechercher un utilisateur...',
    organizerHelp: 'Utilisateur qui aura les droits d\'organisateur sur le tournoi',

    headJudge: 'Arbitre principal',
    headJudgeHelp: 'Arbitre principal qui aura des droits étendus pour gérer les rondes et les incidents',

    permissionsInfo: 'Un tableau détaillé des permissions est disponible dans le',
    permissionsGuideLink: 'guide des tournois',

    description: 'Description',
    descriptionPlaceholder: 'Description du tournoi (optionnelle)...',

    structure: 'Structure du tournoi',
    structureRequired: 'Structure du tournoi *',
    structureSwiss: 'Rondes suisses',
    structureSingleElimination: 'Élimination directe',
    structureHybrid: 'Hybride (Suisse + Top Cut)',
    structureSwissHelp: 'Tous les joueurs s\'affrontent en plusieurs rondes. Les appariements sont calculés selon le système suisse.',
    structureSingleEliminationHelp: 'Élimination directe : perdez une fois et vous êtes éliminé. Idéal pour les tournois courts.',
    structureHybridHelp: 'Commencez par des rondes suisses, puis lancez un tableau d\'élimination Top Cut avec les meilleurs joueurs.',
    structureCannotChange: 'Impossible de modifier la structure après la publication du tournoi',
    topCutSize: 'Taille du Top Cut',
    topCutSizeRequired: 'Taille du Top Cut *',
    topCutSizePlaceholder: 'Sélectionner la taille du Top Cut',
    topCutSizeHelp: 'Nombre de joueurs qui accéderont au tableau d\'élimination après les rondes suisses (doit être une puissance de 2)',
    topCutMatchFormat: 'Format de match du Top Cut',
    topCutMatchFormatPlaceholder: 'Même format que le format principal si non spécifié',
    topCutMatchFormatHelp: 'Format de match pour le tableau d\'élimination. Si non spécifié, utilise le même format que les rondes suisses.',
    topCutRoundDuration: 'Durée des rondes Playoff',
    topCutRoundDurationHelp: 'Durée des rondes en minutes pour le Top Cut (par défaut : même que les rondes suisses)',
    thirdPlaceMatch: 'Match pour la 3ème place',
    thirdPlaceMatchHelp: 'Inclure un match entre les perdants des demi-finales pour déterminer la 3ème place',
    isInterTeam: 'Tournoi Inter-Équipes',
    isInterTeamHelp: 'Évite les matchs entre coéquipiers et affiche le classement par équipe',

    maxPlayers: 'Nombre maximum de joueurs',
    maxPlayersRequired: 'Nombre maximum de joueurs *',
    maxPlayersValidation: 'Le nombre de joueurs doit être au moins 2',

    entryFee: 'PAF (€)',
    entryFeePlaceholder: '0',
    entryFeeHelp: 'Prix d\'entrée en euros (optionnel)',

    requireApproval: 'Approbation requise',
    requireApprovalHelp: 'Si activé, les inscriptions des joueurs devront être approuvées manuellement',
    requireApprovalCannotChange: 'Ce paramètre ne peut plus être modifié une fois le tournoi publié.',

    numberOfRounds: 'Nombre de rondes',
    numberOfRoundsPlaceholder: 'Laisser vide pour utiliser la recommandation',
    numberOfRoundsHelp: 'Si non renseigné, le nombre de rondes sera calculé automatiquement selon les recommandations du système Swiss',
    numberOfSwissRounds: 'Nombre de rondes suisses',
    numberOfSwissRoundsHelp: 'Nombre de rondes suisses avant le Top Cut (calculé automatiquement si non défini)',
    swissRecommendations: '📊 Recommandations système suisse :',
    swissTable: {
      players: 'Joueurs',
      rounds: 'Rondes',
    },

    roundDuration: 'Durée d\'une ronde en minutes',
    roundDurationPlaceholder: '50',
    roundDurationHelp: 'Si renseigné, un décompte apparaîtra en haut de page pendant le tournoi',

    estimatedDuration: 'Durée estimée',
    estimatedDurationHelp: 'Temps total approximatif basé sur le nombre de rondes, le format de match et la durée des rondes. La durée réelle peut varier.',

    // Deck/Colors requirement
    deckRequirement: 'Exigence de deck',
    requireNothing: 'Aucune exigence',
    requireNothingHelp: 'Les joueurs peuvent s\'inscrire sans deck ni couleurs',
    requireColors: 'Couleurs obligatoires',
    requireColorsHelp: 'Les joueurs doivent indiquer les couleurs de leur deck sans révéler la liste complète',
    requireDecklist: 'Decklist obligatoire (gestion externe)',
    requireDecklistHelp: 'La gestion de la decklist est déléguée aux admins du tournoi (ex: decklist papier en boutique). Les joueurs n\'ont rien à renseigner sur LorcaHub lors de l\'inscription. Contrairement à "Deck obligatoire", les admins peuvent ajouter des participants manuellement (sans compte LorcaHub).',
    requireDeck: 'Deck obligatoire',
    requireDeckHelp: 'Les joueurs devront enregistrer leur deck complet lors de leur inscription ou du check-in',
    requireDeckCannotChange: 'Ce paramètre ne peut être modifié qu\'avant la publication du tournoi',

    // Check-in settings
    checkInSettings: 'Paramètres de Check-in',
    checkInEnabled: 'Activer le Check-in des joueurs',
    checkInEnabledHelp: 'Si activé, les joueurs inscrits doivent faire leur check-in avant le début du tournoi pour confirmer leur présence',
    checkInStartMinutes: 'Ouverture du check-in (minutes avant le début)',
    checkInStartMinutesHelp: 'Combien de minutes avant le début du tournoi la fenêtre de check-in s\'ouvre',
    checkInEndMinutes: 'Fermeture du check-in (minutes avant le début)',
    checkInEndMinutesHelp: 'Combien de minutes avant le début du tournoi la fenêtre de check-in se ferme (0 = jusqu\'au démarrage)',

    timezone: 'Fuseau horaire',
    timezoneRequired: 'Fuseau horaire *',
    timezoneWarning: '⚠️ Les dates du tournoi seront interprétées dans ce fuseau horaire',

    // Banner upload
    banner: {
      label: 'Bannière du tournoi',
      upload: 'Charger une bannière',
      change: 'Changer la bannière',
      delete: 'Supprimer',
      noBanner: 'Aucune bannière',
      help: 'Max 2Mo • PNG, JPG, WEBP • Min 600x200px • Ratio 3:1',
      errorSize: 'Le fichier doit faire moins de 2Mo',
      errorType: 'Type de fichier invalide. Seuls JPEG, PNG et WEBP sont autorisés.',
      errorDimensions: 'Les dimensions de l\'image doivent être d\'au moins 600x200px',
    },

    streamUrl: 'Lien du stream',
    streamUrlPlaceholder: 'https://twitch.tv/...',

    proxiesAllowed: 'Proxies autorisées',
    proxyChaptersLabel: 'Chapitres autorisés en proxy',
    proxyChaptersHelp: 'Sélectionnez les chapitres pour lesquels les proxies sont autorisées. Si aucun n\'est sélectionné, les proxies sont autorisées pour tous les chapitres.',
    proxyAllChapters: 'Tous les chapitres',
    proxyChaptersSelected: 'chapitres sélectionnés',

    isPublic: 'Tournoi public',
    isPublicHelp: 'Le tournoi sera visible par tous dans la liste des tournois du site (une fois les inscriptions ouvertes)',

    // Buttons
    cancel: 'Annuler',
    create: 'Créer le tournoi',
    creating: 'Création...',
    save: 'Enregistrer les modifications',
    saving: 'Enregistrement...',

    // Messages
    createSuccess: 'Tournoi créé avec succès',
    createError: 'Erreur lors de la création du tournoi',
    dailyLimitReached: 'Limite quotidienne de création de tournois atteinte',
    updateSuccess: 'Tournoi modifié avec succès',
    updateError: 'Erreur lors de la modification du tournoi',
    noPermission: 'Vous n\'avez pas la permission de modifier ce tournoi',
    notFound: 'Tournoi non trouvé',
    dangerZone: 'Zone de danger',
    cancelTournamentWarning: 'Cette action est irréversible. Tous les participants seront notifiés.',
  },

  // Admin tournaments list page
  adminList: {
    title: 'Tournois',
    subtitle: 'Gérer les tournois de la plateforme',
    backToDashboard: 'Retour au tableau de bord',

    // Filters
    search: 'Recherche',
    searchPlaceholder: 'Nom du tournoi...',
    status: 'Statut',
    allStatuses: 'Tous',
    format: 'Format',
    allFormats: 'Tous',
    type: 'Type',
    allTypes: 'Tous',
    physical: 'Physique',
    remote: 'Distance',

    // Table
    showing: 'Affichage de {count} sur {total} tournois',
    name: 'Nom',
    creator: 'Créateur',
    startDate: 'Début',
    statusCol: 'Statut',
    formatCol: 'Format',
    typeCol: 'Type',
    participants: 'Participants',
    actions: 'Actions',
    by: 'Par',
    view: 'Voir',
    edit: 'Modifier',
    manage: 'Gérer',

    // Messages
    loading: 'Chargement...',
    error: 'Une erreur est survenue lors du chargement des tournois',
    retry: 'Réessayer',
    noTournaments: 'Aucun tournoi trouvé',
  },

  // Registration modal
  registration: {
    title: 'Inscription au tournoi',
    fullWarning: 'Attention : Le tournoi est complet. Vous serez ajouté à la liste d\'attente.',

    // Role selection
    role: 'Rôle',
    roleRequired: 'Rôle *',
    roleFullWarning: 'Tournoi complet : Toutes les places joueurs sont occupées. Vous serez ajouté à la liste d\'attente.',
    roleHeadJudgeWarning: 'Arbitre principal : Vous êtes déjà arbitre principal de ce tournoi.',
    player: 'Joueur',
    full: '(Complet)',
    alreadyHeadJudge: '(Arbitre principal)',

    // Stream URL
    streamUrl: 'URL du stream',
    streamUrlRequired: 'URL du stream *',
    streamUrlPlaceholder: 'https://twitch.tv/votre-chaine',
    streamUrlHelp: 'URL de votre chaîne Twitch, YouTube, ou autre plateforme de streaming',

    // Notes
    notes: 'Notes',
    notesOptional: 'Notes (optionnel)',
    notesPlaceholder: 'Informations complémentaires...',
    notesHelp: 'Informations complémentaires pour l\'organisateur (transport, hébergement, etc.)',

    // Buttons
    cancel: 'Annuler',
    register: 'S\'inscrire',
    registering: 'Inscription...',

    // Messages
    success: 'Inscription réussie !',
    error: 'Erreur lors de l\'inscription',
    deckRequired: 'Veuillez sélectionner un deck',
    streamUrlValidation: 'Veuillez renseigner l\'URL de votre stream',
  },

  // Rounds view component
  rounds: {
    loading: 'Chargement des rondes...',
    title: 'Rondes',
    swissRoundsTab: 'Rondes Suisses',
    playoffsTab: 'Playoffs',
    listView: 'Liste',
    bracketView: 'Arbre',
    roundsCreated: '{count} ronde(s) créée(s)',
    noRounds: 'Aucune ronde créée',
    updatedAgo: 'Mis à jour il y a {seconds}s',
    finishTournament: 'Terminer le tournoi',
    startTopCut: 'Lancer le Top Cut',
    generateNext: 'Générer la prochaine ronde',
    generateNextShort: 'Ronde',
    noRoundsYet: 'Aucune ronde n\'a encore été générée',
    clickToGenerate: 'Cliquez sur "Générer la prochaine ronde" pour commencer',
    noMatchingPlayers: 'Aucun match trouvé pour cette recherche',

    // Round card
    round: 'Ronde {number}',
    matchesCompletedWithPercent: '{completed}/{total} matchs terminés ({percent}%)',
    ongoing: 'En cours',
    completed: 'Terminée',
    draft: 'Brouillon',
    finals: 'Finale',
    semifinals: 'Demi-finales',
    quarterfinals: 'Quarts de finale',
    roundOf16: 'Huitièmes de finale',
    roundOf32: 'Seizièmes de finale',
    roundOf64: 'Trente-deuxièmes de finale',
    thirdPlace: 'Match pour la 3ème place',
    eliminationRound: 'Élimination',
    publish: 'Publier',
    delete: 'Supprimer',
    deleteTooltip: 'Supprimer cette ronde',
    notPublishedWarning: 'Cette ronde n\'est pas encore publiée. Les joueurs ne peuvent pas la voir. Vous pouvez encore modifier les matchs.',

    // Messages
    generateSuccess: 'Nouvelle ronde générée avec succès',
    generateError: 'Erreur lors de la génération de la ronde',
    publishSuccess: 'Ronde publiée avec succès',
    publishError: 'Erreur lors de la publication de la ronde',
    deleteSuccess: 'Ronde supprimée avec succès',
    deleteError: 'Erreur lors de la suppression de la ronde',
    finishSuccess: 'Tournoi terminé avec succès',
    finishError: 'Erreur lors de la fin du tournoi',
    startTopCutSuccess: 'Top Cut lancé avec succès',
    startTopCutError: 'Erreur lors du lancement du Top Cut',

    // Dialogs
    generateTitle: 'Générer une nouvelle ronde',
    generateMessage: 'Êtes-vous sûr de vouloir générer la prochaine ronde ? Les pairages seront automatiquement calculés selon le système suisse.',
    generateConfirm: 'Générer',
    generateCancel: 'Annuler',

    publishTitle: 'Publier la ronde',
    publishMessage: 'Êtes-vous sûr de vouloir publier cette ronde ? Une fois publiée, vous ne pourrez plus modifier les pairages et les joueurs pourront voir leurs matchs.',
    publishConfirm: 'Publier',
    publishCancel: 'Annuler',

    deleteTitle: 'Supprimer la ronde',
    deleteMessage: 'Êtes-vous sûr de vouloir supprimer cette ronde ? Tous les matchs de cette ronde seront également supprimés. Cette action est irréversible.',
    deleteConfirm: 'Supprimer',
    deleteCancel: 'Annuler',
    deletePublishedTitle: 'Supprimer une ronde publiée',
    deletePublishedMessage: 'ATTENTION : Cette ronde est déjà publiée et visible par les joueurs. La supprimer peut perturber le déroulement du tournoi. Tous les résultats et le classement seront recalculés. Cette action est irréversible.',
    deletePublishedConfirmLabel: 'Tapez SUPPRIMER pour confirmer :',
    deletePublishedTooltip: 'Supprimer cette ronde publiée (action dangereuse)',

    finishTitle: 'Terminer le tournoi',
    finishMessage: 'Êtes-vous sûr de vouloir terminer ce tournoi ? Toutes les rondes sont terminées et le classement final sera figé. Cette action est irréversible.',
    finishConfirm: 'Terminer le tournoi',
    finishCancel: 'Annuler',

    startTopCutTitle: 'Lancer le Top Cut',
    startTopCutMessage: 'Êtes-vous sûr de vouloir lancer la phase de Top {topCutSize} ? Les {topCutSize} meilleurs joueurs avanceront dans le tableau d\'élimination directe. Cette action ne peut pas être annulée.',
    startTopCutConfirm: 'Lancer le Top Cut',
    startTopCutCancel: 'Annuler',
    cancelTopCut: 'Annuler le Top Cut',
    cancelTopCutTitle: 'Annuler le Top Cut',
    cancelTopCutMessage: 'Toutes les rondes du Top Cut (appariements et résultats déjà saisis) seront supprimées. Vous pourrez ensuite corriger les rondes suisses et relancer le Top Cut.',
    cancelTopCutConfirm: 'Annuler le Top Cut',
    cancelTopCutSuccess: 'Top Cut annulé',
    cancelTopCutError: 'Erreur lors de l\'annulation du Top Cut',

    // Filter
    showOnlyUnfinished: 'Non terminés uniquement',
    allMatchesCompleted: 'Tous les matchs de cette ronde sont terminés',
    disableFilterToSee: 'Désactivez le filtre pour voir les matchs',
    showAllMatches: 'Afficher tous les matchs',

    // Timer
    startTimer: 'Lancer le timer',
    timerStarted: 'Timer lancé',
    timerNotStarted: 'Timer non lancé',
    timerStartError: 'Erreur lors du lancement du timer',
    startTimerTitle: 'Lancer le Timer',
    startTimerMessage: 'Lancer le timer pour cette ronde ? Tous les participants seront notifiés par un son.',
    startTimerConfirm: 'Lancer le Timer',
    startTimerCancel: 'Annuler',
    addMinutes: 'Ajouter 5 minutes',
    removeMinutes: 'Retirer 5 minutes',
    timerAdjusted: 'Timer ajusté : {minutes} min',
    timerAdjustment: 'Ajustement du timer',

    // Tournament completed modal
    completedModalTitle: 'Tournoi terminé !',
    completedModalMessage: 'Merci d\'avoir organisé votre tournoi sur LorcaHub ! Nous espérons que tout s\'est bien passé.',
    completedModalFeedback: 'Des questions ou des remarques ? Rejoignez-nous sur Discord !',
    joinDiscord: 'Rejoindre le Discord',
    viewTournament: 'Voir le tournoi',
  },

  // Matches table component
  matches: {
    noMatches: 'Aucun match pour cette ronde',

    // Warnings
    pairingErrorTitle: 'Erreur de pairage détectée',
    pairingErrorMessage: 'Un ou plusieurs joueurs apparaissent dans plusieurs matchs de cette ronde. Ceci ne devrait pas arriver. Les joueurs concernés sont mis en évidence ci-dessous.',
    missingPlayersTitle: 'Joueurs sans match dans cette ronde',
    missingPlayersMessage: '{count} joueur(s) approuvé(s) n\'a/ont pas de match assigné dans cette ronde :',

    // Table headers
    table: 'Table',
    match: 'Match',
    player1: 'Joueur 1',
    vs: 'VS',
    player2: 'Joueur 2',
    result: 'Résultat',
    status: 'Statut',
    actions: 'Actions',

    // Match statuses
    completed: 'Terminé',
    inProgress: 'En cours',
    pending: 'En attente',

    // Result types
    bye: 'Bye',
    draw: 'Égalité',
    forfeit: 'Forfait',

    // Deleted user
    deletedUser: '[Utilisateur supprimé]',

    // Actions
    editMatch: 'Modifier le match',
    viewIncidents: 'Voir les incidents',
    callJudge: 'Appeler un arbitre',
    reportResult: 'Reporter le résultat',
    reportResultButton: 'Résultat',
    overrideResult: 'Modifier le résultat',
    overrideResultButton: 'Modifier',

    // Edit match modal
    tableNumber: 'Numéro de table',
    selectPlayer: '-- Sélectionner un joueur --',
    byeOption: '-- Bye (aucun adversaire) --',
    player: 'Joueur',
    warning: 'Attention',
    editWarning: 'Les matchs ne peuvent être modifiés qu\'avant la publication de la ronde.',
    edit: 'Modifier',
    editing: 'Modification...',
    editSuccess: 'Match modifié avec succès',
    editError: 'Erreur lors de la modification du match',
    selectPlayer1: 'Veuillez sélectionner le joueur 1',
    playersMustBeDifferent: 'Les deux joueurs doivent être différents',
    viewDecklistButton: 'Voir la decklist',

    // Time extension
    addTimeExtension: 'Ajouter du temps',
    timeExtensionGranted: 'Extension de {minutes} minutes accordée',
    timeExtensionError: 'Erreur lors de l\'ajout de temps',
    invalidTimeExtension: 'Veuillez sélectionner une extension valide (1-60 minutes)',
    currentExtension: 'Extension actuelle',
    selectTimeExtension: 'Sélectionner le temps à ajouter',
    customTimeExtension: 'Ou entrer un nombre de minutes (1-60)',
    cancel: 'Annuler',
    adding: 'Ajout...',
    addTime: 'Ajouter du temps',
  },

  // Result modal component
  result: {
    title: 'Reporter le résultat',
    editTitle: 'Modifier le résultat',
    tableNumber: 'Table {number}',
    currentResult: 'Résultat actuel : {result}',
    reportedBy: 'Reporté par : {name}',
    judgeEditWarning: 'En tant qu\'arbitre/organisateur, vous pouvez corriger le résultat reporté par les joueurs.',

    // Match format
    matchFormat: 'Format du match',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Game selection
    selectWinner: 'Sélectionnez le gagnant de chaque partie',
    currentScore: 'Score actuel : {p1}-{p2}-{draws}',
    game: 'Partie {number}',
    draw: 'Égalité',

    // Forfeit
    orDeclareForfeit: 'ou déclarer un forfait',
    declareForfeit: 'Déclarer un forfait',
    forfeitHelp: 'Un joueur ne s\'est pas présenté ou a abandonné ? Sélectionnez le gagnant par forfait.',
    forfeit: 'Forfait',

    // Edit reason
    editReason: 'Raison de la modification',
    editReasonRequired: 'Raison de la modification *',
    editReasonPlaceholder: 'Ex: Erreur de saisie, réclamation du joueur...',

    // Buttons
    cancel: 'Annuler',
    submit: 'Enregistrer le résultat',
    update: 'Modifier le résultat',
    submitting: 'Enregistrement...',

    // Messages
    success: 'Résultat enregistré avec succès',
    error: 'Erreur lors de l\'enregistrement du résultat',
    updateSuccess: 'Résultat modifié avec succès',
    updateError: 'Erreur lors de la modification du résultat',
    reasonRequired: 'Veuillez indiquer la raison de la modification',
    invalidResult: 'Résultat invalide. Veuillez vérifier les sélections.',

    // Result types
    bye: 'Bye',
    drawResult: 'Égalité',
    forfeitResult: 'Forfait',
  },

  // Standings table component
  standings: {
    noStandings: 'Aucun classement disponible',
    afterFirstMatch: 'Le classement apparaîtra après le premier match',

    // Tabs (for Hybrid tournaments)
    roundsStandingsTab: 'Classement des rondes',
    roundsStandingsTabShort: 'Rondes',
    playoffStandingsTab: 'Classement Playoff',
    playoffStandingsTabShort: 'Playoff',
    finalStandingsTab: 'Classement final',
    finalStandingsTabShort: 'Final',
    remainingStandings: 'Suite du classement',
    individualStandingsTab: 'Classement individuel',
    individualStandingsTabShort: 'Joueurs',

    // Headers
    rank: 'Rang',
    player: 'Joueur',
    points: 'Points',
    record: 'V-D-N',
    recordSE: 'V-D',
    gamesRecord: 'Games',
    omw: 'OMW%',
    gw: 'GW%',
    ogw: 'OGW%',
    status: 'Statut',

    // Tooltips
    omwTooltip: 'Opponent Match Win Percentage',
    gwTooltip: 'Game Win Percentage',
    ogwTooltip: 'Opponent Game Win Percentage',
    tiebreaker1: '(Tie-breaker 1)',
    tiebreaker2: '(Tie-breaker 2)',
    tiebreaker3: '(Tie-breaker 3)',

    // Status
    active: 'Actif',
    dropped: 'Abandonné',

    // Legend
    legend: 'Légende des tie-breakers :',
    omwDescription: 'Pourcentage de victoires de vos adversaires (minimum 33.33% par adversaire)',
    gwDescription: 'Pourcentage de games gagnées (minimum 33.33%)',
    ogwDescription: 'Pourcentage de games gagnées par vos adversaires',
    tiebreakOrder: 'En cas d\'égalité de points, le classement est déterminé par OMW%, puis GW%, puis OGW%',
  },

  // Team standings (for inter-team tournaments)
  teamStandings: {
    team: 'Équipe',
    members: 'Participants',
    avgPlacement: 'Placement moyen',
    avgPoints: 'Points moyens',
    noTeams: 'Aucune équipe avec 2+ membres participants',
    tab: 'Classement équipes',
    tabShort: 'Équipes',
    podiumTitle: 'Podium des équipes',
    minParticipantsNote: 'Seules les équipes avec au moins 2 participants au tournoi sont affichées.',
    ourResults: 'Nos résultats',
  },

  // Match incidents component
  incidents: {
    callJudge: 'Appeler un arbitre',
    matchIncidents: 'Incidents du match',
    match: 'Match',
    player1: 'Joueur 1',
    player2: 'Joueur 2',
    reportedIncidents: 'Incidents signalés ({count})',
    resolveAll: 'Résoudre tout',
    noUnresolvedIncidents: 'Aucun incident non résolu pour ce match',
    describeIssue: 'Décrivez le problème rencontré',
    placeholder: 'Ex: Mon adversaire a joué une carte interdite, il y a un désaccord sur les règles, etc.',
    characterCount: '{current}/500 caractères',
    noteLabel: 'Note',
    noteText: 'Votre signalement sera visible par les arbitres et organisateurs. Un arbitre vous contactera rapidement pour résoudre le problème.',
    sending: 'Envoi...',
    reportIncident: 'Signaler l\'incident',
    mustBePlayer: 'Vous devez être un joueur de ce match pour signaler un incident',
    resolveTitle: 'Résoudre les incidents',
    resolveMessage: 'Êtes-vous sûr de vouloir résoudre tous les incidents de ce match ? Cette action marquera tous les incidents comme résolus.',
    resolveConfirm: 'Résoudre',
    createSuccess: 'Incident signalé avec succès. Un arbitre sera informé.',
    createError: 'Erreur lors du signalement',
    resolveSuccess: 'Incident(s) résolu(s) avec succès',
    resolveError: 'Erreur lors de la résolution',
  },

  // Podium component
  podium: {
    title: 'Podium',
    points: '{points} pts',
  },

  // Bracket component
  bracket: {
    noEliminationYet: 'Aucune ronde d\'élimination pour le moment',
    eliminationBracket: 'Tableau d\'élimination',
    bye: 'Bye',
    forfeit: 'Forfait',
    draw: 'Égalité',
    notStartedYet: 'Le bracket sera disponible une fois la première ronde lancée',
    waitForOrganizer: 'Veuillez attendre que l\'organisateur lance la première ronde d\'élimination.',
  },

  // Tournament admin page
  admin: {
    // Page metadata
    pageTitle: 'Administration du tournoi',
    backToTournament: '← Retour au tournoi',

    // Tabs
    participantsTab: 'Participants',
    roundsTab: 'Rondes',
    bracketTab: 'Bracket',
    staffTab: 'Staff',
    historyTab: 'Historique',
    permissionsTab: 'Permissions',
    settingsTab: 'Paramètres & Actions',

    // Settings
    publicDecklists: 'Decklists publiques',
    publicDecklistsDescription: 'Rendre les decklists visibles par tous les participants pendant le tournoi',
    publicColors: 'Couleurs publiques',
    publicColorsDescription: 'Rendre les couleurs des decks visibles par tous les participants pendant le tournoi',
    publicStandings: 'Classement visible',
    publicStandingsDescription: 'Afficher le classement aux joueurs et aux spectateurs pendant le tournoi. Le staff le voit toujours, et il est révélé à tous une fois le tournoi terminé.',
    liveStandings: 'Classement en direct',
    liveStandingsDescription: 'Mettre à jour le classement après chaque match. Si désactivé, il n\'est mis à jour qu\'une fois tous les matchs de la ronde terminés. Cela vaut aussi pour le staff.',
    tools: 'Outils',
    quickOptions: 'Options rapides',
    publicTournament: 'Tournoi public',
    publicTournamentDescription: 'Le tournoi sera visible par tout le monde dans la liste des tournois du site',
    broadcastMessageTitle: 'Message de diffusion',

    // Actions
    actions: 'Actions',
    view: 'Voir',
    edit: 'Modifier',
    duplicate: 'Dupliquer',
    publish: 'Ouvrir les inscriptions',
    start: 'Démarrer',
    cancelStart: 'Annuler le démarrage',
    startTopCut: 'Démarrer le Top Cut',
    cancel: 'Annuler',
    judgeViewMode: 'Mode visualisation (Arbitre)',

    // Recalculate standings
    recalculateStandings: 'Recalculer classement',
    recalculateStandingsTooltip: 'Forcer le recalcul du classement',
    standingsRecalculated: 'Classement recalculé avec succès',
    recalculateError: 'Erreur lors du recalcul du classement',

    // Broadcast message
    broadcastMessage: 'Message de diffusion',
    broadcastMessageButton: 'Message de diffusion',
    broadcastMessageDescription: 'Ce message sera visible par tous les participants',
    broadcastMessagePlaceholder: 'Exemple: Fin du tournoi pour ce soir, reprise demain à 20h',
    broadcastMessageUpdated: 'Message de diffusion mis à jour',
    broadcastMessageError: 'Erreur lors de la mise à jour du message',
    characters: 'caractères',
    clearMessage: 'Effacer le message',
    save: 'Enregistrer',
    saving: 'Enregistrement...',

    // Staff section
    tournamentOrganizerTitle: 'Organisateur du Tournoi',
    you: '(vous)',
    organizerResponsibilities: 'Responsable de l\'organisation',
    headJudgeTitle: 'Arbitre Principal',
    headJudgeResponsibilities: 'Arbitre en chef du tournoi',
    judgesTitle: 'Arbitres',

    // Participants section
    decklistVisibility: 'Visibilité des decklists',
    decklistVisibilityHelp: 'L\'arbitre principal et les arbitres approuvés peuvent consulter les decklists des joueurs inscrits au tournoi.',
    refreshDecklists: 'Rafraîchir les listes',
    searchParticipants: 'Rechercher un participant...',
    filterAll: 'Tous',
    filterPending: 'En attente',
    filterWaitlisted: 'Liste d\'attente',
    filterNotCheckedIn: 'Non check-in',
    filterNoDeck: 'Sans deck',
    filterNoColors: 'Sans couleurs',
    refreshHistory: 'Rafraîchir l\'historique',
    droppedAfterRound: 'Abandonné',
    registeredOn: 'Inscrit le',
    note: 'Note : ',
    staffNote: 'Staff : ',
    staffNotesButton: 'Notes staff',
    staffNotesTitle: 'Notes du staff',
    staffNotesDescription: 'Cette note est visible par tout le staff du tournoi',
    staffNotesPlaceholder: 'Ajouter une note sur ce participant...',
    staffNotesUpdated: 'Notes du staff mises à jour',
    staffNotesError: 'Erreur lors de la mise à jour',
    staffNotesClear: 'Effacer la note',
    filterHasNote: 'Avec note',
    filterHasStaffNote: 'Avec note staff',
    viewDecklist: 'Voir la decklist',
    dropFromTournament: 'Retirer du tournoi (Drop)',
    cancelDrop: 'Annuler le drop',
    recentDropsTitle: 'Joueurs ayant abandonné cette ronde',
    recentDropsDescription: 'Ces joueurs peuvent être réintégrés au tournoi.',
    approve: 'Approuver',
    reject: 'Rejeter',
    waitlist: 'Mettre en liste d\'attente',
    remove: 'Supprimer',
    noParticipants: 'Aucun participant pour le moment',

    // Toast messages - Success
    participantApproved: 'Participant approuvé',
    participantRejected: 'Participant rejeté',
    participantWaitlisted: 'Joueur mis en liste d\'attente',
    participantRemoved: 'Participant retiré',
    playerDropped: 'Joueur retiré du tournoi',
    playerUndropped: 'Le drop du joueur a été annulé',
    tournamentStarted: 'Tournoi démarré',
    tournamentCancelled: 'Tournoi annulé',
    tournamentPublished: 'Inscriptions ouvertes',
    topCutStarted: 'Top Cut démarré avec succès',

    // Toast messages - Errors
    noAccess: 'Vous n\'avez pas accès à cette page',
    approvalError: 'Erreur lors de l\'approbation',
    rejectionError: 'Erreur lors du rejet',
    waitlistError: 'Erreur lors de la mise en liste d\'attente',
    removalError: 'Erreur lors du retrait',
    dropError: 'Erreur lors du retrait',
    undropError: 'Erreur lors de l\'annulation du drop',
    startError: 'Erreur lors du démarrage',
    cancelStartError: 'Erreur lors de l\'annulation du démarrage',
    cannotCancelStartWithRounds: 'Impossible d\'annuler le démarrage : des rondes ont déjà été générées',
    cancelError: 'Erreur lors de l\'annulation',
    publishError: 'Erreur lors de l\'ouverture des inscriptions',
    topCutStartError: 'Erreur lors du démarrage du Top Cut',
    updateError: 'Erreur lors de la mise à jour',
    noApprovedPlayers: 'Aucun joueur approuvé pour démarrer le tournoi',
    minimumTwoPlayers: 'Minimum 2 joueurs approuvés requis',
    tournamentNotFound: 'Tournoi non trouvé',

    // Dialogs
    publishDialog: {
      title: 'Ouvrir les inscriptions',
      message: 'Êtes-vous sûr de vouloir ouvrir les inscriptions ? Les joueurs pourront s\'inscrire au tournoi.',
      confirm: 'Ouvrir les inscriptions',
      cancel: 'Annuler',
    },
    startDialog: {
      title: 'Démarrer le tournoi',
      message: 'Êtes-vous sûr de vouloir démarrer le tournoi ? Les inscriptions seront fermées et vous ne pourrez plus les modifier.',
      confirm: 'Démarrer',
      cancel: 'Annuler',
    },
    startWithExclusionsDialog: {
      title: 'Joueurs non check-in',
      message: 'Les joueurs suivants n\'ont pas fait leur check-in et seront exclus du tournoi :',
      confirm: 'Démarrer quand même',
      cancel: 'Annuler',
    },
    cancelStartDialog: {
      title: 'Annuler le démarrage',
      message: 'Êtes-vous sûr de vouloir annuler le démarrage du tournoi ? Le tournoi redeviendra publié et les inscriptions seront à nouveau ouvertes.',
      confirm: 'Annuler le démarrage',
      cancel: 'Retour',
    },
    cancelDialog: {
      title: 'Annuler le tournoi',
      message: 'Êtes-vous sûr de vouloir annuler le tournoi ? Cette action est irréversible.',
      confirm: 'Oui, annuler',
      cancel: 'Non, garder',
    },
    approveDialog: {
      title: 'Approuver le participant',
      message: 'Êtes-vous sûr de vouloir approuver ce participant ?',
      confirm: 'Approuver',
      cancel: 'Annuler',
      overwriteStreamUrl: 'Écraser le lien du stream du tournoi avec celui du streamer',
    },
    rejectDialog: {
      title: 'Rejeter le participant',
      message: 'Êtes-vous sûr de vouloir rejeter ce participant ?',
      confirm: 'Rejeter',
      cancel: 'Annuler',
    },
    removeDialog: {
      title: 'Retirer le participant',
      message: 'Êtes-vous sûr de vouloir retirer ce participant ?',
      confirm: 'Retirer',
      cancel: 'Annuler',
    },
    dropDialog: {
      title: 'Retirer du tournoi (Drop)',
      message: 'Êtes-vous sûr de vouloir retirer ce joueur du tournoi ? Cette action est irréversible. Tous ses matchs en attente seront déclarés forfaits et le joueur restera dans le classement mais sera marqué comme ayant abandonné.',
      confirm: 'Abandonner',
      cancel: 'Annuler',
    },
    topCutDialog: {
      title: 'Démarrer le Top Cut',
      message: 'Toutes les rondes suisses sont terminées. Voulez-vous démarrer le tableau d\'élimination avec les {size} meilleurs joueurs du classement ?',
      confirm: 'Démarrer le Top Cut',
      cancel: 'Annuler',
    },

    // Permissions table
    permissionsTitle: 'Tableau des permissions',
    permissionsNote: 'Note :',
    permissionsNoteText: 'Les permissions indiquées ci-dessus sont basées sur l\'analyse du code actuel. Les juges ont un accès en lecture seule à la page admin du tournoi.',
    permissionsTable: {
      action: 'Action',
      creatorAdmin: 'Créateur / Admin',
      headJudge: 'Juge en chef',
      judge: 'Juge',
      // Simplified permissions
      fullManagement: 'Gestion complète (modifier, publier, démarrer, annuler, supprimer, gérer staff et participants)',
      roundsAndMatches: 'Gérer les rondes et modifier les matchs',
      publishDecklistsAndTimer: 'Publier les decklists, lancer le timer',
      resultsAndOverride: 'Saisir et modifier les résultats',
      reportResultsOnly: 'Saisir les résultats (sans modifier)',
      timeExtension: 'Ajouter une extension de temps',
      viewDecklistsDuringTournament: 'Voir les decklists (pendant le tournoi)',
      viewAdminPage: 'Accéder à la page admin, historique, classement',
      // Legacy keys kept for compatibility
      tournamentManagement: 'Gestion du tournoi',
      createTournament: 'Créer un tournoi',
      editTournament: 'Modifier le tournoi',
      deleteTournament: 'Supprimer le tournoi',
      publishTournament: 'Ouvrir les inscriptions',
      startTournament: 'Démarrer le tournoi',
      cancelTournamentDraft: 'Annuler le tournoi (Brouillon/Publié)',
      cancelTournamentOngoing: 'Annuler le tournoi (En cours)',
      cancelStart: 'Annuler le démarrage',
      editPublishStart: 'Modifier, publier, démarrer, annuler le tournoi',
      publishDecklists: 'Publier les decklists',
      manageStaff: 'Gérer le staff (ajouter/retirer)',
      participantManagement: 'Gestion des participants',
      manageParticipants: 'Approuver, refuser, retirer, drop, check-in',
      approveParticipant: 'Approuver un participant',
      rejectParticipant: 'Refuser un participant',
      waitlistParticipant: 'Mettre en liste d\'attente',
      removeParticipant: 'Retirer un participant',
      dropPlayer: 'Drop un joueur',
      manualCheckIn: 'Check-in manuel (si deck non requis)',
      cancelCheckIn: 'Annuler un check-in',
      roundManagement: 'Gestion des rondes',
      manageRounds: 'Générer, publier, supprimer les rondes, modifier les matchs',
      generateRounds: 'Générer les rondes',
      publishRounds: 'Publier les rondes',
      deleteRounds: 'Supprimer les rondes',
      editMatches: 'Modifier les matchs',
      startTimer: 'Lancer le timer',
      addTimeExtension: 'Ajouter une extension de temps',
      resultReporting: 'Saisie des résultats',
      reportResults: 'Saisir les résultats',
      overrideResults: 'Modifier les résultats terminés',
      consultation: 'Consultation',
      viewDecklists: 'Voir les decklists',
      viewDecklistsCompleted: 'Voir les decklists (tournoi terminé)',
      viewHistory: 'Voir l\'historique',
      viewStandings: 'Voir le classement',
      viewAll: 'Historique, classement, decklists (après tournoi), page admin',
    },
  },

  // Result modal
  resultModal: {
    // Titles
    reportResult: 'Reporter le résultat',
    editResult: 'Modifier le résultat',
    table: 'Table',

    // Current result section
    currentResult: 'Résultat actuel:',
    winner: 'Gagnant',
    reportedBy: 'Reporté par:',

    // Override section
    overrideCheckbox: 'Modifier le résultat existant',
    overrideHelp: 'En tant qu\'arbitre/organisateur, vous pouvez corriger le résultat reporté',
    overrideReasonLabel: 'Raison de la modification',
    overrideReasonRequired: 'Raison de la modification *',
    overrideReasonPlaceholder: 'Ex: Erreur de saisie, réclamation du joueur...',

    // Format section
    matchFormat: 'Format du match',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Elimination warning
    eliminationWarning: 'Match d\'élimination',
    eliminationWarningMessage: 'Ce match ne peut pas se terminer par une égalité. Une partie peut être nulle, mais le match doit avoir un gagnant.',

    // Game selection
    selectWinner: 'Sélectionnez le gagnant de chaque partie',
    currentScore: 'Score actuel: {score}',
    game: 'Partie {number}',
    draw: 'Égalité',
    you: '(vous)',

    // Forfeit section
    orDeclare: 'ou déclarer un forfait',
    declareForfeit: 'Déclarer un forfait',
    forfeitHelp: 'Un joueur ne s\'est pas présenté ou a abandonné ? Cliquez sur son nom pour déclarer sa défaite par forfait.',
    forfeit: 'Forfait',

    // Actions
    cancel: 'Annuler',
    submit: 'Reporter le résultat',
    submitEdit: 'Modifier le résultat',
    submitting: 'Enregistrement...',

    // Toast messages
    successReport: 'Résultat enregistré avec succès',
    successEdit: 'Résultat modifié avec succès',
    errorReport: 'Erreur lors de l\'enregistrement du résultat',
    errorEdit: 'Erreur lors de la modification du résultat',
    errorReasonRequired: 'Veuillez indiquer la raison de la modification',
    errorInvalidResult: 'Résultat invalide. Veuillez vérifier les sélections.',

    // Validation messages
    validation: {
      tooManyGames: 'Trop de parties jouées',
      winsExceedRequired: '{wins} victoires suffisent',
      noDrawAfterWin: 'Résultat incorrect',
      onlyOneDrawAllowed: 'Une seule égalité possible par match',
      matchIncomplete: 'Match incomplet - timer non expiré',
      noDrawInElimination: 'Pas de draw en ronde éliminatoire',
      availableWhenExpired: 'Ce résultat sera disponible quand le timer sera expiré',
      timerExpired: 'Timer expiré - tous les résultats sont disponibles',
      timerRunning: 'Timer en cours - certains résultats nécessitent que le timer soit expiré',
    },
  },

  // Registration modal
  registrationModal: {
    // Title
    title: 'Inscription au tournoi',

    // Warnings
    waitlistWarning: 'Le tournoi est complet. Vous serez ajouté à la liste d\'attente.',
    waitlistWarningStrong: 'Attention :',
    fullWarning: 'Toutes les places joueurs (incluant la liste d\'attente) sont occupées. Vous pouvez vous inscrire en tant qu\'arbitre ou streamer.',
    fullWarningStrong: 'Tournoi complet :',
    headJudgeWarning: 'Vous êtes déjà arbitre principal de ce tournoi. Vous ne pouvez pas vous inscrire en tant qu\'arbitre.',
    headJudgeWarningStrong: 'Arbitre principal :',

    // Role section
    roleLabel: 'Rôle',
    roleRequired: 'Rôle *',
    playerRole: 'Joueur',
    playerDescription: 'Participer au tournoi en tant que joueur',
    judgeRole: 'Arbitre',
    judgeDescription: 'Arbitrer les parties du tournoi',
    streamerRole: 'Streamer',
    streamerDescription: 'Streamer le tournoi',
    fullBadge: '(Complet)',
    headJudgeBadge: '(Arbitre principal)',

    // Stream URL section
    streamUrlLabel: 'URL du stream',
    streamUrlRequired: 'URL du stream *',
    streamUrlPlaceholder: 'https://twitch.tv/votre-chaine',
    streamUrlHelp: 'URL de votre chaîne Twitch, YouTube ou autre plateforme de streaming',

    // Notes section
    notesLabel: 'Notes',
    notesPlaceholder: 'Informations complémentaires...',
    notesHelp: 'Informations complémentaires pour l\'organisateur (disponibilité, préférences, etc.).',
    notesDeckWarning: 'Ne mettez pas votre deck list ici.',

    // Actions
    cancel: 'Annuler',
    register: 'S\'inscrire',
    registering: 'Inscription...',

    // Colors section (when requireColors is enabled)
    colorsLabel: 'Couleurs de votre deck',
    colorsHelp: 'Sélectionnez 1 ou 2 couleurs correspondant à votre deck',
    selectedColors: 'Couleurs sélectionnées',
    colorsAtCheckInTitle: 'Couleurs requises au check-in',
    colorsAtCheckInMessage: 'Vous devrez sélectionner vos couleurs lors du check-in avant le tournoi. Vous pouvez les sélectionner maintenant ou lors du check-in.',

    // Toast messages
    successRegister: 'Inscription réussie !',
    errorRegister: 'Erreur lors de l\'inscription',
    errorDeckRequired: 'Veuillez sélectionner un deck',
    errorColorsRequired: 'Veuillez sélectionner au moins une couleur',
    errorStreamUrlRequired: 'Veuillez renseigner l\'URL de votre stream',

    // Important reminder
    importantLabel: 'Important :',
    rulesReminder: 'En vous inscrivant, vous vous engagez à respecter les règles du tournoi. Veuillez lire attentivement la description complète du tournoi avant de valider votre inscription.',

    // Check-in info (when registering outside check-in period)
    deckAtCheckInTitle: 'Deck requis au check-in',
    deckAtCheckInMessage: 'L\'enregistrement de votre deck est obligatoire pour pouvoir check-in. Vous pouvez le sélectionner et le modifier à tout moment après votre inscription.',
    deckModifiableUntilStart: 'Vous pouvez modifier votre deck jusqu\'au début du tournoi.',
  },

  // Check-in
  checkIn: {
    // Modal
    title: 'Check-in',
    confirmPresenceTitle: 'Confirmez votre présence',
    confirmPresenceMessage: 'Vous êtes sur le point de confirmer votre participation au tournoi.',
    deckRequiredTitle: 'Deck requis',
    deckRequiredMessage: 'Vous devez sélectionner votre deck pour ce tournoi. Une fois le check-in effectué, vous ne pourrez plus le modifier.',
    deckRequiredBeforeCheckIn: 'Vous devez sélectionner un deck avant de pouvoir effectuer le check-in. Fermez cette fenêtre et utilisez le bouton "Sélectionner un deck" dans la section "Ma participation".',
    colorsRequiredTitle: 'Couleurs requises',
    colorsRequiredBeforeCheckIn: 'Vous devez sélectionner vos couleurs avant de pouvoir effectuer le check-in. Fermez cette fenêtre et utilisez le bouton "Sélectionner les couleurs" dans la section "Ma participation".',

    // Buttons
    checkInButton: 'Check-in',
    checkingIn: 'Check-in en cours...',

    // Status
    checkedIn: 'Checked-in',
    notCheckedIn: 'Non checked-in',

    // Toast messages
    successCheckIn: 'Check-in réussi !',
    errorCheckIn: 'Erreur lors du check-in',

    // Admin
    manualCheckIn: 'Check-in manuel',
    adminCheckInSuccess: 'Participant checked-in avec succès',
    adminCheckInError: 'Erreur lors du check-in manuel',
    cancelCheckIn: 'Annuler le check-in',
    cancelCheckInSuccess: 'Check-in annulé avec succès',
    cancelCheckInError: 'Erreur lors de l\'annulation du check-in',

    // Modify deck
    modifyDeck: 'Modifier le deck',
    modifyDeckSuccess: 'Deck mis à jour avec succès',
    modifyDeckError: 'Erreur lors de la mise à jour du deck',
  },

  // Deck selector
  deckSelector: {
    // Label
    deckLabel: 'Deck',
    deckRequired: 'Deck *',
    deckOptional: 'Deck (optionnel)',

    // Loading & Error states
    loadingDecks: 'Chargement de vos decks...',
    errorLoadingDecks: 'Erreur lors du chargement des decks',

    // No decks found
    noDeckFound: 'Aucun deck compatible trouvé',
    noDeckFoundHelp: 'Vous devez créer un deck au format {format} pour participer à ce tournoi.',
    formatCore: 'CORE',
    formatCoreOrInfinity: 'CORE ou INFINITY',
    formatUnrestricted: 'UNRESTRICTED',

    // Dropdown
    selectDeck: 'Sélectionnez un deck',
    validDecks: 'Decks valides',
    invalidDecks: 'Decks non valides (non sélectionnables)',

    // Deck info
    invalidDeckWarning: 'Ce deck n\'est pas valide pour le tournoi',
    coreOnlyHelp: 'Seuls les decks valides au format CORE peuvent être sélectionnés',
    coreAndInfinityHelp: 'Les decks CORE et INFINITY valides peuvent être sélectionnés',
    unrestrictedHelp: 'Tous les decks peuvent être sélectionnés, aucune restriction',
    deckModifiableUntilStart: 'Vous pouvez modifier votre deck jusqu\'au début du tournoi.',
    noDeck: 'Aucun deck',

    // Info notice
    deckCopyNotice: 'À savoir :',
    deckCopyNoticeText: 'Lors de l\'enregistrement de votre deck, une copie sera créée pour le tournoi. Les modifications futures de votre deck ne seront pas prises en compte.',
    deckReselectNotice: 'Si vous sélectionnez le même deck, la version actuelle remplacera celle enregistrée pour le tournoi.',
  },

  // Tournament history
  history: {
    noActions: 'Aucune action enregistrée pour le moment',
    system: 'Système',

    // Action types
    tournamentCreated: 'Tournoi créé',
    tournamentUpdated: 'Tournoi modifié',
    tournamentPublished: 'Inscriptions ouvertes',
    tournamentStarted: 'Tournoi démarré',
    tournamentStartCancelled: 'Démarrage du tournoi annulé',
    tournamentCompleted: 'Tournoi terminé',
    tournamentCancelled: 'Tournoi annulé',
    roundGenerated: 'Ronde {number} générée',
    roundPublished: 'Ronde {number} publiée',
    roundDeleted: 'Ronde {number} supprimée ({count} match{plural})',
    timerStarted: 'Timer lancé - Ronde {number}',
    matchEdited: 'Match modifié (Ronde {number})',
    resultReported: 'Résultat reporté (Ronde {number}){players}',
    resultOverridden: 'Résultat modifié par arbitre (Ronde {number}){players}',
    playerDropped: 'DROP (R{number}) "{name}"',
    playerUndropped: 'UNDROP (R{number}) "{name}"',
    timeExtensionAdded: 'Extension de temps (+{minutes}min) - Ronde {number}{players}',

    // Player labels
    player1: 'Joueur 1',
    vs: 'vs',
    bye: 'BYE',

    // Result details
    type: 'Type',
    reason: 'Raison',
    totalExtension: 'Total',

    // Filters
    filter: 'Filtrer',
    filterByType: 'Filtrer par type d\'action',
    selectAll: 'Tout',
    selectNone: 'Aucun',
    noMatchingActions: 'Aucune action ne correspond aux filtres',
    filterLabels: {
      created: 'Créé',
      updated: 'Modifié',
      published: 'Publié',
      started: 'Démarré',
      startCancelled: 'Démarrage annulé',
      roundGenerated: 'Ronde générée',
      roundPublished: 'Ronde publiée',
      roundDeleted: 'Ronde supprimée',
      timerStarted: 'Timer lancé',
      matchEdited: 'Match modifié',
      resultReported: 'Résultat reporté',
      resultOverridden: 'Résultat modifié',
      playerDropped: 'Joueur retiré',
      playerUndropped: 'Joueur réintégré',
      completed: 'Terminé',
      cancelled: 'Annulé',
      timeExtension: 'Extension de temps',
    },
  },

  // Tournament Guide
  tournamentGuide: {
    title: 'Guide de l\'organisateur de tournoi',
    description: 'Apprenez à créer et gérer un tournoi Lorcana sur LorcaHub',
    subtitle: 'Guide complet pour organiser et gérer votre tournoi Lorcana avec succès',
    backToTournaments: 'Retour aux tournois',
    tableOfContents: 'Sommaire',
    tipsLabel: 'Conseils',

    sections: {
      introduction: 'Introduction',
      beforeStarting: 'Avant de commencer',
      creating: 'Créer un tournoi',
      during: 'Pendant le tournoi',
      after: 'Après le tournoi',
      glossary: 'Glossaire',
      faq: 'Questions fréquentes',
    },

    introduction: {
      paragraphs: [
        'Bienvenue dans le guide complet pour organiser des tournois Lorcana sur LorcaHub ! Ce guide vous accompagnera à travers toutes les étapes de la création et de la gestion d\'un tournoi réussi.',
        'LorcaHub offre un système complet de gestion de tournois avec plusieurs formats : Rondes Suisses, Élimination Directe, et Hybride (Suisse + Top Cut). Notre plateforme automatise les appariements, calcule les classements selon les règles officielles, et gère tous les aspects techniques pour vous.',
        'Que vous organisiez un petit tournoi local ou un événement majeur, ce guide vous fournira toutes les informations nécessaires pour offrir la meilleure expérience possible à vos joueurs.',
      ],
    },

    beforeStarting: {
      items: [
        {
          title: 'Définissez le format',
          description: 'Choisissez entre CORE (cartes des sets réguliers uniquement) ou INFINITY (toutes les cartes disponibles). Le format détermine quelles cartes les joueurs peuvent utiliser dans leurs decks.',
        },
        {
          title: 'Déterminez la structure',
          description: 'Rondes Suisses (tous les joueurs jouent le même nombre de rondes), Élimination Directe (bracket à élimination), ou Hybride (rondes suisses puis Top Cut en élimination).',
        },
        {
          title: 'Choisissez le format de match',
          description: 'Best of 1 (BO1) pour les tournois rapides, Best of 3 (BO3) pour l\'équilibre standard, ou Best of 5 (BO5) pour les phases finales importantes.',
        },
        {
          title: 'Planifiez la logistique',
          description: 'Réservez le lieu, calculez la durée estimée (50min par ronde en BO3), préparez les annonces de lots/prix, et assurez-vous d\'avoir l\'équipement nécessaire.',
        },
        {
          title: 'Constituez votre équipe (Staff)',
          description: 'Pour les tournois importants, constituez une équipe de staff : Admins (peuvent gérer le tournoi comme vous), Juge en chef (gère les arbitrages et voit les decklists), et Juges (assistent le juge en chef). Assurez-vous qu\'ils connaissent les règles officielles Lorcana.',
        },
      ],
    },

    creating: {
      steps: [
        {
          title: 'Informations générales',
          description: 'Renseignez les informations de base de votre tournoi : nom accrocheur, format du jeu (CORE/INFINITY), structure (Suisse/Élimination/Hybride), et dates.',
          tips: [
            'Choisissez un nom descriptif qui inclut le format et la date',
            'Ajoutez une image attrayante pour votre tournoi',
            'Sélectionnez le bon fuseau horaire pour les tournois en ligne',
            'Les dates ne peuvent pas être modifiées une fois le tournoi publié',
          ],
        },
        {
          title: 'Configuration du tournoi',
          description: 'Configurez les paramètres de jeu : format de match (BO1/BO3/BO5), nombre de rondes, durée des rondes, et règles spéciales.',
          tips: [
            'Utilisez le tableau de recommandations suisses basé sur le nombre de joueurs',
            'Prévoyez 50-60 minutes par ronde en BO3',
            'Pour un tournoi Hybride, le format du Top Cut peut différer des rondes suisses',
            'La durée estimée s\'affiche automatiquement pour vous aider',
          ],
        },
        {
          title: 'Lieu et Organisation',
          description: 'Indiquez le lieu (adresse physique ou lien Discord pour les tournois en ligne), l\'organisateur, et gérez votre équipe de staff.',
          tips: [
            'Pour les tournois physiques, utilisez l\'adresse complète',
            'Pour les tournois remote, fournissez le lien Discord',
            'Renseignez le nom de l\'association/boutique si applicable',
            'Ajoutez des membres au staff : Admins, Juges en chef, Juges',
            'Les Admins ont les mêmes droits que vous sur le tournoi',
            'Les Juges en chef peuvent voir les decklists et gérer les incidents',
          ],
        },
        {
          title: 'Capacité et participation',
          description: 'Définissez le nombre maximum de joueurs, le prix d\'entrée (PAF), l\'approbation des inscriptions, et configurez les proxies.',
          tips: [
            'Limitez le nombre de joueurs en fonction de votre espace disponible',
            'Le prix d\'entrée (PAF) est optionnel et n\'affecte pas l\'approbation des inscriptions',
            'Activez "Approbation requise" si vous souhaitez valider manuellement chaque inscription',
            'Pour les proxies, vous pouvez les interdire, les autoriser pour tous les chapitres, ou sélectionner des chapitres spécifiques',
            'Par exemple, autorisez uniquement les proxies pour les chapitres récents que les joueurs n\'ont pas encore',
          ],
        },
        {
          title: 'Enregistrement des decks et Check-in',
          description: 'Configurez quand et comment les joueurs doivent enregistrer leur deck, avec ou sans phase de check-in.',
          tips: [
            'Si le check-in est DÉSACTIVÉ et qu\'un deck est requis : les joueurs sélectionnent leur deck lors de l\'inscription',
            'Si le check-in est ACTIVÉ et qu\'un deck est requis : les joueurs peuvent sélectionner/modifier leur deck à tout moment après l\'inscription, mais doivent l\'avoir enregistré pour pouvoir faire le check-in',
            'Le check-in permet de confirmer la présence des joueurs avant le début du tournoi',
            'Définissez la fenêtre de check-in (ex: 60 min avant le début jusqu\'au lancement du tournoi)',
            'Si check-in ET deck requis : les joueurs non check-in seront automatiquement exclus au démarrage',
            'Utilisez "Decklist obligatoire (gestion externe)" pour les tournois physiques où la decklist est gérée sur papier par les admins',
          ],
        },
        {
          title: 'Configuration Hybride (optionnel)',
          description: 'Pour les tournois Hybrides, configurez la taille du Top Cut (4, 8, 16 joueurs) et le format des matchs d\'élimination.',
          tips: [
            'Le Top Cut doit être une puissance de 2 (4, 8, 16, etc.)',
            'Les formats BO5 sont recommandés pour les finales',
            'Le match pour la 3ème place est optionnel mais apprécié',
            'Maximum 50% des joueurs peuvent accéder au Top Cut',
          ],
        },
        {
          title: 'Présentation et visibilité',
          description: 'Ajoutez une description détaillée, une bannière personnalisée, un lien de stream, et définissez la visibilité du tournoi.',
          tips: [
            'Uploadez une bannière personnalisée pour donner une identité visuelle à votre tournoi',
            'Vous pouvez recadrer l\'image après l\'upload pour un rendu optimal',
            'Incluez les informations sur les lots et prix dans la description',
            'Mentionnez les règles spécifiques de la maison si applicable',
            'Ajoutez un lien stream pour les tournois importants',
            'Les tournois publics apparaissent dans la liste générale',
          ],
        },
        {
          title: 'Publication',
          description: 'Une fois tous les paramètres configurés, publiez votre tournoi pour permettre les inscriptions. Le tournoi reste en mode BROUILLON jusqu\'à publication.',
          tips: [
            'Vérifiez tous les paramètres avant de publier',
            'Une fois publié, certains paramètres ne peuvent plus être modifiés',
            'Les joueurs peuvent s\'inscrire dès que le tournoi est publié',
            'Vous pouvez modifier la date limite d\'inscription à tout moment',
          ],
        },
      ],
    },

    during: {
      tasks: [
        {
          title: 'Démarrage du tournoi',
          description: 'Une fois les inscriptions closes et le check-in effectué (si activé), démarrez le tournoi depuis la page d\'administration.',
          actions: [
            'Si l\'approbation est requise : validez manuellement les participants en attente',
            'Si le check-in est activé : attendez la fin de la période de check-in',
            'Si check-in activé ET deck requis : les joueurs non check-in seront automatiquement exclus',
            'Vérifiez que tous les joueurs requis ont fait leur check-in (si activé avec deck)',
            'Cliquez sur "Démarrer le tournoi" pour créer la première ronde',
            'Les appariements de la première ronde sont générés automatiquement',
          ],
        },
        {
          title: 'Gestion des rondes',
          description: 'Chaque ronde suit un cycle de publication, jeu, saisie des résultats, et passage à la ronde suivante.',
          actions: [
            'Publiez la ronde pour que les joueurs voient leurs appariements',
            'Le timer de ronde démarre automatiquement si vous avez défini une durée',
            'Les joueurs peuvent signaler leurs résultats eux-mêmes',
            'Vous pouvez override les résultats en tant qu\'organisateur',
            'Une fois tous les matchs terminés, créez la ronde suivante',
          ],
        },
        {
          title: 'Gestion des incidents',
          description: 'Gérez les situations particulières : joueurs en retard, matchs nuls intentionnels, infractions, etc.',
          actions: [
            'Utilisez le système d\'incidents pour documenter les problèmes',
            'Les Game Loss et Match Loss peuvent être attribués si nécessaire',
            'Vous pouvez forcer un résultat de match en cas de litige',
            'Le BYE est attribué automatiquement si nombre impair de joueurs',
          ],
        },
        {
          title: 'Top Cut (tournois Hybrides)',
          description: 'Après les rondes suisses, lancez le Top Cut pour démarrer la phase d\'élimination.',
          actions: [
            'Vérifiez le classement suisse final',
            'Cliquez sur "Lancer le Top Cut" une fois les rondes terminées',
            'Le bracket d\'élimination est généré automatiquement',
            'Les matchs d\'élimination ne peuvent pas se terminer par une égalité',
            'Le match pour la 3ème place se joue en parallèle de la finale',
          ],
        },
        {
          title: 'Communication',
          description: 'Maintenez une communication claire avec les joueurs tout au long du tournoi.',
          actions: [
            'Annoncez clairement le début de chaque ronde',
            'Indiquez le temps restant régulièrement',
            'Rappelez les règles importantes (proxies, changements de deck, etc.)',
            'Soyez disponible pour répondre aux questions',
          ],
        },
      ],
    },

    after: {
      items: [
        'Terminez le tournoi depuis la page d\'administration',
        'Le classement final est calculé automatiquement',
        'Pour les tournois Hybrides, le classement final reflète les résultats du bracket',
        'Les joueurs peuvent consulter l\'historique complet du tournoi',
        'Vous pouvez exporter les résultats pour vos archives',
        'Remerciez vos joueurs et annoncez les prochains événements',
        'Demandez des retours pour améliorer vos futurs tournois',
      ],
    },

    glossary: {
      terms: [
        {
          term: 'Rondes Suisses (Swiss Rounds)',
          definition: 'Système d\'appariement où chaque joueur affronte un adversaire avec un score similaire à chaque ronde. Tous les joueurs jouent le même nombre de rondes, personne n\'est éliminé.',
        },
        {
          term: 'Élimination Directe (Single Elimination)',
          definition: 'Format de tournoi en bracket où perdre un match élimine le joueur. Quarts de finale → Demi-finales → Finale.',
        },
        {
          term: 'Hybride (Hybrid)',
          definition: 'Combine rondes suisses suivies d\'un Top Cut en élimination directe avec les meilleurs joueurs.',
        },
        {
          term: 'Top Cut',
          definition: 'Phase d\'élimination directe avec les X meilleurs joueurs après les rondes suisses (ex: Top 8, Top 16).',
        },
        {
          term: 'BYE',
          definition: 'Un joueur avec un BYE ne joue pas ce tour-ci mais reçoit automatiquement la victoire. Attribué quand le nombre de joueurs est impair.',
        },
        {
          term: 'Match Points',
          definition: 'Points de match : 3 pour une victoire, 1 pour une égalité, 0 pour une défaite.',
        },
        {
          term: 'OMW% (Opponent Match Win Percentage)',
          definition: 'Pourcentage de victoires en match de vos adversaires. Premier tiebreaker dans le système suisse.',
        },
        {
          term: 'GW% (Game Win Percentage)',
          definition: 'Pourcentage de victoires en parties (games). Deuxième tiebreaker.',
        },
        {
          term: 'OGW% (Opponent Game Win Percentage)',
          definition: 'Pourcentage de victoires en parties de vos adversaires. Troisième tiebreaker.',
        },
        {
          term: 'Best of 1 (BO1)',
          definition: 'Un seul game décide du match. Rapide mais plus aléatoire.',
        },
        {
          term: 'Best of 3 (BO3)',
          definition: 'Le premier à gagner 2 games remporte le match. Format standard recommandé.',
        },
        {
          term: 'Best of 5 (BO5)',
          definition: 'Le premier à gagner 3 games remporte le match. Utilisé pour les phases finales importantes.',
        },
        {
          term: 'CORE',
          definition: 'Format utilisant uniquement les cartes des sets réguliers, excluant les cartes promotionnelles et spéciales.',
        },
        {
          term: 'INFINITY',
          definition: 'Format permettant toutes les cartes Lorcana disponibles, incluant les promos et cartes spéciales.',
        },
        {
          term: 'Proxies',
          definition: 'Cartes de remplacement imprimées représentant des cartes officielles. L\'organisateur peut les interdire, les autoriser pour tous les chapitres, ou sélectionner des chapitres spécifiques (ex: autoriser les proxies uniquement pour les chapitres récents).',
        },
        {
          term: 'Staff du tournoi',
          definition: 'Équipe gérant le tournoi. Comprend le créateur (droits complets), les Admins (mêmes droits que le créateur), les Juges en chef (gèrent les arbitrages, voient les decklists), et les Juges (assistent le juge en chef).',
        },
        {
          term: 'Check-in',
          definition: 'Phase de confirmation de présence avant le début du tournoi. Les joueurs doivent confirmer leur participation pendant une période définie. Si un deck est requis, il doit être enregistré avant de pouvoir faire le check-in (la sélection du deck peut se faire à tout moment après l\'inscription). Les joueurs non check-in sont automatiquement exclus au démarrage.',
        },
        {
          term: 'Approbation des inscriptions',
          definition: 'Option permettant à l\'organisateur de valider manuellement chaque inscription de joueur. Indépendante du prix d\'entrée (PAF).',
        },
        {
          term: 'Drop',
          definition: 'Un joueur qui se retire du tournoi. Il reste dans le classement mais n\'est plus apparié pour les rondes suivantes.',
        },
        {
          term: 'Incident',
          definition: 'Événement nécessitant l\'intervention d\'un arbitre : retard, problème de deck, comportement antisportif, etc.',
        },
        {
          term: 'Game Loss',
          definition: 'Pénalité où le joueur perd automatiquement un game du match en cours.',
        },
        {
          term: 'Match Loss',
          definition: 'Pénalité où le joueur perd automatiquement le match entier.',
        },
        {
          term: 'Decklist obligatoire (gestion externe)',
          definition: 'Option de tournoi où la decklist est obligatoire mais gérée en externe par les admins (ex: decklist papier en boutique). Les joueurs n\'ont rien à enregistrer sur LorcaHub, et les admins peuvent ajouter des participants manuels sans compte.',
        },
      ],
    },

    faq: {
      questions: [
        {
          question: 'Combien de rondes suisses dois-je faire pour mon tournoi ?',
          answer: 'Utilisez le tableau de recommandations dans le formulaire de création. Règle générale : 3 rondes pour 8 joueurs, 4 rondes pour 16, 5 rondes pour 32, etc. L\'objectif est qu\'il y ait idéalement un seul joueur invaincu à la fin.',
        },
        {
          question: 'Que se passe-t-il si le nombre de joueurs est impair ?',
          answer: 'Un joueur recevra automatiquement un BYE pour cette ronde. Il ne joue pas mais reçoit une victoire automatique (3 points). Le système évite autant que possible de donner plusieurs BYE au même joueur.',
        },
        {
          question: 'Puis-je modifier les paramètres du tournoi une fois publié ?',
          answer: 'Certains paramètres peuvent être modifiés (description, date de fin, nombre de rondes), mais d\'autres sont verrouillés une fois le tournoi publié (format, structure) pour garantir l\'équité.',
        },
        {
          question: 'Comment fonctionnent les appariements suisses ?',
          answer: 'À chaque ronde, les joueurs sont appariés avec des adversaires ayant un score similaire. Le système évite de faire jouer deux fois les mêmes adversaires et tient compte des BYE précédents.',
        },
        {
          question: 'Que faire si deux joueurs ont le même score final ?',
          answer: 'Le système utilise les tiebreakers officiels dans l\'ordre : OMW% > GW% > OGW%. Ces statistiques sont calculées automatiquement.',
        },
        {
          question: 'Comment gérer un joueur qui triche ?',
          answer: 'Utilisez le système d\'incidents pour documenter le problème. Selon la gravité, vous pouvez donner un avertissement, un Game Loss, un Match Loss, ou disqualifier le joueur. La disqualification retire le joueur du tournoi.',
        },
        {
          question: 'Quand dois-je lancer le Top Cut pour un tournoi Hybride ?',
          answer: 'Lancez le Top Cut une fois toutes les rondes suisses terminées et tous les résultats confirmés. Le bouton "Lancer le Top Cut" apparaît sur la page d\'administration.',
        },
        {
          question: 'Quelle est la différence entre l\'approbation des inscriptions et le prix d\'entrée (PAF) ?',
          answer: 'L\'approbation des inscriptions est un paramètre indépendant qui vous permet de valider manuellement chaque inscription. Le PAF est simplement le prix d\'entrée du tournoi et n\'affecte pas l\'approbation. Vous pouvez avoir un tournoi gratuit avec approbation requise, ou un tournoi payant avec inscription automatique.',
        },
        {
          question: 'Quand les joueurs doivent-ils enregistrer leur deck ?',
          answer: 'Cela dépend de votre configuration : Si le check-in est DÉSACTIVÉ et qu\'un deck est requis, les joueurs sélectionnent leur deck lors de l\'inscription. Si le check-in est ACTIVÉ et qu\'un deck est requis, les joueurs peuvent sélectionner et modifier leur deck à tout moment après l\'inscription, mais doivent l\'avoir enregistré avant de pouvoir faire le check-in.',
        },
        {
          question: 'À quoi sert la phase de check-in ?',
          answer: 'Le check-in permet de confirmer la présence des joueurs avant le début du tournoi. Vous définissez une fenêtre de temps (ex: 60 minutes avant le début) pendant laquelle les joueurs doivent confirmer leur participation. Si un deck est requis, il doit être enregistré avant le check-in. Important : les joueurs non check-in sont automatiquement exclus au démarrage.',
        },
        {
          question: 'Les joueurs peuvent-ils modifier leur deck pendant le tournoi ?',
          answer: 'Non, une fois le tournoi démarré, les decks sont verrouillés. Les joueurs peuvent modifier leur deck à tout moment avant le démarrage du tournoi (si le check-in est activé, jusqu\'au démarrage du tournoi, pas seulement jusqu\'à la fin du check-in).',
        },
        {
          question: 'Puis-je annuler un tournoi après l\'avoir démarré ?',
          answer: 'Oui, mais seul un administrateur peut annuler un tournoi en cours. Cette restriction évite les annulations accidentelles pendant un événement.',
        },
        {
          question: 'Combien de temps dure une ronde typique ?',
          answer: 'Prévoyez 30-40 minutes pour un BO1, 50-60 minutes pour un BO3, et 80-100 minutes pour un BO5. Ajoutez du temps entre les rondes pour les appariements et les pauses.',
        },
        {
          question: 'Puis-je ajouter des participants sans compte Discord ?',
          answer: 'Oui, si l\'enregistrement de deck n\'est pas requis, vous pouvez ajouter des participants manuellement depuis la page d\'administration. Cela permet d\'inscrire des joueurs qui n\'ont pas de compte Discord/LorcaHub, comme des enfants. Si les couleurs sont requises (mais pas le deck complet), vous pouvez les renseigner lors de l\'ajout.',
        },
        {
          question: 'Quelle est la différence entre "Deck obligatoire" et "Decklist obligatoire" ?',
          answer: '"Deck obligatoire" oblige les joueurs à enregistrer leur deck complet sur LorcaHub avant le début du tournoi. "Decklist obligatoire (gestion externe)" signifie que la decklist est obligatoire mais gérée en dehors de LorcaHub (ex: decklist papier en boutique). Avec l\'option externe, les joueurs n\'ont rien à remplir sur LorcaHub et les admins peuvent ajouter des participants manuels sans compte.',
        },
      ],
    },

    cta: {
      title: 'Prêt à créer votre tournoi ?',
      description: 'Vous avez maintenant toutes les informations nécessaires pour organiser un tournoi réussi. Lancez-vous !',
      button: 'Créer un tournoi',
    },

    discord: {
      title: 'Besoin d\'aide ou d\'une démonstration ?',
      description: 'Rejoignez notre serveur Discord pour poser vos questions, demander une démonstration du système de tournoi, ou échanger avec la communauté d\'organisateurs !',
      button: 'Rejoindre le Discord',
    },
  },

  // Common translations
  // Page Mes tournois
  myTournaments: {
    title: 'Mes tournois',
    description: 'Consultez et gérez vos tournois',
    createTournament: 'Créer un tournoi',
    createFirstTournament: 'Créez votre premier tournoi',
    filters: 'Filtres',
    roleFilter: 'Rôle',
    statusFilter: 'Statut',
    formatFilter: 'Format',
    allRoles: 'Tous',
    created: 'Créateur',
    organizer: 'Organisateur de tournoi',
    headJudge: 'Arbitre principal',
    participant: 'Participant',
    noTournaments: 'Vous n\'avez pas encore de tournois',
    noTournamentsWithFilters: 'Aucun tournoi ne correspond à vos filtres',
    errorLoading: 'Erreur lors du chargement des tournois. Veuillez réessayer.',
    view: 'Voir',
    manage: 'Gérer',
    participantStatuses: {
      pending: 'En attente',
      approved: 'Approuvé',
      rejected: 'Refusé',
      withdrawn: 'Retiré',
      waitlisted: 'Liste d\'attente',
    },
  },

  // Export decks
  exportDecks: 'Exporter les decks',
  deckAvailable: 'deck disponible',
  decksAvailable: 'decks disponibles',
  exportDecksTop: 'Top (optionnel)',
  exportDecksTopPlaceholder: 'Tous les joueurs',
  exportDecksTopHint: 'Laissez vide pour exporter tous les decks',
  exportDecksTournamentName: 'Nom du tournoi (optionnel)',
  exportDecksTournamentNameHint: 'Sera affiché dans le nom de chaque deck',
  exportDecksNamePreview: 'Format du nom :',
  exportDecksNoDecks: 'Aucun deck à exporter',
  exporting: 'Export...',
  exportDecksButton: 'Exporter',

  common: {
    loading: 'Chargement...',
    error: 'Erreur',
    retry: 'Réessayer',
    close: 'Fermer',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    save: 'Enregistrer',
    delete: 'Supprimer',
    edit: 'Modifier',
    view: 'Voir',
    back: 'Retour',
    warning: 'Attention',
  },

  // Manual participants
  manualParticipants: {
    title: 'Ajouter des participants manuels',
    description: 'Pour les joueurs sans compte Discord/LorcaHub (ex: enfants)',
    buttonText: 'Ajouter manuellement',
    pseudoPlaceholder: 'Pseudo du joueur',
    addAnother: 'Ajouter un participant',
    removeParticipant: 'Supprimer',
    cancel: 'Annuler',
    add: 'Ajouter',
    adding: 'Ajout en cours...',
    badge: 'Manuel',
    successMessage: '{count} participant(s) ajouté(s)',
    errorNoParticipants: 'Veuillez ajouter au moins un participant',
    errorDuplicatePseudo: 'Des pseudos en double ont été trouvés',
    errorColorsRequired: 'Veuillez sélectionner les couleurs pour tous les participants',
    errorPseudoExists: 'Un participant avec ce pseudo existe déjà',
    errorTournamentFull: 'Le tournoi est complet',
    errorGeneric: 'Une erreur est survenue',
    bulkLabel: 'Un pseudo par ligne',
    bulkPlaceholder: 'Joueur1\nJoueur2\nJoueur3',
    participantCount: 'participant(s)',
    validate: 'Valider',
    checkingPseudos: 'Vérification des pseudos...',
    validationTitle: 'Validation des participants',
    validationDescription: 'Vérifiez les correspondances avec les comptes existants',
    validationWarning: 'Certains pseudos correspondent à des utilisateurs existants. Choisissez de lier leur compte ou de créer un participant manuel.',
    originalPseudo: 'Pseudo saisi',
    userAlreadyInTournament: 'Cet utilisateur est déjà inscrit',
    pseudoAlreadyUsed: 'Ce pseudo est déjà utilisé',
    linkAccount: 'Lier le compte',
    keepManual: 'Créer manuel',
    newPseudo: 'Nouveau pseudo',
    pseudo: 'Pseudo',
    colors: 'Couleurs',
    back: 'Retour',
    errorUserAlreadyInTournament: 'Cet utilisateur est déjà inscrit au tournoi',
  },
};
