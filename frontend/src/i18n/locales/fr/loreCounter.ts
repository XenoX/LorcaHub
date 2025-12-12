export const loreCounter = {
  title: 'Compteur de Lore',
  subtitle: 'Suivez le score de vos parties Lorcana',

  // Players
  player1Default: 'Moi',
  player2Default: 'Adversaire',

  // Actions
  reset: 'Remettre à zéro',
  resetConfirmTitle: 'Remettre à zéro ?',
  resetConfirmMessage: 'Les scores des deux joueurs seront remis à 0.',
  leaveConfirmTitle: 'Quitter ?',
  leaveConfirmMessage: 'Êtes-vous sûr de vouloir quitter le compteur ?',
  cancel: 'Annuler',
  confirm: 'Confirmer',

  // TOSS
  toss: 'TOSS',
  tossTitle: 'Qui commence ?',
  tossResult: '{player} commence !',
  coinHeads: 'Face',
  coinTails: 'Pile',
  close: 'Fermer',

  // History
  history: 'Historique',
  historyEmpty: 'Aucun changement enregistré',
  historyEntry: '{player}: {change} (→ {score})',
  clearHistory: 'Effacer l\'historique',

  // Settings
  settings: 'Paramètres',
  orientation: 'Orientation',
  vertical: 'Vertical',
  horizontal: 'Horizontal',
  sounds: 'Sons',
  soundsEnabled: 'Activés',
  soundsDisabled: 'Désactivés',
  theme: 'Thème',
  themeDark: 'Sombre',
  themeLight: 'Clair',

  // Colors
  color: 'Couleur',
  colorAmber: 'Ambre',
  colorAmethyst: 'Améthyste',
  colorEmerald: 'Émeraude',
  colorRuby: 'Rubis',
  colorSapphire: 'Saphir',
  colorSteel: 'Acier',

  // Timer
  timer: 'Timer',
  timerDuration: 'Durée',
  timerMinutes: '{minutes} min',
  timerStart: 'Démarrer',
  timerPause: 'Pause',
  timerReset: 'Réinitialiser',
  timerEnded: 'Temps écoulé !',

  // Keyboard shortcuts
  shortcuts: 'Raccourcis clavier',
  shortcutP1Up: 'Joueur 1 +1',
  shortcutP1Down: 'Joueur 1 -1',
  shortcutP2Up: 'Joueur 2 +1',
  shortcutP2Down: 'Joueur 2 -1',
  shortcutReset: 'Reset',
  shortcutToss: 'TOSS',
  shortcutUndo: 'Annuler',
  shortcutRedo: 'Rétablir',
  shortcutTimer: 'Timer Play/Pause',
  pressKey: 'Appuyez sur une touche...',

  // Undo/Redo
  undo: 'Annuler',
  redo: 'Rétablir',

  // Fullscreen
  fullscreen: 'Plein écran',
  exitFullscreen: 'Quitter le plein écran',

  // Popup window
  openWindow: 'Ouvrir dans une fenêtre',
  opacity: 'Opacité',

  // Player name edit
  editName: 'Modifier le nom',
  playerName: 'Nom du joueur',

  // Shared session
  createSession: 'Créer une session',
  shareSession: 'Partager la session',
  shareSessionDesc: 'Invitez d\'autres joueurs',
  shareLink: 'Lien de partage',
  copyLink: 'Copier',
  linkCopied: 'Copié !',
  participants: 'Participants',
  closeSession: 'Fermer la session',
  connected: 'Connecté',
  disconnected: 'Déconnecté',

  // Role selection
  selectRole: 'Choisir votre rôle',
  selectRoleDesc: 'Comment voulez-vous participer ?',
  selectRoleFirst: 'Veuillez sélectionner un rôle',
  roleCreator: 'Hôte',
  rolePlayer1: 'Joueur 1',
  rolePlayer1Desc: 'Contrôlez votre propre score',
  rolePlayer2: 'Joueur 2',
  rolePlayer2Desc: 'Contrôlez votre propre score',
  roleSpectator: 'Spectateur',
  roleSpectatorDesc: 'Peut modifier les deux scores (mode arbitre)',
  roleTaken: 'Occupé',
  enterPseudo: 'Votre nom',
  pseudoPlaceholder: 'Entrez votre nom',
  pseudoRequired: 'Le nom est requis',
  joinSession: 'Rejoindre la session',

  // Visual controls
  swapPlayers: 'Inverser les joueurs',
  streamMode: 'Mode stream',
  shareCounter: 'Partager le compteur',

  // Guide page
  guideTitle: 'Compteur de Lore',
  guideSubtitle: 'Suivez le score de vos parties Lorcana',
  guideIntro: 'Suivez le score de vos parties Lorcana avec style et partagez avec votre adversaire.',
  guideHowToTitle: 'Comment utiliser',
  guideHowToDesc: 'Commencez en quelques étapes simples.',
  guideStep1: 'Ouvrez le compteur',
  guideStep2: 'Personnalisez noms et couleurs',
  guideStep3: 'Utilisez +/- pour les scores',
  guideStep4: 'Cliquez en bas à droite pour ajouter des participants',
  guideOpenCounter: 'Ouvrir le compteur',
  guideFeaturesTitle: 'Fonctionnalités',
  guideFeature1Title: 'Comptage intuitif',
  guideFeature1Desc: 'Appuyez pour +1/-1, maintenez pour comptage rapide',
  guideFeature2Title: 'Mode partagé',
  guideFeature2Desc: 'Partagez une session en temps réel avec votre adversaire',
  guideFeature3Title: 'Timer intégré',
  guideFeature3Desc: 'Chrono de partie configurable (50 min par défaut)',
  guideFeature4Title: 'TOSS aléatoire',
  guideFeature4Desc: 'Déterminez qui commence avec une animation',
  guideFeature5Title: 'Historique',
  guideFeature5Desc: 'Annuler/rétablir et voir toutes les modifications',
  guideFeature6Title: 'Inverser les joueurs',
  guideFeature6Desc: 'Inverser l\'ordre d\'affichage (mode spectateur)',
  guideFeature7Title: 'Multi-orientations',
  guideFeature7Desc: 'Vertical ou horizontal selon votre préférence',
  guideFeature8Title: 'Mode stream',
  guideFeature8Desc: 'Affichage optimisé pour OBS et streaming',
  guideUseCasesTitle: 'Cas d\'usage',
  guideUseCase1: 'Parties en local face-à-face',
  guideUseCase2: 'Parties en ligne avec partage de lien',
  guideUseCase3: 'Streaming et arbitrage de tournoi',
  guideUseCase4: 'Entraînement solo',

  // Disconnection modal
  disconnectedTitle: 'Connexion perdue',
  disconnectedMessage: 'Vous avez été déconnecté de la session partagée.',
  reconnect: 'Se reconnecter',
  newSharedSession: 'Nouvelle session partagée',
  newLocalSession: 'Continuer en local',
  backToSite: 'Retour au site',

  // Reconnecting modal
  reconnectingTitle: 'Reconnexion...',
  reconnectingMessage: 'Tentative de reconnexion à la session.',
  reconnectingAttempt: 'Tentative {attempt}/{max}',

  // Kicked modal
  kickedTitle: 'Expulsé de la session',
  kickedMessage: 'Vous avez été expulsé de la session par un administrateur.',
};
