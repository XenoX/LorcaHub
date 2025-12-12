export const loreCounter = {
  title: 'Lore-Zähler',
  subtitle: 'Verfolge deine Lorcana-Spielstände',

  // Players
  player1Default: 'Ich',
  player2Default: 'Gegner',

  // Actions
  reset: 'Zurücksetzen',
  resetConfirmTitle: 'Zurücksetzen?',
  resetConfirmMessage: 'Die Punktzahlen beider Spieler werden auf 0 zurückgesetzt.',
  leaveConfirmTitle: 'Verlassen?',
  leaveConfirmMessage: 'Möchtest du den Zähler wirklich verlassen?',
  cancel: 'Abbrechen',
  confirm: 'Bestätigen',

  // TOSS
  toss: 'WURF',
  tossTitle: 'Wer beginnt?',
  tossResult: '{player} beginnt!',
  coinHeads: 'Kopf',
  coinTails: 'Zahl',
  close: 'Schließen',

  // History
  history: 'Verlauf',
  historyEmpty: 'Keine Änderungen aufgezeichnet',
  historyEntry: '{player}: {change} (→ {score})',
  clearHistory: 'Verlauf löschen',

  // Settings
  settings: 'Einstellungen',
  orientation: 'Ausrichtung',
  vertical: 'Vertikal',
  horizontal: 'Horizontal',
  sounds: 'Töne',
  soundsEnabled: 'Aktiviert',
  soundsDisabled: 'Deaktiviert',
  theme: 'Thema',
  themeDark: 'Dunkel',
  themeLight: 'Hell',

  // Colors
  color: 'Farbe',
  colorAmber: 'Bernstein',
  colorAmethyst: 'Amethyst',
  colorEmerald: 'Smaragd',
  colorRuby: 'Rubin',
  colorSapphire: 'Saphir',
  colorSteel: 'Stahl',

  // Timer
  timer: 'Timer',
  timerDuration: 'Dauer',
  timerMinutes: '{minutes} Min',
  timerStart: 'Start',
  timerPause: 'Pause',
  timerReset: 'Zurücksetzen',
  timerEnded: 'Zeit abgelaufen!',

  // Keyboard shortcuts
  shortcuts: 'Tastenkürzel',
  shortcutP1Up: 'Spieler 1 +1',
  shortcutP1Down: 'Spieler 1 -1',
  shortcutP2Up: 'Spieler 2 +1',
  shortcutP2Down: 'Spieler 2 -1',
  shortcutReset: 'Zurücksetzen',
  shortcutToss: 'WURF',
  shortcutUndo: 'Rückgängig',
  shortcutRedo: 'Wiederholen',
  shortcutTimer: 'Timer Start/Pause',
  pressKey: 'Taste drücken...',

  // Undo/Redo
  undo: 'Rückgängig',
  redo: 'Wiederholen',

  // Fullscreen
  fullscreen: 'Vollbild',
  exitFullscreen: 'Vollbild beenden',

  // Popup window
  openWindow: 'In Fenster öffnen',
  opacity: 'Transparenz',

  // Player name edit
  editName: 'Name bearbeiten',
  playerName: 'Spielername',

  // Shared session
  createSession: 'Sitzung erstellen',
  shareSession: 'Sitzung teilen',
  shareSessionDesc: 'Andere zum Beitritt einladen',
  shareLink: 'Link teilen',
  copyLink: 'Kopieren',
  linkCopied: 'Kopiert!',
  participants: 'Teilnehmer',
  closeSession: 'Sitzung schließen',
  connected: 'Verbunden',
  disconnected: 'Getrennt',

  // Role selection
  selectRole: 'Rolle auswählen',
  selectRoleDesc: 'Wie möchten Sie teilnehmen?',
  selectRoleFirst: 'Bitte wählen Sie eine Rolle',
  roleCreator: 'Host',
  rolePlayer1: 'Spieler 1',
  rolePlayer1Desc: 'Eigene Punktzahl kontrollieren',
  rolePlayer2: 'Spieler 2',
  rolePlayer2Desc: 'Eigene Punktzahl kontrollieren',
  roleSpectator: 'Zuschauer',
  roleSpectatorDesc: 'Kann beide Punktzahlen ändern (Schiedsrichter)',
  roleTaken: 'Belegt',
  enterPseudo: 'Ihr Name',
  pseudoPlaceholder: 'Namen eingeben',
  pseudoRequired: 'Name ist erforderlich',
  joinSession: 'Sitzung beitreten',

  // Visual controls
  swapPlayers: 'Spieler tauschen',
  streamMode: 'Stream-Modus',
  shareCounter: 'Zähler teilen',

  // Guide page
  guideTitle: 'Lore-Zähler',
  guideSubtitle: 'Verfolge deine Lorcana-Spielstände',
  guideIntro: 'Verfolge deine Lorcana-Spielstände mit Stil und teile mit deinem Gegner.',
  guideHowToTitle: 'Verwendung',
  guideHowToDesc: 'Starte in wenigen einfachen Schritten.',
  guideStep1: 'Öffne den Zähler',
  guideStep2: 'Passe Namen und Farben an',
  guideStep3: 'Nutze +/- für die Punktzahl',
  guideStep4: 'Klicke unten rechts, um Teilnehmer hinzuzufügen',
  guideOpenCounter: 'Zähler öffnen',
  guideFeaturesTitle: 'Funktionen',
  guideFeature1Title: 'Intuitives Zählen',
  guideFeature1Desc: 'Tippen für +1/-1, halten für schnelles Zählen',
  guideFeature2Title: 'Geteilter Modus',
  guideFeature2Desc: 'Teile eine Sitzung in Echtzeit mit deinem Gegner',
  guideFeature3Title: 'Integrierter Timer',
  guideFeature3Desc: 'Konfigurierbarer Spieltimer (Standard 50 Min)',
  guideFeature4Title: 'Zufälliger WURF',
  guideFeature4Desc: 'Bestimme mit Animation, wer beginnt',
  guideFeature5Title: 'Verlauf',
  guideFeature5Desc: 'Rückgängig/Wiederholen und alle Änderungen anzeigen',
  guideFeature6Title: 'Spieler tauschen',
  guideFeature6Desc: 'Anzeigereihenfolge umkehren (Zuschauermodus)',
  guideFeature7Title: 'Multi-Ausrichtung',
  guideFeature7Desc: 'Vertikal oder horizontal nach Belieben',
  guideFeature8Title: 'Stream-Modus',
  guideFeature8Desc: 'Optimierte Anzeige für OBS und Streaming',
  guideUseCasesTitle: 'Anwendungsfälle',
  guideUseCase1: 'Lokale Spiele von Angesicht zu Angesicht',
  guideUseCase2: 'Online-Spiele mit Link-Sharing',
  guideUseCase3: 'Streaming und Turnier-Schiedsrichter',
  guideUseCase4: 'Solo-Training',

  // Disconnection modal
  disconnectedTitle: 'Verbindung verloren',
  disconnectedMessage: 'Du wurdest von der geteilten Sitzung getrennt.',
  reconnect: 'Erneut verbinden',
  newSharedSession: 'Neue geteilte Sitzung',
  newLocalSession: 'Lokal fortfahren',
  backToSite: 'Zurück zur Website',

  // Reconnecting modal
  reconnectingTitle: 'Verbindung wird wiederhergestellt...',
  reconnectingMessage: 'Versuche, die Verbindung zur Sitzung wiederherzustellen.',
  reconnectingAttempt: 'Versuch {attempt}/{max}',

  // Kicked modal
  kickedTitle: 'Aus der Sitzung entfernt',
  kickedMessage: 'Sie wurden von einem Administrator aus der Sitzung entfernt.',
};
