export const tournaments = {
  // Common statuses
  statuses: {
    draft: 'Entwurf',
    published: 'Anmeldungen geöffnet',
    ongoing: 'Läuft',
    completed: 'Abgeschlossen',
    cancelled: 'Abgesagt',
  },

  // Participant roles
  roles: {
    player: 'Spieler',
    judge: 'Schiedsrichter',
    headJudge: 'Hauptschiedsrichter',
    streamer: 'Streamer',
    admin: 'Admin',
  },

  // Staff manager
  staffManager: {
    title: 'Turnier-Staff',
    addStaff: 'Staff hinzufügen',
    addStaffTitle: 'Staff-Mitglied hinzufügen',
    searchUser: 'Benutzer suchen',
    searchPlaceholder: 'Nach Benutzername suchen...',
    selectRole: 'Rolle auswählen',
    add: 'Hinzufügen',
    changeRole: 'Rolle ändern',
    remove: 'Entfernen',
    confirmRemove: 'Dieses Staff-Mitglied entfernen?',
    creator: 'Ersteller',
    creatorRole: 'Turnier-Ersteller',
    noStaff: 'Noch keine Staff-Mitglieder',
    addStaffHint: 'Klicken Sie auf "Staff hinzufügen" um Admins oder Schiedsrichter hinzuzufügen',
    addSuccess: 'Staff-Mitglied erfolgreich hinzugefügt',
    addError: 'Fehler beim Hinzufügen des Staff-Mitglieds',
    updateSuccess: 'Rolle erfolgreich aktualisiert',
    updateError: 'Fehler beim Aktualisieren der Rolle',
    removeSuccess: 'Staff-Mitglied entfernt',
    removeError: 'Fehler beim Entfernen des Staff-Mitglieds',
  },

  // Participant statuses
  participantStatuses: {
    approved: 'Genehmigt',
    registered: 'Registriert',
    pending: 'Ausstehende Genehmigung',
    waitlisted: 'Warteliste',
    rejected: 'Abgelehnt',
    withdrawn: 'Zurückgezogen',
    dropped: 'Aufgegeben',
    droppedAfterRound: 'Nach Runde {round} aufgegeben',
    active: 'Aktiv',
  },

  // Match results
  matchResults: {
    win: 'Sieg',
    draw: 'Unentschieden',
    bye: 'Freilos',
    forfeit: 'Aufgabe',
  },

  // Tournament list page
  list: {
    title: 'Turniere',
    description: 'Lorcana-Turniere entdecken und daran teilnehmen',
    searchPlaceholder: 'Turnier suchen...',
    clearSearch: 'Suche löschen',
    locationPlaceholder: 'Nach Standort filtern...',
    clearLocation: 'Standortfilter löschen',
    allFormats: 'Alle Formate',
    allTypes: 'Alle Typen',
    physical: 'Vor Ort',
    remote: 'Remote',
    proxiesAll: 'Proxies (alle)',
    proxiesAllowed: 'Proxies erlaubt',
    proxiesForbidden: 'Proxies verboten',
    createTournament: '+ Turnier erstellen',
    createTournamentShort: 'Erstellen',
    organizerGuide: 'Organisator-Leitfaden',
    organizerGuideShort: 'Leitfaden',
    players: 'Spieler',
    entryFee: 'Eintritt',
    organizedBy: 'Organisiert von',
    noTournaments: 'Keine Turniere verfügbar',
    beFirstToCreate: 'Seien Sie der Erste, der ein Turnier erstellt!',
    loginToCreate: 'Melden Sie sich an, um ein Turnier zu erstellen',
    errorLoading: 'Fehler beim Laden der Turniere',
  },

  // Tournament detail page
  detail: {
    backToTournaments: '← Zurück zu Turnieren',
    tournamentNotFound: 'Turnier nicht gefunden',
    share: 'Teilen',
    manageTournament: 'Turnier verwalten',
    register: 'Anmelden',
    withdraw: 'Zurückziehen',
    drop: 'Turnier aufgeben',

    // Waiting for tournament start
    waitingForStartTitle: 'Warten auf den Start',
    waitingForStartMatch: 'Sobald das Turnier startet, wird Ihr Match hier automatisch angezeigt',
    waitingForStartSound: 'Ein Ton erklingt, um Sie zu benachrichtigen, wenn ein neues Match verfügbar ist',
    waitingForStartNoRefresh: 'Kein Neuladen der Seite erforderlich, Aktualisierungen erfolgen in Echtzeit',
    testSound: 'Ton testen',
    soundPermissionHint: 'Wie aktiviere ich Tonbenachrichtigungen?',
    soundPermissionInstructions: 'Um Töne zu aktivieren: Klicken Sie auf das 🔒-Symbol in der Adressleiste → Website-Berechtigungen → Ton → Zulassen',
    soundEnabled: 'Ton aktiviert! Sie werden beim Start des Turniers benachrichtigt.',
    soundBlocked: 'Töne werden von Ihrem Browser blockiert. Klicken Sie erneut oder erlauben Sie Töne in den Website-Einstellungen.',
    soundNotificationsTitle: 'Tonbenachrichtigungen',
    soundNewMatch: 'Neues Match verfügbar',
    soundTimerStarted: 'Runden-Timer gestartet',
    soundTimerEnded: 'Zeit abgelaufen',
    soundTimer10min: '10 Minuten verbleibend',

    // Match chat
    chat: {
      title: 'Chat mit Gegner',
      placeholder: 'Nachricht eingeben...',
      noMessages: 'Noch keine Nachrichten. Sag Hallo!',
      send: 'Senden',
    },

    // Section headers
    essentialInfo: 'Wesentliche Informationen',
    schedule: 'Zeitplan',
    configuration: 'Konfiguration',
    locationAccess: 'Ort & Zugang',
    rulesAndFees: 'Regeln & Gebühren',
    deckRegistration: 'Deck-Registrierung',
    required: 'Erforderlich',
    optional: 'Optional',
    notRequired: 'Nicht erforderlich',
    decklistExternal: 'Deckliste erforderlich (extern)',
    swissRoundsCount: 'Schweizer Runde',
    eliminationRoundsCount: 'Eliminierungsrunden',

    // Draft warning
    draftWarning: 'Dieses Turnier befindet sich derzeit im Entwurfsmodus und ist nicht öffentlich sichtbar. Öffnen Sie die Anmeldungen, damit sich Spieler anmelden können.',

    // Tabs
    infoTab: 'Informationen',
    roundsTab: 'Runden',
    standingsTab: 'Rangliste',
    bracketTab: 'Bracket',
    statsTab: 'Statistiken',

    stats: {
      title: 'Farbstatistiken',
      totalPlayers: 'Teilnehmer',
      monoColor: 'Einfarbig',
      biColor: 'Zweifarbig',
      triColor: 'Dreifarbig',
      fourPlusColor: '4+ Farben',
      colorPresence: 'Farbverteilung',
      colorCombinations: 'Farbkombinationen',
      players: 'Spieler',
      player: 'Spieler',
      noColorData: 'Noch keine Farbdaten verfügbar.',
    },

    // My participation section
    myParticipation: 'Meine Teilnahme',
    registeredForTournament: 'Sie sind für dieses Turnier angemeldet',
    pendingApprovalMessage: 'Ihre Anmeldung wartet auf Genehmigung',
    waitlistedForTournament: 'Sie stehen auf der Warteliste für dieses Turnier',
    checkInRequired: 'Check-in erforderlich',
    checkInWindow: 'Check-in Zeitfenster',
    checkInCompleted: 'Check-in abgeschlossen',
    checkInNotYetOpen: 'Check-in noch nicht geöffnet',
    checkInClosed: 'Check-in geschlossen',
    deckRequired: 'Deck erforderlich',
    deckRegistered: 'Deck registriert',
    deckNotSelected: 'Nicht ausgewählt',
    selectDuringCheckIn: 'Auswahl beim Check-in',
    selectDeck: 'Deck auswählen',
    viewMyDeck: 'Mein Deck ansehen',
    modifyDeck: 'Deck ändern',
    deckHidden: 'Deck ausgeblendet',
    showDeckInfo: 'Deck anzeigen',
    hideDeckInfo: 'Deck ausblenden',
    // Colors (for requireColors tournaments)
    colorsRequired: 'Farben erforderlich',
    colorsRegistered: 'Farben registriert',
    colorsNotSelected: 'Nicht ausgewählt',
    selectColors: 'Farben auswählen',
    modifyColors: 'Farben ändern',
    colorsHidden: 'Farben ausgeblendet',
    showColors: 'Farben anzeigen',
    hideColors: 'Farben ausblenden',
    colorsUpdated: 'Farben aktualisiert',
    colorsUpdateError: 'Fehler beim Aktualisieren der Farben',
    currentMatch: 'Aktuelles Spiel',
    currentMatchRound: 'Aktuelles Spiel - Runde {round}',
    round: 'Runde',
    table: 'Tisch',
    vs: 'VS',
    you: 'Sie',
    opponent: 'Gegner',
    lore: 'Lore',
    inProgress: 'Läuft',
    reportResult: 'Ergebnis melden',
    callJudge: 'Schiedsrichter rufen',
    resetLore: 'Lore zurücksetzen',
    confirmResetLore: 'Sind Sie sicher, dass Sie Ihren Lore-Zähler auf 0 zurücksetzen möchten?',
    contestResult: 'Ergebnis anfechten',
    completedMatch: 'Abgeschlossenes Spiel',
    winner: 'Gewinner',
    byeMatchTitle: 'BYE - Automatischer Sieg',
    byeMatchMessage: 'Sie haben ein BYE für diese Runde. Sie gewinnen automatisch und kommen in die nächste Runde. Bitte warten Sie auf das nächste Spiel.',
    roundCompletedTitle: 'Runde abgeschlossen',
    roundCompletedMessage: 'Die Runde ist beendet. Bitte warten Sie, bis der Organisator die nächste Runde startet.',
    lastRoundCompletedMessage: 'Die letzte Runde ist beendet. Bitte warten Sie, bis der Organisator das Turnier beendet.',
    tournamentFinishedTitle: 'Turnier beendet',
    tournamentFinishedMessage: 'Ihr Turnier ist beendet. Vielen Dank für Ihre Teilnahme!',
    eliminatedTitle: 'Sie wurden eliminiert',
    eliminatedMessage: 'Ihr Turnier ist beendet. Vielen Dank für Ihre Teilnahme!',
    registeredDeck: 'Angemeldetes Deck',
    victoryPossible: 'Sieg möglich! Melden Sie Ihr Ergebnis unten.',
    updatedByOpponent: 'Von Gegner aktualisiert',
    tournamentProgress: 'Turnierfortschritt',
    ranking: 'Rangliste',
    matchPoints: 'Matchpunkte',
    matches: 'Matches',
    games: 'Spiele',
    wl: 'S-N',
    wld: 'S-N-U',
    roundsCount: 'Runden',
    swissOnly: 'Schweizer Runden',
    swissRounds: 'Schweizer Runden',
    singleElimination: 'Einzelausscheidung',
    hybrid: 'Hybrid (Schweizer + Playoffs)',
    active: 'Aktiv',
    droppedAfterRound: 'Ausgeschieden nach Runde {round}',
    dropped: 'Ausgeschieden',
    dropTournament: 'Vom Turnier zurückziehen',
    dropDescription: 'Möchten Sie nicht mehr am Turnier teilnehmen? Sie können sich zurückziehen.',
    dropButton: 'Aufgeben',
    error: 'Fehler',
    unknownError: 'Unbekannter Fehler',

    // Elimination rounds
    eliminationRounds: {
      FINALS: 'Finale',
      SEMIFINALS: 'Halbfinale',
      QUARTERFINALS: 'Viertelfinale',
      ROUND_OF_16: 'Achtelfinale',
      THIRD_PLACE: 'Spiel um Platz 3',
    },

    // Tournament standings
    tournamentStandings: 'Turnierrangliste',
    noPublishedRounds: 'Noch keine veröffentlichten Runden.',
    standingsHidden: 'Der Veranstalter hat die Rangliste bis zum Ende des Turniers ausgeblendet.',
    standingsHiddenStaffNotice: 'Rangliste ausgeblendet: Bis zum Turnierende sieht sie nur das Staff-Team.',
    standingsBetweenRoundsNotice: 'Die Rangliste wird am Ende jeder Runde aktualisiert.',

    // Tournament information
    startDate: 'Startdatum',
    endDate: 'Enddatum',
    checkInPeriod: 'Check-in-Zeitraum',
    startsIn: 'Beginnt in',
    checkInOpensIn: 'Check-in in',
    format: 'Format',
    type: 'Typ',
    typePhysical: 'Vor Ort',
    typeRemote: 'Online',
    matchFormat: 'Match-Format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',
    structure: 'Turnierstruktur',
    topCutPlayers: 'Spieler',
    rounds: 'Anzahl der Runden',
    roundsFlexible: 'Kann je nach Teilnehmerzahl weniger sein',
    roundDuration: 'Rundendauer',
    minutes: 'Minuten',
    topCutDuration: 'Playoff',
    participants: 'Teilnehmer',
    spots: 'Plätze',
    spot: 'Platz',
    waitlist: 'auf Warteliste',
    remaining: 'verbleibend',
    remainingSingular: 'verbleibend',
    proxies: 'Proxies',
    allowed: 'Erlaubt',
    forbidden: 'Verboten',
    allowedForChapters: 'Erlaubt für',
    allChapters: 'alle Kapitel',
    entryFee: 'Eintritt',
    free: 'Kostenlos',
    location: 'Ort',
    streamUrl: 'Stream',
    watchStream: 'Stream ansehen',
    locationTitle: 'Standort',
    description: 'Beschreibung',

    // Staff section
    creator: 'Ersteller',
    organizer: 'Organisator',
    createdBy: 'Erstellt von',
    tournamentOrganizer: 'Turnierorganisator',
    organizationManager: 'Verantwortlich für Organisation und Turnierlogistik',
    headJudge: 'Hauptschiedsrichter',
    chiefJudge: 'Chef-Schiedsrichter des Turniers, verantwortlich für die Regelanwendung',

    // Participants section
    participantsList: 'Teilnehmer',
    pendingApproval: 'Ausstehende Genehmigung',
    waitlistedStatus: 'Warteliste',
    droppedStatus: 'Ausgeschieden',

    // Messages
    withdrawnSuccess: 'Sie haben sich vom Turnier zurückgezogen',
    withdrawnError: 'Fehler beim Zurückziehen',
    droppedSuccess: 'Sie haben das Turnier aufgegeben',
    droppedError: 'Fehler beim Aufgeben',
    incidentReported: 'Vorfall dem Schiedsrichter gemeldet',

    // Share modal
    shareTitle: 'Turnier teilen',
    linkLabel: 'Turnierlink',
    copyButton: 'Kopieren',
    copied: 'Kopiert',
    shareOnSocial: 'In sozialen Medien teilen',
    nativeShare: 'Teilen',
    shareMessage: 'Nehmen Sie am Turnier {name} auf LorcaHub teil!',
    linkCopied: 'Link in die Zwischenablage kopiert!',
    linkCopyError: 'Fehler beim Kopieren des Links',
    discordCopyMessage: 'Link kopiert! Fügen Sie ihn in Discord ein',
    qrCodeLabel: 'QR-Code',
    qrCodeDescription: 'Scannen Sie diesen QR-Code, um direkt zum Turnier zu gelangen',
    qrCodeEnlarge: 'Klicken zum Vergrößern',
    copyQrCode: 'QR-Code kopieren',
    qrCodeCopied: 'QR-Code in die Zwischenablage kopiert!',
    qrCodeDownloaded: 'QR-Code heruntergeladen!',
    downloadImage: 'Bild herunterladen',
    copyImage: 'Bild kopieren',
    imageCopied: 'Bild kopiert!',
    generatingImage: 'Wird generiert...',
    imageLabel: 'Turnierbild',
    close: 'Schließen',
    teamShareInfoCompleted: 'Um die Ergebnisse Ihrer Teammitglieder zu teilen, gehen Sie zum Reiter Rangliste > Teams.',
    teamShareInfoPending: 'Das Teilen der Teamrangliste wird verfügbar sein, sobald das Turnier beendet ist.',

    // Dialogs
    withdrawTitle: 'Vom Turnier zurückziehen',
    withdrawMessage: 'Sind Sie sicher, dass Sie sich vom Turnier zurückziehen möchten?',
    withdrawConfirm: 'Zurückziehen',
    withdrawCancel: 'Abbrechen',
    dropTitle: 'Turnier aufgeben',
    dropMessage: 'Sind Sie sicher, dass Sie dieses Turnier aufgeben möchten? Diese Aktion ist unumkehrbar. Alle Ihre ausstehenden Matches werden als Aufgabe gewertet und Sie bleiben in der Rangliste, werden aber als ausgeschieden markiert.',
    dropConfirm: 'Aufgeben',
    dropCancel: 'Abbrechen',
  },

  // Tournament create/edit page
  form: {
    // Titles
    createTitle: 'Turnier erstellen',
    editTitle: 'Turnier bearbeiten',
    modifyTitle: 'Bearbeiten - {name}',
    backToTournaments: '← Zurück zu Turnieren',
    backToAdmin: '← Zurück zur Administration',
    needHelp: 'Benötigen Sie Hilfe bei der Erstellung Ihres Turniers?',
    consultGuide: 'Sehen Sie sich unseren vollständigen Leitfaden an',

    // Sections
    generalInfo: 'Allgemeine Informationen',
    settings: 'Einstellungen',
    tournamentConfiguration: 'Turnierkonfiguration',
    locationOrganization: 'Ort & Organisation',
    matchSettings: 'Match-Einstellungen',
    gameRules: 'Spielregeln',
    playerCapacity: 'Spielerkapazität',
    staffInfo: 'Nach der Erstellung des Turniers können Sie Administratoren und Schiedsrichter auf der Bearbeitungsseite hinzufügen.',
    locationTitle: 'Standort',
    organizationTitle: 'Organisation',

    // Fields
    name: 'Turniername',
    nameRequired: 'Turniername *',
    namePlaceholder: 'Sonntags-Lorcana-Turnier',
    nameValidation: 'Turniername ist erforderlich',

    format: 'Format',
    formatRequired: 'Format *',
    formatCannotChange: 'Format kann nach Veröffentlichung des Turniers nicht geändert werden',

    type: 'Typ',
    typeRequired: 'Typ *',
    physical: 'Vor Ort',
    remote: 'Remote',

    matchFormat: 'Match-Format',
    matchFormatRequired: 'Match-Format *',
    matchFormatCannotChange: 'Match-Format kann nach Veröffentlichung des Turniers nicht geändert werden',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    startDate: 'Startdatum',
    startDateRequired: 'Startdatum *',
    startDateValidation: 'Startdatum ist erforderlich',
    startDatePastValidation: 'Startdatum kann nicht in der Vergangenheit liegen',
    startDateCannotChange: 'Datum kann für laufendes oder abgeschlossenes Turnier nicht geändert werden',

    endDate: 'Enddatum',
    endDateValidation: 'Enddatum kann nicht vor Startdatum liegen',

    location: 'Veranstaltungsort',
    locationPlaceholder: 'Vollständige Adresse oder Geschäftsname',
    discordLink: 'Discord-Link',
    discordPlaceholder: 'https://discord.gg/...',

    organizedBy: 'Organisiert von',
    organizedByPlaceholder: 'Name des Vereins, Unternehmens, usw.',
    organizedByHelp: 'Falls ausgefüllt, ersetzt dieser Name Ihren Benutzernamen als Organisatorname',

    organizer: 'Turnierorganisator',
    organizerPlaceholder: 'Benutzer suchen...',
    organizerHelp: 'Benutzer, der Organisatorrechte für das Turnier erhält',

    headJudge: 'Hauptschiedsrichter',
    headJudgeHelp: 'Hauptschiedsrichter mit erweiterten Rechten zur Verwaltung von Runden und Vorfällen',

    permissionsInfo: 'Eine detaillierte Berechtigungstabelle ist verfügbar im',
    permissionsGuideLink: 'Turnierleitfaden',

    description: 'Beschreibung',
    descriptionPlaceholder: 'Turnierbeschreibung (optional)...',

    structure: 'Turnierstruktur',
    structureRequired: 'Turnierstruktur *',
    structureSwiss: 'Schweizer Runden',
    structureSingleElimination: 'Einzelausscheidung',
    structureHybrid: 'Hybrid (Schweizer + Top Cut)',
    structureSwissHelp: 'Alle Spieler treten in mehreren Runden gegeneinander an. Die Paarungen werden nach dem Schweizer System berechnet.',
    structureSingleEliminationHelp: 'Direkte Ausscheidung: Einmal verlieren und Sie sind raus. Ideal für kurze Turniere.',
    structureHybridHelp: 'Beginnen Sie mit Schweizer Runden und führen Sie dann ein Top Cut-Ausscheidungsturnier mit den besten Spielern durch.',
    structureCannotChange: 'Die Struktur kann nach der Veröffentlichung des Turniers nicht mehr geändert werden',
    topCutSize: 'Top Cut Größe',
    topCutSizeRequired: 'Top Cut Größe *',
    topCutSizePlaceholder: 'Top Cut Größe auswählen',
    topCutSizeHelp: 'Anzahl der Spieler, die nach den Schweizer Runden in die Ausscheidungsrunde aufsteigen (muss eine Zweierpotenz sein)',
    topCutMatchFormat: 'Top Cut Match-Format',
    topCutMatchFormatPlaceholder: 'Gleiches Format wie Hauptformat, falls nicht angegeben',
    topCutMatchFormatHelp: 'Match-Format für die Ausscheidungsrunde. Falls nicht angegeben, wird dasselbe Format wie bei den Schweizer Runden verwendet.',
    topCutRoundDuration: 'Playoff-Rundendauer',
    topCutRoundDurationHelp: 'Rundendauer in Minuten für den Top Cut (Standard: gleich wie Schweizer Runden)',
    thirdPlaceMatch: 'Spiel um Platz 3',
    thirdPlaceMatchHelp: 'Ein Spiel zwischen den Halbfinal-Verlierern einschließen, um Platz 3 zu bestimmen',
    isInterTeam: 'Inter-Team-Turnier',
    isInterTeamHelp: 'Verhindert Spiele zwischen Teammitgliedern und zeigt Team-Rangliste an',

    maxPlayers: 'Maximale Spieleranzahl',
    maxPlayersRequired: 'Maximale Spieleranzahl *',
    maxPlayersValidation: 'Die Anzahl der Spieler muss mindestens 2 betragen',

    entryFee: 'Eintrittsgebühr (€)',
    entryFeePlaceholder: '0',
    entryFeeHelp: 'Eintrittspreis in Euro (optional)',

    requireApproval: 'Genehmigung erforderlich',
    requireApprovalHelp: 'Wenn aktiviert, müssen Spieleranmeldungen manuell genehmigt werden',
    requireApprovalCannotChange: 'Diese Einstellung kann nicht mehr geändert werden, sobald das Turnier veröffentlicht ist.',

    numberOfRounds: 'Anzahl der Runden',
    numberOfRoundsPlaceholder: 'Leer lassen für Empfehlung',
    numberOfRoundsHelp: 'Falls nicht angegeben, wird die Anzahl der Runden automatisch nach Swiss-System-Empfehlungen berechnet',
    numberOfSwissRounds: 'Anzahl der Schweizer Runden',
    numberOfSwissRoundsHelp: 'Anzahl der Schweizer Runden vor dem Top Cut (wird automatisch berechnet, falls nicht angegeben)',
    swissRecommendations: '📊 Swiss-System-Empfehlungen:',
    swissTable: {
      players: 'Spieler',
      rounds: 'Runden',
    },

    roundDuration: 'Rundendauer in Minuten',
    roundDurationPlaceholder: '50',
    roundDurationHelp: 'Falls angegeben, erscheint ein Countdown oben auf der Seite während des Turniers',

    estimatedDuration: 'Geschätzte Dauer',
    estimatedDurationHelp: 'Ungefähre Gesamtzeit basierend auf Anzahl der Runden, Match-Format und Rundendauer. Die tatsächliche Dauer kann variieren.',

    // Deck/Colors requirement
    deckRequirement: 'Deck-Anforderung',
    requireNothing: 'Keine Anforderung',
    requireNothingHelp: 'Spieler können sich ohne Deck oder Farben anmelden',
    requireColors: 'Farben erforderlich',
    requireColorsHelp: 'Spieler müssen ihre Deck-Farben angeben, ohne die vollständige Liste zu enthüllen',
    requireDecklist: 'Deckliste erforderlich (externe Verwaltung)',
    requireDecklistHelp: 'Die Decklisten-Verwaltung wird an die Turnier-Admins delegiert (z.B. Papierdeckliste im Laden). Spieler müssen nichts auf LorcaHub angeben. Im Gegensatz zu "Deck erforderlich" können Admins manuelle Teilnehmer hinzufügen (ohne LorcaHub-Konto).',
    requireDeck: 'Deck erforderlich',
    requireDeckHelp: 'Spieler müssen ihr vollständiges Deck bei der Anmeldung oder beim Check-in registrieren',
    requireDeckCannotChange: 'Diese Einstellung kann nur vor der Turnierveröffentlichung geändert werden',

    // Check-in settings
    checkInSettings: 'Check-in-Einstellungen',
    checkInEnabled: 'Spieler-Check-in aktivieren',
    checkInEnabledHelp: 'Wenn aktiviert, müssen registrierte Spieler vor Turnierbeginn einchecken, um ihre Teilnahme zu bestätigen',
    checkInStartMinutes: 'Check-in öffnet (Minuten vor Start)',
    checkInStartMinutesHelp: 'Wie viele Minuten vor Turnierbeginn das Check-in-Fenster öffnet',
    checkInEndMinutes: 'Check-in schließt (Minuten vor Start)',
    checkInEndMinutesHelp: 'Wie viele Minuten vor Turnierbeginn das Check-in-Fenster schließt (0 = bis zum Start)',

    timezone: 'Zeitzone',
    timezoneRequired: 'Zeitzone *',
    timezoneWarning: '⚠️ Turnierdaten werden in dieser Zeitzone interpretiert',

    // Banner upload
    banner: {
      label: 'Turnierbanner',
      upload: 'Banner hochladen',
      change: 'Banner ändern',
      delete: 'Löschen',
      noBanner: 'Kein Banner hochgeladen',
      help: 'Max 2MB • PNG, JPG, WEBP • Min 600x200px • Verhältnis 3:1',
      errorSize: 'Dateigröße muss unter 2MB liegen',
      errorType: 'Ungültiger Dateityp. Nur JPEG, PNG und WEBP sind erlaubt.',
      errorDimensions: 'Bildabmessungen müssen mindestens 600x200px betragen',
    },

    streamUrl: 'Stream-Link',
    streamUrlPlaceholder: 'https://twitch.tv/...',

    proxiesAllowed: 'Proxies erlaubt',
    proxyChaptersLabel: 'Proxy-erlaubte Kapitel',
    proxyChaptersHelp: 'Wählen Sie Kapitel, für die Proxies erlaubt sind. Wenn keine ausgewählt, sind Proxies für alle Kapitel erlaubt.',
    proxyAllChapters: 'Alle Kapitel',
    proxyChaptersSelected: 'Kapitel ausgewählt',

    isPublic: 'Öffentliches Turnier',
    isPublicHelp: 'Das Turnier wird für alle in der Turnierliste der Website sichtbar sein (sobald die Anmeldungen geöffnet sind)',

    // Buttons
    cancel: 'Abbrechen',
    create: 'Turnier erstellen',
    creating: 'Erstellen...',
    save: 'Änderungen speichern',
    saving: 'Speichern...',

    // Messages
    createSuccess: 'Turnier erfolgreich erstellt',
    createError: 'Fehler beim Erstellen des Turniers',
    dailyLimitReached: 'Tägliches Turnier-Erstellungslimit erreicht',
    updateSuccess: 'Turnier erfolgreich aktualisiert',
    updateError: 'Fehler beim Aktualisieren des Turniers',
    noPermission: 'Sie haben keine Berechtigung, dieses Turnier zu bearbeiten',
    notFound: 'Turnier nicht gefunden',
    dangerZone: 'Gefahrenzone',
    cancelTournamentWarning: 'Diese Aktion ist unwiderruflich. Alle Teilnehmer werden benachrichtigt.',
  },

  // Admin tournaments list page
  adminList: {
    title: 'Turniere',
    subtitle: 'Plattform-Turniere verwalten',
    backToDashboard: 'Zurück zum Dashboard',

    // Filters
    search: 'Suche',
    searchPlaceholder: 'Turniername...',
    status: 'Status',
    allStatuses: 'Alle',
    format: 'Format',
    allFormats: 'Alle',
    type: 'Typ',
    allTypes: 'Alle',
    physical: 'Vor Ort',
    remote: 'Remote',

    // Table
    showing: '{count} von {total} Turnieren angezeigt',
    name: 'Name',
    creator: 'Ersteller',
    startDate: 'Start',
    statusCol: 'Status',
    formatCol: 'Format',
    typeCol: 'Typ',
    participants: 'Teilnehmer',
    actions: 'Aktionen',
    by: 'Von',
    view: 'Ansehen',
    edit: 'Bearbeiten',
    manage: 'Verwalten',

    // Messages
    loading: 'Laden...',
    error: 'Fehler beim Laden der Turniere',
    retry: 'Erneut versuchen',
    noTournaments: 'Keine Turniere gefunden',
  },

  // Registration modal
  registration: {
    title: 'Turnieranmeldung',
    fullWarning: 'Warnung: Das Turnier ist voll. Sie werden auf die Warteliste gesetzt.',

    // Role selection
    role: 'Rolle',
    roleRequired: 'Rolle *',
    roleFullWarning: 'Turnier voll: Alle Spielerplätze sind belegt. Sie werden auf die Warteliste gesetzt.',
    roleHeadJudgeWarning: 'Hauptschiedsrichter: Sie sind bereits Hauptschiedsrichter dieses Turniers.',
    player: 'Spieler',
    full: '(Voll)',
    alreadyHeadJudge: '(Hauptschiedsrichter)',

    // Stream URL
    streamUrl: 'Stream-URL',
    streamUrlRequired: 'Stream-URL *',
    streamUrlPlaceholder: 'https://twitch.tv/ihr-kanal',
    streamUrlHelp: 'URL Ihres Twitch-, YouTube- oder anderen Streaming-Kanals',

    // Notes
    notes: 'Notizen',
    notesOptional: 'Notizen (optional)',
    notesPlaceholder: 'Zusätzliche Informationen...',
    notesHelp: 'Zusätzliche Informationen für den Organisator (Transport, Unterkunft, etc.)',

    // Buttons
    cancel: 'Abbrechen',
    register: 'Anmelden',
    registering: 'Anmelden...',

    // Messages
    success: 'Anmeldung erfolgreich!',
    error: 'Anmeldefehler',
    deckRequired: 'Bitte wählen Sie ein Deck aus',
    streamUrlValidation: 'Bitte geben Sie Ihre Stream-URL an',
  },

  // Rounds view component
  rounds: {
    loading: 'Runden laden...',
    title: 'Runden',
    swissRoundsTab: 'Schweizer Runden',
    playoffsTab: 'Playoffs',
    listView: 'Liste',
    bracketView: 'Baum',
    roundsCreated: '{count} Runde(n) erstellt',
    noRounds: 'Keine Runden erstellt',
    updatedAgo: 'Vor {seconds}s aktualisiert',
    finishTournament: 'Turnier beenden',
    startTopCut: 'Top Cut starten',
    generateNext: 'Nächste Runde generieren',
    generateNextShort: 'Runde',
    noRoundsYet: 'Es wurden noch keine Runden generiert',
    clickToGenerate: 'Klicken Sie auf "Nächste Runde generieren", um zu beginnen',
    noMatchingPlayers: 'Keine Matches für diese Suche gefunden',

    // Round card
    round: 'Runde {number}',
    matchesCompletedWithPercent: '{completed}/{total} Matches abgeschlossen ({percent}%)',
    ongoing: 'Läuft',
    completed: 'Abgeschlossen',
    draft: 'Entwurf',
    finals: 'Finale',
    semifinals: 'Halbfinale',
    quarterfinals: 'Viertelfinale',
    roundOf16: 'Achtelfinale',
    roundOf32: 'Sechzehntelfinale',
    roundOf64: 'Zweiunddreißigstelfinale',
    thirdPlace: 'Spiel um Platz 3',
    eliminationRound: 'Ausscheidung',
    publish: 'Veröffentlichen',
    delete: 'Löschen',
    deleteTooltip: 'Diese Runde löschen',
    notPublishedWarning: 'Diese Runde ist noch nicht veröffentlicht. Spieler können sie nicht sehen. Sie können die Matches noch ändern.',

    // Messages
    generateSuccess: 'Neue Runde erfolgreich generiert',
    generateError: 'Fehler beim Generieren der Runde',
    publishSuccess: 'Runde erfolgreich veröffentlicht',
    publishError: 'Fehler beim Veröffentlichen der Runde',
    deleteSuccess: 'Runde erfolgreich gelöscht',
    deleteError: 'Fehler beim Löschen der Runde',
    finishSuccess: 'Turnier erfolgreich beendet',
    finishError: 'Fehler beim Beenden des Turniers',
    startTopCutSuccess: 'Top Cut erfolgreich gestartet',
    startTopCutError: 'Fehler beim Starten des Top Cuts',

    // Dialogs
    generateTitle: 'Neue Runde generieren',
    generateMessage: 'Sind Sie sicher, dass Sie die nächste Runde generieren möchten? Die Paarungen werden automatisch nach dem Schweizer System berechnet.',
    generateConfirm: 'Generieren',
    generateCancel: 'Abbrechen',

    publishTitle: 'Runde veröffentlichen',
    publishMessage: 'Sind Sie sicher, dass Sie diese Runde veröffentlichen möchten? Nach der Veröffentlichung können Sie die Paarungen nicht mehr ändern und Spieler können ihre Matches sehen.',
    publishConfirm: 'Veröffentlichen',
    publishCancel: 'Abbrechen',

    deleteTitle: 'Runde löschen',
    deleteMessage: 'Sind Sie sicher, dass Sie diese Runde löschen möchten? Alle Matches in dieser Runde werden ebenfalls gelöscht. Diese Aktion ist unumkehrbar.',
    deleteConfirm: 'Löschen',
    deleteCancel: 'Abbrechen',
    deletePublishedTitle: 'Veröffentlichte Runde löschen',
    deletePublishedMessage: 'ACHTUNG: Diese Runde ist bereits veröffentlicht und für Spieler sichtbar. Das Löschen kann das Turnier stören. Alle Ergebnisse und Ranglisten werden neu berechnet. Diese Aktion ist unumkehrbar.',
    deletePublishedConfirmLabel: 'Geben Sie SUPPRIMER ein, um zu bestätigen:',
    deletePublishedTooltip: 'Diese veröffentlichte Runde löschen (gefährliche Aktion)',

    finishTitle: 'Turnier beenden',
    finishMessage: 'Sind Sie sicher, dass Sie dieses Turnier beenden möchten? Alle Runden sind abgeschlossen und die Endwertung wird gesperrt. Diese Aktion ist unumkehrbar.',
    finishConfirm: 'Turnier beenden',
    finishCancel: 'Abbrechen',

    startTopCutTitle: 'Top Cut starten',
    startTopCutMessage: 'Sind Sie sicher, dass Sie die Top {topCutSize}-Phase starten möchten? Die besten {topCutSize} Spieler werden in die K.O.-Runde aufgenommen. Diese Aktion kann nicht rückgängig gemacht werden.',
    startTopCutConfirm: 'Top Cut starten',
    startTopCutCancel: 'Abbrechen',
    cancelTopCut: 'Top Cut zurücksetzen',
    cancelTopCutTitle: 'Top Cut zurücksetzen',
    cancelTopCutMessage: 'Alle Top-Cut-Runden (Paarungen und bereits gemeldete Ergebnisse) werden gelöscht. Danach kannst du die Schweizer Runden korrigieren und den Top Cut neu starten.',
    cancelTopCutConfirm: 'Top Cut zurücksetzen',
    cancelTopCutSuccess: 'Top Cut zurückgesetzt',
    cancelTopCutError: 'Fehler beim Zurücksetzen des Top Cuts',

    // Filter
    showOnlyUnfinished: 'Nur unvollständige',
    allMatchesCompleted: 'Alle Matches in dieser Runde sind abgeschlossen',
    disableFilterToSee: 'Deaktivieren Sie den Filter, um die Matches anzuzeigen',
    showAllMatches: 'Alle Matches anzeigen',

    // Timer
    startTimer: 'Timer starten',
    timerStarted: 'Timer gestartet',
    timerNotStarted: 'Timer nicht gestartet',
    timerStartError: 'Fehler beim Starten des Timers',
    startTimerTitle: 'Timer starten',
    startTimerMessage: 'Timer für diese Runde starten? Alle Teilnehmer werden mit einem Ton benachrichtigt.',
    startTimerConfirm: 'Timer starten',
    startTimerCancel: 'Abbrechen',
    addMinutes: '5 Minuten hinzufügen',
    removeMinutes: '5 Minuten entfernen',
    timerAdjusted: 'Timer angepasst: {minutes} Min.',
    timerAdjustment: 'Timer-Anpassung',

    // Tournament completed modal
    completedModalTitle: 'Turnier abgeschlossen!',
    completedModalMessage: 'Vielen Dank, dass Sie Ihr Turnier auf LorcaHub veranstaltet haben! Wir hoffen, dass alles reibungslos verlaufen ist.',
    completedModalFeedback: 'Fragen oder Feedback? Besuchen Sie uns auf Discord!',
    joinDiscord: 'Discord beitreten',
    viewTournament: 'Turnier ansehen',
  },

  // Matches table component
  matches: {
    noMatches: 'Keine Matches für diese Runde',

    // Warnings
    pairingErrorTitle: 'Paarungsfehler erkannt',
    pairingErrorMessage: 'Ein oder mehrere Spieler erscheinen in mehreren Matches dieser Runde. Dies sollte nicht passieren. Betroffene Spieler sind unten hervorgehoben.',
    missingPlayersTitle: 'Spieler ohne Match in dieser Runde',
    missingPlayersMessage: '{count} genehmigte(r) Spieler hat/haben kein Match in dieser Runde zugewiesen:',

    // Table headers
    table: 'Tisch',
    match: 'Spiel',
    player1: 'Spieler 1',
    vs: 'VS',
    player2: 'Spieler 2',
    result: 'Ergebnis',
    status: 'Status',
    actions: 'Aktionen',

    // Match statuses
    completed: 'Abgeschlossen',
    inProgress: 'Läuft',
    pending: 'Ausstehend',

    // Result types
    bye: 'Bye',
    draw: 'Unentschieden',
    forfeit: 'Aufgabe',

    // Deleted user
    deletedUser: '[Gelöschter Benutzer]',

    // Actions
    editMatch: 'Match bearbeiten',
    viewIncidents: 'Vorfälle anzeigen',
    callJudge: 'Schiedsrichter rufen',
    reportResult: 'Ergebnis melden',
    reportResultButton: 'Ergebnis',
    overrideResult: 'Ergebnis überschreiben',
    overrideResultButton: 'Überschreiben',

    // Edit match modal
    tableNumber: 'Tischnummer',
    selectPlayer: '-- Spieler auswählen --',
    byeOption: '-- Bye (kein Gegner) --',
    player: 'Spieler',
    warning: 'Warnung',
    editWarning: 'Matches können nur vor der Veröffentlichung der Runde bearbeitet werden.',
    edit: 'Bearbeiten',
    editing: 'Bearbeite...',
    editSuccess: 'Match erfolgreich bearbeitet',
    editError: 'Fehler beim Bearbeiten des Matches',
    selectPlayer1: 'Bitte wählen Sie Spieler 1 aus',
    playersMustBeDifferent: 'Die beiden Spieler müssen unterschiedlich sein',
    viewDecklistButton: 'Deckliste ansehen',

    // Time extension
    addTimeExtension: 'Zeit hinzufügen',
    timeExtensionGranted: 'Zeitverlängerung von {minutes} Minuten gewährt',
    timeExtensionError: 'Fehler beim Hinzufügen der Zeit',
    invalidTimeExtension: 'Bitte wählen Sie eine gültige Zeitverlängerung (1-60 Minuten)',
    currentExtension: 'Aktuelle Verlängerung',
    selectTimeExtension: 'Zeit zum Hinzufügen auswählen',
    customTimeExtension: 'Oder benutzerdefinierte Minuten eingeben (1-60)',
    cancel: 'Abbrechen',
    adding: 'Hinzufügen...',
    addTime: 'Zeit hinzufügen',
  },

  // Result modal component
  result: {
    title: 'Ergebnis melden',
    editTitle: 'Ergebnis bearbeiten',
    tableNumber: 'Tisch {number}',
    currentResult: 'Aktuelles Ergebnis: {result}',
    reportedBy: 'Gemeldet von: {name}',
    judgeEditWarning: 'Als Schiedsrichter/Organisator können Sie das von Spielern gemeldete Ergebnis korrigieren.',

    // Match format
    matchFormat: 'Match-Format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Game selection
    selectWinner: 'Wählen Sie den Gewinner jedes Spiels',
    currentScore: 'Aktueller Stand: {p1}-{p2}-{draws}',
    game: 'Spiel {number}',
    draw: 'Unentschieden',

    // Forfeit
    orDeclareForfeit: 'oder eine Aufgabe erklären',
    declareForfeit: 'Aufgabe erklären',
    forfeitHelp: 'Ein Spieler ist nicht erschienen oder hat aufgegeben? Wählen Sie den Gewinner durch Aufgabe.',
    forfeit: 'Aufgabe',

    // Edit reason
    editReason: 'Grund für Bearbeitung',
    editReasonRequired: 'Grund für Bearbeitung *',
    editReasonPlaceholder: 'Z.B. Eingabefehler, Spielerbeschwerde...',

    // Buttons
    cancel: 'Abbrechen',
    submit: 'Ergebnis speichern',
    update: 'Ergebnis aktualisieren',
    submitting: 'Speichern...',

    // Messages
    success: 'Ergebnis erfolgreich gespeichert',
    error: 'Fehler beim Speichern des Ergebnisses',
    updateSuccess: 'Ergebnis erfolgreich aktualisiert',
    updateError: 'Fehler beim Aktualisieren des Ergebnisses',
    reasonRequired: 'Bitte geben Sie einen Grund für die Bearbeitung an',
    invalidResult: 'Ungültiges Ergebnis. Bitte überprüfen Sie Ihre Auswahl.',

    // Result types
    bye: 'Freilos',
    drawResult: 'Unentschieden',
    forfeitResult: 'Aufgabe',
  },

  // Standings table component
  standings: {
    noStandings: 'Keine Rangliste verfügbar',
    afterFirstMatch: 'Die Rangliste erscheint nach dem ersten Match',

    // Tabs (for Hybrid tournaments)
    roundsStandingsTab: 'Runden Rangliste',
    roundsStandingsTabShort: 'Runden',
    playoffStandingsTab: 'Playoff Rangliste',
    playoffStandingsTabShort: 'Playoff',
    finalStandingsTab: 'Endrangliste',
    finalStandingsTabShort: 'Final',
    remainingStandings: 'Restliche Rangliste',
    individualStandingsTab: 'Einzelrangliste',
    individualStandingsTabShort: 'Spieler',

    // Headers
    rank: 'Rang',
    player: 'Spieler',
    points: 'Punkte',
    record: 'S-N-U',
    recordSE: 'S-N',
    gamesRecord: 'Spiele',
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
    active: 'Aktiv',
    dropped: 'Ausgeschieden',

    // Legend
    legend: 'Tiebreaker-Legende:',
    omwDescription: 'Siegprozentsatz Ihrer Gegner (mindestens 33,33% pro Gegner)',
    gwDescription: 'Gewonnene Spiele in Prozent (mindestens 33,33%)',
    ogwDescription: 'Spiel-Siegprozentsatz Ihrer Gegner',
    tiebreakOrder: 'Bei Punktegleichstand wird die Rangliste bestimmt durch OMW%, dann GW%, dann OGW%',
  },

  // Team standings (for inter-team tournaments)
  teamStandings: {
    team: 'Team',
    members: 'Teilnehmer',
    avgPlacement: 'Durchschn. Platzierung',
    avgPoints: 'Durchschn. Punkte',
    noTeams: 'Keine Teams mit 2+ teilnehmenden Mitgliedern',
    tab: 'Team-Rangliste',
    tabShort: 'Teams',
    podiumTitle: 'Team Podium',
    minParticipantsNote: 'Es werden nur Teams mit mindestens 2 Turnierteilnehmern angezeigt.',
    ourResults: 'Unsere Ergebnisse',
  },

  // Match incidents component
  incidents: {
    callJudge: 'Schiedsrichter rufen',
    matchIncidents: 'Match-Vorfälle',
    match: 'Match',
    player1: 'Spieler 1',
    player2: 'Spieler 2',
    reportedIncidents: 'Gemeldete Vorfälle ({count})',
    resolveAll: 'Alle lösen',
    noUnresolvedIncidents: 'Keine ungelösten Vorfälle für dieses Match',
    describeIssue: 'Beschreiben Sie das aufgetretene Problem',
    placeholder: 'Z.B.: Mein Gegner hat eine verbotene Karte gespielt, es gibt eine Regeluneinigkeit, etc.',
    characterCount: '{current}/500 Zeichen',
    noteLabel: 'Hinweis',
    noteText: 'Ihre Meldung wird für Schiedsrichter und Organisatoren sichtbar sein. Ein Schiedsrichter wird Sie bald kontaktieren, um das Problem zu lösen.',
    sending: 'Senden...',
    reportIncident: 'Vorfall melden',
    mustBePlayer: 'Sie müssen ein Spieler in diesem Match sein, um einen Vorfall zu melden',
    resolveTitle: 'Vorfälle lösen',
    resolveMessage: 'Sind Sie sicher, dass Sie alle Vorfälle für dieses Match lösen möchten? Diese Aktion markiert alle Vorfälle als gelöst.',
    resolveConfirm: 'Lösen',
    createSuccess: 'Vorfall erfolgreich gemeldet. Ein Schiedsrichter wird benachrichtigt.',
    createError: 'Fehler beim Melden des Vorfalls',
    resolveSuccess: 'Vorfall(e) erfolgreich gelöst',
    resolveError: 'Fehler beim Lösen der Vorfälle',
  },

  // Podium component
  podium: {
    title: 'Podium',
    points: '{points} Pkt',
  },

  // Bracket component
  bracket: {
    noEliminationYet: 'Noch keine Ausscheidungsrunden',
    eliminationBracket: 'Ausscheidungsturnier',
    bye: 'Bye',
    forfeit: 'Aufgabe',
    draw: 'Unentschieden',
    notStartedYet: 'Das Bracket wird verfügbar sein, sobald die erste Runde gestartet ist',
    waitForOrganizer: 'Bitte warten Sie, bis der Organisator die erste Ausscheidungsrunde startet.',
  },

  // Tournament admin page
  admin: {
    // Page metadata
    pageTitle: 'Turnierverwaltung',
    backToTournament: '← Zurück zum Turnier',

    // Tabs
    participantsTab: 'Teilnehmer',
    roundsTab: 'Runden',
    bracketTab: 'Turnierbaum',
    staffTab: 'Personal',
    historyTab: 'Verlauf',
    permissionsTab: 'Berechtigungen',
    settingsTab: 'Einstellungen & Aktionen',

    // Settings
    publicDecklists: 'Öffentliche Decklists',
    publicDecklistsDescription: 'Decklists für alle Teilnehmer während des Turniers sichtbar machen',
    publicColors: 'Öffentliche Farben',
    publicColorsDescription: 'Deck-Farben für alle Teilnehmer während des Turniers sichtbar machen',
    publicStandings: 'Sichtbare Rangliste',
    publicStandingsDescription: 'Die Rangliste während des Turniers für Spieler und Zuschauer anzeigen. Das Staff-Team sieht sie immer, und nach Turnierende wird sie für alle sichtbar.',
    liveStandings: 'Live-Rangliste',
    liveStandingsDescription: 'Die Rangliste nach jedem Match aktualisieren. Wenn deaktiviert, wird sie erst aktualisiert, wenn alle Matches der Runde beendet sind. Das gilt auch für das Staff-Team.',
    tools: 'Werkzeuge',
    quickOptions: 'Schnelloptionen',
    publicTournament: 'Öffentliches Turnier',
    publicTournamentDescription: 'Das Turnier wird für alle in der Turnierliste der Website sichtbar sein',
    broadcastMessageTitle: 'Broadcast-Nachricht',

    // Actions
    actions: 'Aktionen',
    view: 'Ansehen',
    edit: 'Bearbeiten',
    duplicate: 'Duplizieren',
    publish: 'Anmeldungen öffnen',
    start: 'Starten',
    cancelStart: 'Start abbrechen',
    startTopCut: 'Top Cut starten',
    cancel: 'Abbrechen',
    judgeViewMode: 'Anzeigemodus (Schiedsrichter)',

    // Recalculate standings
    recalculateStandings: 'Rangliste neu berechnen',
    recalculateStandingsTooltip: 'Neuberechnung der Rangliste erzwingen',
    standingsRecalculated: 'Rangliste erfolgreich neu berechnet',
    recalculateError: 'Fehler bei der Neuberechnung der Rangliste',

    // Broadcast message
    broadcastMessage: 'Broadcast-Nachricht',
    broadcastMessageButton: 'Broadcast-Nachricht',
    broadcastMessageDescription: 'Diese Nachricht wird für alle Teilnehmer sichtbar sein',
    broadcastMessagePlaceholder: 'Beispiel: Turnier endet heute Abend, Fortsetzung morgen um 20 Uhr',
    broadcastMessageUpdated: 'Broadcast-Nachricht aktualisiert',
    broadcastMessageError: 'Fehler beim Aktualisieren der Nachricht',
    characters: 'Zeichen',
    clearMessage: 'Nachricht löschen',
    save: 'Speichern',
    saving: 'Speichern...',

    // Staff section
    tournamentOrganizerTitle: 'Turnierveranstalter',
    you: '(Sie)',
    organizerResponsibilities: 'Verantwortlich für die Organisation',
    headJudgeTitle: 'Hauptschiedsrichter',
    headJudgeResponsibilities: 'Chefschiedsrichter des Turniers',
    judgesTitle: 'Schiedsrichter',

    // Participants section
    decklistVisibility: 'Sichtbarkeit der Decklisten',
    decklistVisibilityHelp: 'Hauptschiedsrichter und genehmigte Schiedsrichter können die Decklisten der registrierten Spieler einsehen.',
    refreshDecklists: 'Listen aktualisieren',
    searchParticipants: 'Teilnehmer suchen...',
    filterAll: 'Alle',
    filterPending: 'Ausstehend',
    filterWaitlisted: 'Warteliste',
    filterNotCheckedIn: 'Nicht eingecheckt',
    filterNoDeck: 'Kein Deck',
    filterNoColors: 'Keine Farben',
    refreshHistory: 'Verlauf aktualisieren',
    droppedAfterRound: 'Ausgeschieden',
    registeredOn: 'Registriert am',
    note: 'Hinweis: ',
    staffNote: 'Staff: ',
    staffNotesButton: 'Staff-Notizen',
    staffNotesTitle: 'Staff-Notizen',
    staffNotesDescription: 'Diese Notiz ist für alle Turnier-Mitarbeiter sichtbar',
    staffNotesPlaceholder: 'Notiz über diesen Teilnehmer hinzufügen...',
    staffNotesUpdated: 'Staff-Notizen aktualisiert',
    staffNotesError: 'Fehler beim Aktualisieren der Staff-Notizen',
    staffNotesClear: 'Notiz löschen',
    filterHasNote: 'Mit Notiz',
    filterHasStaffNote: 'Mit Staff-Notiz',
    viewDecklist: 'Deckliste ansehen',
    dropFromTournament: 'Vom Turnier zurückziehen',
    cancelDrop: 'Drop rückgängig machen',
    recentDropsTitle: 'Spieler, die diese Runde aufgegeben haben',
    recentDropsDescription: 'Diese Spieler können wieder ins Turnier aufgenommen werden.',
    approve: 'Genehmigen',
    reject: 'Ablehnen',
    waitlist: 'Auf Warteliste setzen',
    remove: 'Entfernen',
    noParticipants: 'Noch keine Teilnehmer',

    // Toast messages - Success
    participantApproved: 'Teilnehmer genehmigt',
    participantRejected: 'Teilnehmer abgelehnt',
    participantWaitlisted: 'Spieler auf Warteliste gesetzt',
    participantRemoved: 'Teilnehmer entfernt',
    playerDropped: 'Spieler vom Turnier zurückgezogen',
    playerUndropped: 'Spieler-Drop wurde rückgängig gemacht',
    tournamentStarted: 'Turnier gestartet',
    tournamentCancelled: 'Turnier abgesagt',
    tournamentPublished: 'Anmeldungen geöffnet',
    topCutStarted: 'Top Cut erfolgreich gestartet',

    // Toast messages - Errors
    noAccess: 'Sie haben keinen Zugriff auf diese Seite',
    approvalError: 'Fehler beim Genehmigen',
    rejectionError: 'Fehler beim Ablehnen',
    waitlistError: 'Fehler beim Setzen auf die Warteliste',
    removalError: 'Fehler beim Entfernen',
    dropError: 'Fehler beim Zurückziehen',
    undropError: 'Fehler beim Rückgängigmachen des Drops',
    startError: 'Fehler beim Starten',
    cancelStartError: 'Fehler beim Abbrechen des Starts',
    cannotCancelStartWithRounds: 'Start kann nicht abgebrochen werden: Runden wurden bereits generiert',
    cancelError: 'Fehler beim Absagen',
    publishError: 'Fehler beim Öffnen der Anmeldungen',
    topCutStartError: 'Fehler beim Starten des Top Cut',
    updateError: 'Fehler beim Aktualisieren',
    noApprovedPlayers: 'Keine genehmigten Spieler zum Starten des Turniers',
    minimumTwoPlayers: 'Mindestens 2 genehmigte Spieler erforderlich',
    tournamentNotFound: 'Turnier nicht gefunden',

    // Dialogs
    publishDialog: {
      title: 'Anmeldungen öffnen',
      message: 'Sind Sie sicher, dass Sie die Anmeldungen öffnen möchten? Spieler können sich dann für das Turnier anmelden.',
      confirm: 'Anmeldungen öffnen',
      cancel: 'Abbrechen',
    },
    startDialog: {
      title: 'Turnier starten',
      message: 'Sind Sie sicher, dass Sie das Turnier starten möchten? Die Registrierung wird geschlossen und Sie können sie nicht mehr ändern.',
      confirm: 'Starten',
      cancel: 'Abbrechen',
    },
    startWithExclusionsDialog: {
      title: 'Spieler nicht eingecheckt',
      message: 'Die folgenden Spieler haben nicht eingecheckt und werden vom Turnier ausgeschlossen:',
      confirm: 'Trotzdem starten',
      cancel: 'Abbrechen',
    },
    cancelStartDialog: {
      title: 'Start abbrechen',
      message: 'Sind Sie sicher, dass Sie den Turnierstart abbrechen möchten? Das Turnier wird wieder veröffentlicht und die Registrierung wird wieder geöffnet.',
      confirm: 'Start abbrechen',
      cancel: 'Zurück',
    },
    cancelDialog: {
      title: 'Turnier absagen',
      message: 'Sind Sie sicher, dass Sie das Turnier absagen möchten? Diese Aktion ist unwiderruflich.',
      confirm: 'Ja, absagen',
      cancel: 'Nein, behalten',
    },
    approveDialog: {
      title: 'Teilnehmer genehmigen',
      message: 'Sind Sie sicher, dass Sie diesen Teilnehmer genehmigen möchten?',
      confirm: 'Genehmigen',
      cancel: 'Abbrechen',
      overwriteStreamUrl: 'Turnier-Stream-Link mit dem des Streamers überschreiben',
    },
    rejectDialog: {
      title: 'Teilnehmer ablehnen',
      message: 'Sind Sie sicher, dass Sie diesen Teilnehmer ablehnen möchten?',
      confirm: 'Ablehnen',
      cancel: 'Abbrechen',
    },
    removeDialog: {
      title: 'Teilnehmer entfernen',
      message: 'Sind Sie sicher, dass Sie diesen Teilnehmer entfernen möchten?',
      confirm: 'Entfernen',
      cancel: 'Abbrechen',
    },
    dropDialog: {
      title: 'Vom Turnier zurückziehen',
      message: 'Sind Sie sicher, dass Sie diesen Spieler vom Turnier zurückziehen möchten? Diese Aktion ist unwiderruflich. Alle ausstehenden Matches werden als Forfeit gewertet und der Spieler bleibt in der Rangliste, wird aber als ausgeschieden markiert.',
      confirm: 'Zurückziehen',
      cancel: 'Abbrechen',
    },
    topCutDialog: {
      title: 'Top Cut starten',
      message: 'Alle Schweizer Runden sind abgeschlossen. Möchten Sie das Ausscheidungsturnier mit den besten {size} Spielern basierend auf der Rangliste starten?',
      confirm: 'Top Cut starten',
      cancel: 'Abbrechen',
    },

    // Permissions table
    permissionsTitle: 'Berechtigungstabelle',
    permissionsNote: 'Hinweis:',
    permissionsNoteText: 'Die oben gezeigten Berechtigungen basieren auf der aktuellen Code-Analyse. Schiedsrichter haben nur Lesezugriff auf die Turnierverwaltungsseite.',
    permissionsTable: {
      action: 'Aktion',
      creatorAdmin: 'Ersteller / Admin',
      headJudge: 'Hauptschiedsrichter',
      judge: 'Schiedsrichter',
      // Simplified permissions
      fullManagement: 'Volle Verwaltung (bearbeiten, veröffentlichen, starten, abbrechen, löschen, Staff & Teilnehmer verwalten)',
      roundsAndMatches: 'Runden verwalten und Matches bearbeiten',
      publishDecklistsAndTimer: 'Decklisten veröffentlichen, Timer starten',
      resultsAndOverride: 'Ergebnisse eingeben und ändern',
      reportResultsOnly: 'Ergebnisse eingeben (ohne Änderung)',
      timeExtension: 'Zeitverlängerung hinzufügen',
      viewDecklistsDuringTournament: 'Decklisten ansehen (während des Turniers)',
      viewAdminPage: 'Admin-Seite, Verlauf, Rangliste ansehen',
      // Legacy keys kept for compatibility
      tournamentManagement: 'Turnierverwaltung',
      createTournament: 'Turnier erstellen',
      editTournament: 'Turnier bearbeiten',
      deleteTournament: 'Turnier löschen',
      publishTournament: 'Anmeldungen öffnen',
      startTournament: 'Turnier starten',
      cancelTournamentDraft: 'Turnier abbrechen (Entwurf/Veröffentlicht)',
      cancelTournamentOngoing: 'Turnier abbrechen (Laufend)',
      cancelStart: 'Start abbrechen',
      editPublishStart: 'Turnier bearbeiten, veröffentlichen, starten, abbrechen',
      publishDecklists: 'Decklisten veröffentlichen',
      manageStaff: 'Staff verwalten (hinzufügen/entfernen)',
      participantManagement: 'Teilnehmerverwaltung',
      manageParticipants: 'Genehmigen, ablehnen, entfernen, aufgeben, einchecken',
      approveParticipant: 'Teilnehmer genehmigen',
      rejectParticipant: 'Teilnehmer ablehnen',
      waitlistParticipant: 'Teilnehmer auf Warteliste setzen',
      removeParticipant: 'Teilnehmer entfernen',
      dropPlayer: 'Spieler aufgeben',
      manualCheckIn: 'Manueller Check-in (wenn Deck nicht erforderlich)',
      cancelCheckIn: 'Check-in abbrechen',
      roundManagement: 'Rundenverwaltung',
      manageRounds: 'Runden generieren, veröffentlichen, löschen, Spiele bearbeiten',
      generateRounds: 'Runden generieren',
      publishRounds: 'Runden veröffentlichen',
      deleteRounds: 'Runden löschen',
      editMatches: 'Spiele bearbeiten',
      startTimer: 'Timer starten',
      addTimeExtension: 'Zeitverlängerung hinzufügen',
      resultReporting: 'Ergebniseingabe',
      reportResults: 'Ergebnisse eingeben',
      overrideResults: 'Abgeschlossene Ergebnisse überschreiben',
      consultation: 'Konsultation',
      viewDecklists: 'Decklisten anzeigen',
      viewDecklistsCompleted: 'Decklisten anzeigen (abgeschlossenes Turnier)',
      viewHistory: 'Verlauf anzeigen',
      viewStandings: 'Rangliste anzeigen',
      viewAll: 'Verlauf, Rangliste, Decklisten (nach Turnier), Verwaltungsseite',
    },
  },

  // Result modal
  resultModal: {
    // Titles
    reportResult: 'Ergebnis melden',
    editResult: 'Ergebnis bearbeiten',
    table: 'Tisch',

    // Current result section
    currentResult: 'Aktuelles Ergebnis:',
    winner: 'Gewinner',
    reportedBy: 'Gemeldet von:',

    // Override section
    overrideCheckbox: 'Bestehendes Ergebnis überschreiben',
    overrideHelp: 'Als Schiedsrichter/Organisator können Sie das gemeldete Ergebnis korrigieren',
    overrideReasonLabel: 'Grund für die Überschreibung',
    overrideReasonRequired: 'Grund für die Überschreibung *',
    overrideReasonPlaceholder: 'Z.B.: Eingabefehler, Spielerbeschwerde...',

    // Format section
    matchFormat: 'Match-Format',
    bestOf1: 'Best of 1',
    bestOf3: 'Best of 3',
    bestOf5: 'Best of 5',

    // Elimination warning
    eliminationWarning: 'Ausscheidungsmatch',
    eliminationWarningMessage: 'Dieses Match kann nicht unentschieden enden. Ein Spiel kann unentschieden sein, aber das Match muss einen Gewinner haben.',

    // Game selection
    selectWinner: 'Wählen Sie den Gewinner jedes Spiels',
    currentScore: 'Aktueller Punktestand: {score}',
    game: 'Spiel {number}',
    draw: 'Unentschieden',
    you: '(Sie)',

    // Forfeit section
    orDeclare: 'oder ein Forfeit erklären',
    declareForfeit: 'Forfeit erklären',
    forfeitHelp: 'Ein Spieler ist nicht erschienen oder hat aufgegeben? Klicken Sie auf seinen Namen, um seine Niederlage durch Forfeit zu erklären.',
    forfeit: 'Forfeit',

    // Actions
    cancel: 'Abbrechen',
    submit: 'Ergebnis melden',
    submitEdit: 'Ergebnis bearbeiten',
    submitting: 'Speichern...',

    // Toast messages
    successReport: 'Ergebnis erfolgreich gemeldet',
    successEdit: 'Ergebnis erfolgreich bearbeitet',
    errorReport: 'Fehler beim Melden des Ergebnisses',
    errorEdit: 'Fehler beim Bearbeiten des Ergebnisses',
    errorReasonRequired: 'Bitte geben Sie einen Grund für die Überschreibung an',
    errorInvalidResult: 'Ungültiges Ergebnis. Bitte überprüfen Sie Ihre Auswahl.',

    // Validation messages
    validation: {
      tooManyGames: 'Zu viele Spiele gespielt',
      winsExceedRequired: '{wins} Siege reichen aus',
      noDrawAfterWin: 'Kein Unentschieden nach entscheidendem Sieg möglich',
      onlyOneDrawAllowed: 'Nur ein Unentschieden pro Match erlaubt',
      matchIncomplete: 'Match unvollständig - Timer nicht abgelaufen',
      noDrawInElimination: 'Kein Unentschieden in K.O.-Runde',
      availableWhenExpired: 'Dieses Ergebnis ist verfügbar, wenn der Timer abläuft',
      timerExpired: 'Timer abgelaufen - alle Ergebnisse sind verfügbar',
      timerRunning: 'Timer läuft - einige Ergebnisse erfordern abgelaufenen Timer',
    },
  },

  // Registration modal
  registrationModal: {
    // Title
    title: 'Turnieranmeldung',

    // Warnings
    waitlistWarning: 'Das Turnier ist voll. Sie werden auf die Warteliste gesetzt.',
    waitlistWarningStrong: 'Achtung:',
    fullWarning: 'Alle Spielerplätze (einschließlich Warteliste) sind belegt. Sie können sich als Schiedsrichter oder Streamer anmelden.',
    fullWarningStrong: 'Turnier voll:',
    headJudgeWarning: 'Sie sind bereits Hauptschiedsrichter dieses Turniers. Sie können sich nicht als Schiedsrichter anmelden.',
    headJudgeWarningStrong: 'Hauptschiedsrichter:',

    // Role section
    roleLabel: 'Rolle',
    roleRequired: 'Rolle *',
    playerRole: 'Spieler',
    playerDescription: 'Am Turnier als Spieler teilnehmen',
    judgeRole: 'Schiedsrichter',
    judgeDescription: 'Turnierspiele schiedsrichtern',
    streamerRole: 'Streamer',
    streamerDescription: 'Das Turnier streamen',
    fullBadge: '(Voll)',
    headJudgeBadge: '(Hauptschiedsrichter)',

    // Stream URL section
    streamUrlLabel: 'Stream-URL',
    streamUrlRequired: 'Stream-URL *',
    streamUrlPlaceholder: 'https://twitch.tv/ihr-kanal',
    streamUrlHelp: 'URL Ihres Twitch-, YouTube- oder anderen Streaming-Plattform-Kanals',

    // Notes section
    notesLabel: 'Anmerkungen',
    notesPlaceholder: 'Zusätzliche Informationen...',
    notesHelp: 'Zusätzliche Informationen für den Organisator (Verfügbarkeit, Präferenzen, usw.).',
    notesDeckWarning: 'Geben Sie hier nicht Ihre Deckliste ein.',

    // Actions
    cancel: 'Abbrechen',
    register: 'Anmelden',
    registering: 'Anmeldung...',

    // Colors section (when requireColors is enabled)
    colorsLabel: 'Deck-Farben',
    colorsHelp: 'Wählen Sie 1 oder 2 Farben, die zu Ihrem Deck passen',
    selectedColors: 'Ausgewählte Farben',
    colorsAtCheckInTitle: 'Farben beim Check-in erforderlich',
    colorsAtCheckInMessage: 'Sie müssen Ihre Farben beim Check-in vor dem Turnier auswählen. Sie können sie jetzt oder beim Check-in auswählen.',

    // Toast messages
    successRegister: 'Anmeldung erfolgreich!',
    errorRegister: 'Fehler bei der Anmeldung',
    errorDeckRequired: 'Bitte wählen Sie ein Deck',
    errorColorsRequired: 'Bitte wählen Sie mindestens eine Farbe',
    errorStreamUrlRequired: 'Bitte geben Sie Ihre Stream-URL an',

    // Important reminder
    importantLabel: 'Wichtig:',
    rulesReminder: 'Mit Ihrer Anmeldung verpflichten Sie sich, die Turnierregeln einzuhalten. Bitte lesen Sie die vollständige Turnierbeschreibung sorgfältig durch, bevor Sie Ihre Anmeldung bestätigen.',

    // Check-in info (when registering outside check-in period)
    deckAtCheckInTitle: 'Deck beim Check-in erforderlich',
    deckAtCheckInMessage: 'Die Registrierung Ihres Decks ist erforderlich, um einchecken zu können. Sie können es jederzeit nach Ihrer Anmeldung auswählen und ändern.',
    deckModifiableUntilStart: 'Sie können Ihr Deck bis zum Turnierstart ändern.',
  },

  // Check-in
  checkIn: {
    // Modal
    title: 'Check-in',
    confirmPresenceTitle: 'Bestätigen Sie Ihre Anwesenheit',
    confirmPresenceMessage: 'Sie sind dabei, Ihre Teilnahme am Turnier zu bestätigen.',
    deckRequiredTitle: 'Deck erforderlich',
    deckRequiredMessage: 'Sie müssen Ihr Deck für dieses Turnier auswählen. Nach dem Check-in können Sie es nicht mehr ändern.',
    deckRequiredBeforeCheckIn: 'Sie müssen ein Deck auswählen, bevor Sie einchecken können. Schließen Sie dieses Fenster und verwenden Sie die Schaltfläche "Deck auswählen" im Abschnitt "Meine Teilnahme".',
    colorsRequiredTitle: 'Farben erforderlich',
    colorsRequiredBeforeCheckIn: 'Sie müssen Ihre Farben auswählen, bevor Sie einchecken können. Schließen Sie dieses Fenster und verwenden Sie die Schaltfläche "Farben auswählen" im Abschnitt "Meine Teilnahme".',

    // Buttons
    checkInButton: 'Check-in',
    checkingIn: 'Check-in läuft...',

    // Status
    checkedIn: 'Eingecheckt',
    notCheckedIn: 'Nicht eingecheckt',

    // Toast messages
    successCheckIn: 'Check-in erfolgreich!',
    errorCheckIn: 'Fehler beim Check-in',

    // Admin
    manualCheckIn: 'Manueller Check-in',
    adminCheckInSuccess: 'Teilnehmer erfolgreich eingecheckt',
    adminCheckInError: 'Fehler beim manuellen Check-in',
    cancelCheckIn: 'Check-in abbrechen',
    cancelCheckInSuccess: 'Check-in erfolgreich abgebrochen',
    cancelCheckInError: 'Fehler beim Abbrechen des Check-ins',

    // Modify deck
    modifyDeck: 'Deck ändern',
    modifyDeckSuccess: 'Deck erfolgreich aktualisiert',
    modifyDeckError: 'Fehler beim Aktualisieren des Decks',
  },

  // Deck selector
  deckSelector: {
    // Label
    deckLabel: 'Deck',
    deckRequired: 'Deck *',
    deckOptional: 'Deck (optional)',

    // Loading & Error states
    loadingDecks: 'Laden Ihrer Decks...',
    errorLoadingDecks: 'Fehler beim Laden der Decks',

    // No decks found
    noDeckFound: 'Kein kompatibles Deck gefunden',
    noDeckFoundHelp: 'Sie müssen ein Deck im {format}-Format erstellen, um an diesem Turnier teilzunehmen.',
    formatCore: 'CORE',
    formatCoreOrInfinity: 'CORE oder INFINITY',
    formatUnrestricted: 'UNRESTRICTED',

    // Dropdown
    selectDeck: 'Wählen Sie ein Deck',
    validDecks: 'Gültige Decks',
    invalidDecks: 'Ungültige Decks (nicht auswählbar)',

    // Deck info
    invalidDeckWarning: 'Dieses Deck ist für das Turnier nicht gültig',
    coreOnlyHelp: 'Nur gültige Decks im CORE-Format können ausgewählt werden',
    coreAndInfinityHelp: 'Gültige CORE- und INFINITY-Decks können ausgewählt werden',
    unrestrictedHelp: 'Alle Decks können ausgewählt werden, keine Einschränkungen',
    deckModifiableUntilStart: 'Sie können Ihr Deck bis zum Turnierstart ändern.',
    noDeck: 'Kein Deck',

    // Info notice
    deckCopyNotice: 'Hinweis:',
    deckCopyNoticeText: 'Bei der Anmeldung wird eine Kopie Ihres Decks für das Turnier erstellt. Zukünftige Änderungen an Ihrem Deck werden nicht berücksichtigt.',
    deckReselectNotice: 'Wenn Sie dasselbe Deck auswählen, wird die aktuelle Version die für das Turnier registrierte ersetzen.',
  },

  // Tournament history
  history: {
    noActions: 'Noch keine Aktionen aufgezeichnet',
    system: 'System',

    // Action types
    tournamentCreated: 'Turnier erstellt',
    tournamentUpdated: 'Turnier aktualisiert',
    tournamentPublished: 'Anmeldungen geöffnet',
    tournamentStarted: 'Turnier gestartet',
    tournamentStartCancelled: 'Turnierstart abgebrochen',
    tournamentCompleted: 'Turnier abgeschlossen',
    tournamentCancelled: 'Turnier abgesagt',
    roundGenerated: 'Runde {number} generiert',
    roundPublished: 'Runde {number} veröffentlicht',
    roundDeleted: 'Runde {number} gelöscht ({count} Match{plural})',
    timerStarted: 'Timer gestartet - Runde {number}',
    matchEdited: 'Match bearbeitet (Runde {number})',
    resultReported: 'Ergebnis gemeldet (Runde {number}){players}',
    resultOverridden: 'Ergebnis vom Schiedsrichter überschrieben (Runde {number}){players}',
    playerDropped: 'DROP (R{number}) "{name}"',
    playerUndropped: 'UNDROP (R{number}) "{name}"',
    timeExtensionAdded: 'Zeitverlängerung (+{minutes}min) - Runde {number}{players}',

    // Player labels
    player1: 'Spieler 1',
    vs: 'vs',
    bye: 'BYE',

    // Result details
    type: 'Typ',
    reason: 'Grund',
    totalExtension: 'Gesamt',

    // Filters
    filter: 'Filtern',
    filterByType: 'Nach Aktionstyp filtern',
    selectAll: 'Alle',
    selectNone: 'Keine',
    noMatchingActions: 'Keine Aktionen entsprechen den Filtern',
    filterLabels: {
      created: 'Erstellt',
      updated: 'Aktualisiert',
      published: 'Veröffentlicht',
      started: 'Gestartet',
      startCancelled: 'Start abgebrochen',
      roundGenerated: 'Runde generiert',
      roundPublished: 'Runde veröffentlicht',
      roundDeleted: 'Runde gelöscht',
      timerStarted: 'Timer gestartet',
      matchEdited: 'Match bearbeitet',
      resultReported: 'Ergebnis gemeldet',
      resultOverridden: 'Ergebnis überschrieben',
      playerDropped: 'Spieler entfernt',
      playerUndropped: 'Spieler wieder aufgenommen',
      completed: 'Abgeschlossen',
      cancelled: 'Abgebrochen',
      timeExtension: 'Zeitverlängerung',
    },
  },

  // Tournament Guide
  tournamentGuide: {
    title: 'Turnierorganisator-Leitfaden',
    description: 'Erfahren Sie, wie Sie ein Lorcana-Turnier auf LorcaHub erstellen und verwalten',
    subtitle: 'Vollständiger Leitfaden zur erfolgreichen Organisation und Durchführung Ihres Lorcana-Turniers',
    backToTournaments: 'Zurück zu Turnieren',
    tableOfContents: 'Inhaltsverzeichnis',
    tipsLabel: 'Tipps',
    sections: {
      introduction: 'Einführung',
      beforeStarting: 'Bevor Sie beginnen',
      creating: 'Turnier erstellen',
      during: 'Während des Turniers',
      after: 'Nach dem Turnier',
      glossary: 'Glossar',
      faq: 'Häufig gestellte Fragen',
    },
    introduction: {
      paragraphs: [
        'Willkommen beim vollständigen Leitfaden für die Organisation von Lorcana-Turnieren auf LorcaHub!',
        'LorcaHub bietet ein umfassendes Turnierverwaltungssystem mit mehreren Formaten: Schweizer System, Single Elimination und Hybrid.',
        'Dieser Leitfaden bietet Ihnen alle Informationen für ein erfolgreiches Turnier.',
      ],
    },
    beforeStarting: {
      items: [
        { title: 'Format definieren', description: 'Wählen Sie zwischen CORE oder INFINITY.' },
        { title: 'Struktur bestimmen', description: 'Schweizer Runden, Single Elimination oder Hybrid.' },
        { title: 'Match-Format wählen', description: 'Best of 1, 3 oder 5.' },
        { title: 'Logistik planen', description: 'Venue buchen, Dauer berechnen.' },
        { title: 'Team aufbauen (Staff)', description: 'Admins (volle Turnierrechte), Head Judge (Regeln und Decklisten), Judges (unterstützen Head Judge).' }
      ],
    },
    creating: {
      steps: [
        { title: 'Allgemeine Informationen', description: 'Basisinformationen eingeben.', tips: ['Beschreibenden Namen wählen'] },
        { title: 'Turnierkonfiguration', description: 'Spieleinstellungen konfigurieren.', tips: ['Empfehlungstabelle verwenden'] },
        { title: 'Ort und Organisation', description: 'Ort und Staff-Team angeben.', tips: ['Vollständige Adresse verwenden', 'Staff hinzufügen: Admins, Head Judges, Judges'] },
        { title: 'Kapazität und Proxies', description: 'Max. Spieler, Teilnahmegebühr und Proxy-Regeln.', tips: ['Spieler begrenzen', 'Proxies pro Kapitel konfigurieren', '"Deckliste erforderlich (extern)" für physische Turniere mit Papierdeckliste verwenden'] },
        { title: 'Hybrid-Konfiguration', description: 'Top Cut Größe konfigurieren.', tips: ['Top Cut muss Potenz von 2 sein'] },
        { title: 'Präsentation', description: 'Beschreibung und Banner hinzufügen.', tips: ['Banner hochladen für visuelle Identität', 'Preisinformationen einbeziehen'] },
        { title: 'Veröffentlichung', description: 'Turnier veröffentlichen.', tips: ['Alle Einstellungen prüfen'] }
      ],
    },
    during: {
      tasks: [
        { title: 'Turnier starten', description: 'Von Admin-Seite starten.', actions: ['Decks prüfen', 'Spieler bestätigen'] },
        { title: 'Rundenverwaltung', description: 'Jede Runde verwalten.', actions: ['Runde veröffentlichen', 'Timer startet automatisch (falls konfiguriert)'] },
        { title: 'Vorfallmanagement', description: 'Besondere Situationen handhaben.', actions: ['Vorfall-System verwenden'] },
        { title: 'Top Cut', description: 'Eliminationsphase starten.', actions: ['Schweizer Endstand prüfen'] },
        { title: 'Kommunikation', description: 'Klare Kommunikation pflegen.', actions: ['Rundenstart ankündigen'] }
      ],
    },
    after: {
      items: [
        'Turnier beenden',
        'Endstand wird automatisch berechnet',
        'Spieler können Verlauf einsehen',
        'Ergebnisse exportieren',
        'Spielern danken',
      ],
    },
    glossary: {
      terms: [
        { term: 'Schweizer Runden', definition: 'Paarungssystem mit ähnlichen Scores.' },
        { term: 'Single Elimination', definition: 'Bracket-Format mit Ausscheiden.' },
        { term: 'Hybrid', definition: 'Kombination aus Schweizer Runden und Top Cut.' },
        { term: 'Top Cut', definition: 'Eliminationsphase mit Top X Spielern.' },
        { term: 'BYE', definition: 'Spieler spielt nicht, erhält automatischen Sieg.' },
        { term: 'Match Points', definition: '3 für Sieg, 1 für Unentschieden, 0 für Niederlage.' },
        { term: 'OMW%', definition: 'Siegprozentsatz der Gegner.' },
        { term: 'GW%', definition: 'Spielgewinn-Prozentsatz.' },
        { term: 'OGW%', definition: 'Spielgewinn-Prozentsatz der Gegner.' },
        { term: 'Best of 1 (BO1)', definition: 'Ein Spiel entscheidet.' },
        { term: 'Best of 3 (BO3)', definition: 'Erster mit 2 Siegen gewinnt.' },
        { term: 'Best of 5 (BO5)', definition: 'Erster mit 3 Siegen gewinnt.' },
        { term: 'CORE', definition: 'Nur reguläre Set-Karten.' },
        { term: 'INFINITY', definition: 'Alle verfügbaren Karten.' },
        { term: 'Proxies', definition: 'Ersatzkarten. Organisator kann sie verbieten, für alle Kapitel erlauben, oder bestimmte Kapitel auswählen.' },
        { term: 'Turnier-Staff', definition: 'Team: Ersteller (volle Rechte), Admins (gleiche Rechte), Head Judges (Regeln, Decklisten), Judges (unterstützen).' },
        { term: 'Drop', definition: 'Spieler zieht sich zurück.' },
        { term: 'Vorfall', definition: 'Ereignis erfordert Schiedsrichter.' },
        { term: 'Game Loss', definition: 'Strafe: Spielverlust.' },
        { term: 'Match Loss', definition: 'Strafe: Match-Verlust.' },
        { term: 'Deckliste erforderlich (extern)', definition: 'Turnieroption, bei der die Deckliste obligatorisch ist, aber extern von den Admins verwaltet wird (z.B. Papierdeckliste im Laden). Spieler müssen nichts auf LorcaHub registrieren, und Admins können manuelle Teilnehmer ohne Konto hinzufügen.' }
      ],
    },
    faq: {
      questions: [
        { question: 'Wie viele Schweizer Runden?', answer: 'Verwenden Sie die Empfehlungstabelle.' },
        { question: 'Was bei ungerader Spielerzahl?', answer: 'Ein Spieler erhält automatisch BYE.' },
        { question: 'Einstellungen nach Veröffentlichung ändern?', answer: 'Einige Einstellungen können geändert werden.' },
        { question: 'Wie funktionieren Schweizer Paarungen?', answer: 'Spieler mit ähnlichen Scores werden gepaart.' },
        { question: 'Gleichstand?', answer: 'System verwendet Tiebreaker: OMW% > GW% > OGW%.' },
        { question: 'Betrüger handhaben?', answer: 'Vorfall-System verwenden.' },
        { question: 'Wann Top Cut starten?', answer: 'Nach allen Schweizer Runden.' },
        { question: 'Deck während Turnier ändern?', answer: 'Nein, es sei denn explizit erlaubt.' },
        { question: 'Gestartetes Turnier abbrechen?', answer: 'Ja, aber nur Admin kann laufendes Turnier abbrechen.' },
        { question: 'Rundendauer?', answer: '30-40min für BO1, 50-60min für BO3, 80-100min für BO5.' },
        { question: 'Kann ich Teilnehmer ohne Discord-Konto hinzufügen?', answer: 'Ja, wenn keine Deck-Registrierung erforderlich ist, können Sie Teilnehmer manuell von der Admin-Seite hinzufügen. Dies ermöglicht die Anmeldung von Spielern ohne Discord/LorcaHub-Konto, z.B. Kinder. Wenn Farben erforderlich sind (aber nicht das vollständige Deck), können Sie diese beim Hinzufügen angeben.' },
        { question: 'Was ist der Unterschied zwischen "Deck erforderlich" und "Deckliste erforderlich"?', answer: '"Deck erforderlich" zwingt Spieler, ihr vollständiges Deck auf LorcaHub zu registrieren. "Deckliste erforderlich (extern)" bedeutet, dass die Deckliste obligatorisch ist, aber außerhalb von LorcaHub verwaltet wird (z.B. Papierdeckliste im Laden). Mit der externen Option müssen Spieler nichts auf LorcaHub ausfüllen und Admins können manuelle Teilnehmer ohne Konto hinzufügen.' },
      ],
    },
    cta: {
      title: 'Bereit, Ihr Turnier zu erstellen?',
      description: 'Sie haben jetzt alle Informationen für ein erfolgreiches Turnier!',
      button: 'Turnier erstellen',
    },

    discord: {
      title: 'Brauchen Sie Hilfe oder eine Demonstration?',
      description: 'Treten Sie unserem Discord-Server bei, um Fragen zu stellen, eine Demonstration des Turniersystems anzufordern oder sich mit der Organisatoren-Community auszutauschen!',
      button: 'Discord beitreten',
    },
  },

  // Common translations
  // Meine Turniere Seite
  myTournaments: {
    title: 'Meine Turniere',
    description: 'Sehen und verwalten Sie Ihre Turniere',
    createTournament: 'Turnier erstellen',
    createFirstTournament: 'Erstellen Sie Ihr erstes Turnier',
    filters: 'Filter',
    roleFilter: 'Rolle',
    statusFilter: 'Status',
    formatFilter: 'Format',
    allRoles: 'Alle',
    created: 'Erstellt',
    organizer: 'Turnierorganisator',
    headJudge: 'Hauptschiedsrichter',
    participant: 'Teilnehmer',
    noTournaments: 'Sie haben noch keine Turniere',
    noTournamentsWithFilters: 'Keine Turniere entsprechen Ihren Filtern',
    errorLoading: 'Fehler beim Laden der Turniere. Bitte versuchen Sie es erneut.',
    view: 'Ansehen',
    manage: 'Verwalten',
    participantStatuses: {
      pending: 'Ausstehend',
      approved: 'Genehmigt',
      rejected: 'Abgelehnt',
      withdrawn: 'Zurückgezogen',
      waitlisted: 'Warteliste',
    },
  },

  // Export decks
  exportDecks: 'Decks exportieren',
  deckAvailable: 'Deck verfügbar',
  decksAvailable: 'Decks verfügbar',
  exportDecksTop: 'Top (optional)',
  exportDecksTopPlaceholder: 'Alle Spieler',
  exportDecksTopHint: 'Leer lassen, um alle Decks zu exportieren',
  exportDecksTournamentName: 'Turniername (optional)',
  exportDecksTournamentNameHint: 'Wird im Namen jedes Decks angezeigt',
  exportDecksNamePreview: 'Namensformat:',
  exportDecksNoDecks: 'Keine Decks zum Exportieren',
  exporting: 'Exportieren...',
  exportDecksButton: 'Exportieren',

  common: {
    loading: 'Laden...',
    error: 'Fehler',
    retry: 'Erneut versuchen',
    close: 'Schließen',
    cancel: 'Abbrechen',
    confirm: 'Bestätigen',
    save: 'Speichern',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    view: 'Ansehen',
    back: 'Zurück',
    warning: 'Warnung',
  },

  // Manual participants
  manualParticipants: {
    title: 'Manuelle Teilnehmer hinzufügen',
    description: 'Für Spieler ohne Discord/LorcaHub-Konto (z.B. Kinder)',
    buttonText: 'Manuell hinzufügen',
    pseudoPlaceholder: 'Spielername',
    addAnother: 'Weiteren Teilnehmer hinzufügen',
    removeParticipant: 'Entfernen',
    cancel: 'Abbrechen',
    add: 'Hinzufügen',
    adding: 'Hinzufügen...',
    badge: 'Manuell',
    successMessage: '{count} Teilnehmer hinzugefügt',
    errorNoParticipants: 'Bitte fügen Sie mindestens einen Teilnehmer hinzu',
    errorDuplicatePseudo: 'Doppelte Spielernamen gefunden',
    errorColorsRequired: 'Bitte wählen Sie Farben für alle Teilnehmer',
    errorPseudoExists: 'Ein Teilnehmer mit diesem Namen existiert bereits',
    errorTournamentFull: 'Das Turnier ist voll',
    errorGeneric: 'Ein Fehler ist aufgetreten',
    bulkLabel: 'Ein Spielername pro Zeile',
    bulkPlaceholder: 'Spieler1\nSpieler2\nSpieler3',
    participantCount: 'Teilnehmer',
    validate: 'Validieren',
    checkingPseudos: 'Spielernamen werden überprüft...',
    validationTitle: 'Teilnehmervalidierung',
    validationDescription: 'Übereinstimmungen mit bestehenden Konten prüfen',
    validationWarning: 'Einige Spielernamen stimmen mit bestehenden Benutzern überein. Wählen Sie, ob Sie ihr Konto verknüpfen oder einen manuellen Teilnehmer erstellen möchten.',
    originalPseudo: 'Eingegebener Name',
    userAlreadyInTournament: 'Dieser Benutzer ist bereits registriert',
    pseudoAlreadyUsed: 'Dieser Spielername wird bereits verwendet',
    linkAccount: 'Konto verknüpfen',
    keepManual: 'Manuell erstellen',
    newPseudo: 'Neuer Spielername',
    pseudo: 'Spielername',
    colors: 'Farben',
    back: 'Zurück',
    errorUserAlreadyInTournament: 'Dieser Benutzer ist bereits im Turnier registriert',
  },
};
