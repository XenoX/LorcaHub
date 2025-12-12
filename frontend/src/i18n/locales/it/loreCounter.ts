export const loreCounter = {
  title: 'Contatore di Lore',
  subtitle: 'Tieni traccia dei punteggi delle partite di Lorcana',

  // Players
  player1Default: 'Io',
  player2Default: 'Avversario',

  // Actions
  reset: 'Reset',
  resetConfirmTitle: 'Reset?',
  resetConfirmMessage: 'I punteggi di entrambi i giocatori saranno azzerati.',
  leaveConfirmTitle: 'Uscire?',
  leaveConfirmMessage: 'Sei sicuro di voler uscire dal contatore?',
  cancel: 'Annulla',
  confirm: 'Conferma',

  // TOSS
  toss: 'TOSS',
  tossTitle: 'Chi inizia?',
  tossResult: '{player} inizia!',
  coinHeads: 'Testa',
  coinTails: 'Croce',
  close: 'Chiudi',

  // History
  history: 'Cronologia',
  historyEmpty: 'Nessuna modifica registrata',
  historyEntry: '{player}: {change} (→ {score})',
  clearHistory: 'Cancella cronologia',

  // Settings
  settings: 'Impostazioni',
  orientation: 'Orientamento',
  vertical: 'Verticale',
  horizontal: 'Orizzontale',
  sounds: 'Suoni',
  soundsEnabled: 'Attivati',
  soundsDisabled: 'Disattivati',
  theme: 'Tema',
  themeDark: 'Scuro',
  themeLight: 'Chiaro',

  // Colors
  color: 'Colore',
  colorAmber: 'Ambra',
  colorAmethyst: 'Ametista',
  colorEmerald: 'Smeraldo',
  colorRuby: 'Rubino',
  colorSapphire: 'Zaffiro',
  colorSteel: 'Acciaio',

  // Timer
  timer: 'Timer',
  timerDuration: 'Durata',
  timerMinutes: '{minutes} min',
  timerStart: 'Avvia',
  timerPause: 'Pausa',
  timerReset: 'Reset',
  timerEnded: 'Tempo scaduto!',

  // Keyboard shortcuts
  shortcuts: 'Scorciatoie da tastiera',
  shortcutP1Up: 'Giocatore 1 +1',
  shortcutP1Down: 'Giocatore 1 -1',
  shortcutP2Up: 'Giocatore 2 +1',
  shortcutP2Down: 'Giocatore 2 -1',
  shortcutReset: 'Reset',
  shortcutToss: 'TOSS',
  shortcutUndo: 'Annulla',
  shortcutRedo: 'Ripeti',
  shortcutTimer: 'Avvia/Pausa timer',
  pressKey: 'Premi un tasto...',

  // Undo/Redo
  undo: 'Annulla',
  redo: 'Ripeti',

  // Fullscreen
  fullscreen: 'Schermo intero',
  exitFullscreen: 'Esci da schermo intero',

  // Popup window
  openWindow: 'Apri in finestra',
  opacity: 'Opacità',

  // Player name edit
  editName: 'Modifica nome',
  playerName: 'Nome giocatore',

  // Shared session
  createSession: 'Crea sessione',
  shareSession: 'Condividi sessione',
  shareSessionDesc: 'Invita altri a partecipare',
  shareLink: 'Link di condivisione',
  copyLink: 'Copia',
  linkCopied: 'Copiato!',
  participants: 'Partecipanti',
  closeSession: 'Chiudi sessione',
  connected: 'Connesso',
  disconnected: 'Disconnesso',

  // Role selection
  selectRole: 'Seleziona il tuo ruolo',
  selectRoleDesc: 'Come vuoi partecipare?',
  selectRoleFirst: 'Seleziona un ruolo',
  roleCreator: 'Host',
  rolePlayer1: 'Giocatore 1',
  rolePlayer1Desc: 'Controlla il tuo punteggio',
  rolePlayer2: 'Giocatore 2',
  rolePlayer2Desc: 'Controlla il tuo punteggio',
  roleSpectator: 'Spettatore',
  roleSpectatorDesc: 'Può modificare entrambi i punteggi (modalità arbitro)',
  roleTaken: 'Occupato',
  enterPseudo: 'Il tuo nome',
  pseudoPlaceholder: 'Inserisci il tuo nome',
  pseudoRequired: 'Il nome è obbligatorio',
  joinSession: 'Unisciti alla sessione',

  // Visual controls
  swapPlayers: 'Inverti giocatori',
  streamMode: 'Modalità stream',
  shareCounter: 'Condividi contatore',

  // Guide page
  guideTitle: 'Contatore di Lore',
  guideSubtitle: 'Tieni traccia dei punteggi delle partite di Lorcana',
  guideIntro: 'Tieni traccia dei punteggi delle partite di Lorcana con stile e condividi con il tuo avversario.',
  guideHowToTitle: 'Come usare',
  guideHowToDesc: 'Inizia in pochi semplici passi.',
  guideStep1: 'Apri il contatore',
  guideStep2: 'Personalizza nomi e colori',
  guideStep3: 'Usa +/- per i punteggi',
  guideStep4: 'Clicca in basso a destra per aggiungere partecipanti',
  guideOpenCounter: 'Apri il contatore',
  guideFeaturesTitle: 'Funzionalità',
  guideFeature1Title: 'Conteggio intuitivo',
  guideFeature1Desc: 'Tocca per +1/-1, tieni premuto per conteggio rapido',
  guideFeature2Title: 'Modalità condivisa',
  guideFeature2Desc: 'Condividi una sessione in tempo reale con il tuo avversario',
  guideFeature3Title: 'Timer integrato',
  guideFeature3Desc: 'Timer di gioco configurabile (50 min predefinito)',
  guideFeature4Title: 'TOSS casuale',
  guideFeature4Desc: 'Determina chi inizia con un\'animazione',
  guideFeature5Title: 'Cronologia',
  guideFeature5Desc: 'Annulla/ripeti e visualizza tutte le modifiche',
  guideFeature6Title: 'Inverti giocatori',
  guideFeature6Desc: 'Inverti l\'ordine di visualizzazione (modalità spettatore)',
  guideFeature7Title: 'Multi-orientamento',
  guideFeature7Desc: 'Verticale o orizzontale a tua preferenza',
  guideFeature8Title: 'Modalità stream',
  guideFeature8Desc: 'Display ottimizzato per OBS e streaming',
  guideUseCasesTitle: 'Casi d\'uso',
  guideUseCase1: 'Partite locali faccia a faccia',
  guideUseCase2: 'Partite online con condivisione link',
  guideUseCase3: 'Streaming e arbitraggio tornei',
  guideUseCase4: 'Allenamento in solitaria',

  // Disconnection modal
  disconnectedTitle: 'Connessione persa',
  disconnectedMessage: 'Sei stato disconnesso dalla sessione condivisa.',
  reconnect: 'Riconnetti',
  newSharedSession: 'Nuova sessione condivisa',
  newLocalSession: 'Continua localmente',
  backToSite: 'Torna al sito',

  // Reconnecting modal
  reconnectingTitle: 'Riconnessione...',
  reconnectingMessage: 'Tentativo di riconnessione alla sessione.',
  reconnectingAttempt: 'Tentativo {attempt}/{max}',

  // Kicked modal
  kickedTitle: 'Espulso dalla sessione',
  kickedMessage: 'Sei stato espulso dalla sessione da un amministratore.',
};
