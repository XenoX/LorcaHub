export const tournaments = {
    // Common statuses
    statuses: {
      draft: 'Bozza',
      published: 'Iscrizioni Aperte',
      ongoing: 'In Corso',
      completed: 'Completato',
      cancelled: 'Annullato',
    },

    // Participant roles
    roles: {
      player: 'Giocatore',
      judge: 'Arbitro',
      headJudge: 'Arbitro Principale',
      streamer: 'Streamer',
      admin: 'Admin',
    },

    // Staff manager
    staffManager: {
      title: 'Staff del Torneo',
      addStaff: 'Aggiungi Staff',
      addStaffTitle: 'Aggiungi Membro dello Staff',
      searchUser: 'Cerca Utente',
      searchPlaceholder: 'Cerca per nome utente...',
      selectRole: 'Seleziona Ruolo',
      add: 'Aggiungi',
      changeRole: 'Cambia ruolo',
      remove: 'Rimuovi',
      confirmRemove: 'Rimuovere questo membro dello staff?',
      creator: 'Creatore',
      creatorRole: 'Creatore del Torneo',
      noStaff: 'Nessun membro dello staff',
      addStaffHint: 'Clicca "Aggiungi Staff" per aggiungere admin o arbitri',
      addSuccess: 'Membro dello staff aggiunto con successo',
      addError: 'Impossibile aggiungere il membro dello staff',
      updateSuccess: 'Ruolo aggiornato con successo',
      updateError: 'Impossibile aggiornare il ruolo',
      removeSuccess: 'Membro dello staff rimosso',
      removeError: 'Impossibile rimuovere il membro dello staff',
    },

    // Participant statuses
    participantStatuses: {
      approved: 'Approvato',
      registered: 'Iscritti',
      pending: 'In Attesa di Approvazione',
      waitlisted: 'In Lista d\'Attesa',
      rejected: 'Rifiutato',
      withdrawn: 'Ritirato',
      dropped: 'Abbandonato',
      droppedAfterRound: 'Abbandonato dopo il round {round}',
      active: 'Attivo',
    },

    // Match results
    matchResults: {
      win: 'Vittoria',
      draw: 'Pareggio',
      bye: 'Bye',
      forfeit: 'Forfait',
    },

    // Tournament list page
    list: {
      title: 'Tornei',
      description: 'Scopri e partecipa ai tornei Lorcana',
      searchPlaceholder: 'Cerca un torneo...',
      clearSearch: 'Cancella ricerca',
      locationPlaceholder: 'Filtra per località...',
      clearLocation: 'Cancella filtro località',
      allFormats: 'Tutti i Formati',
      allTypes: 'Tutti i Tipi',
      physical: 'In Presenza',
      remote: 'A Distanza',
      proxiesAll: 'Proxy (tutti)',
      proxiesAllowed: 'Proxy Consentiti',
      proxiesForbidden: 'Proxy Vietati',
      createTournament: '+ Crea Torneo',
      createTournamentShort: 'Crea',
      organizerGuide: 'Guida Organizzatore',
      organizerGuideShort: 'Guida',
      players: 'giocatori',
      entryFee: 'Quota Iscrizione',
      organizedBy: 'Organizzato da',
      noTournaments: 'Nessun torneo disponibile',
      beFirstToCreate: 'Sii il primo a creare un torneo!',
      loginToCreate: 'Accedi per creare un torneo',
      errorLoading: 'Errore nel caricamento dei tornei',
    },

    // Tournament detail page
    detail: {
      backToTournaments: '← Torna ai Tornei',
      tournamentNotFound: 'Torneo Non Trovato',
      share: 'Condividi',
      manageTournament: 'Gestisci Torneo',
      register: 'Iscriviti',
      withdraw: 'Ritirati',
      drop: 'Abbandona Torneo',

      // Waiting for tournament start
      waitingForStartTitle: 'In attesa dell\'inizio',
      waitingForStartMatch: 'Appena il torneo inizia, il tuo match apparirà qui automaticamente',
      waitingForStartSound: 'Un suono ti avviserà quando un nuovo match è disponibile',
      waitingForStartNoRefresh: 'Non è necessario aggiornare la pagina, gli aggiornamenti sono in tempo reale',
      testSound: 'Testa suono',
      soundPermissionHint: 'Come attivare le notifiche sonore?',
      soundPermissionInstructions: 'Per attivare i suoni: clicca sull\'icona 🔒 nella barra degli indirizzi → Autorizzazioni sito → Audio → Consenti',
      soundEnabled: 'Suono attivato! Sarai notificato all\'inizio del torneo.',
      soundBlocked: 'I suoni sono bloccati dal tuo browser. Clicca di nuovo o autorizza i suoni nelle impostazioni del sito.',
      soundNotificationsTitle: 'Notifiche sonore',
      soundNewMatch: 'Nuovo match disponibile',
      soundTimerStarted: 'Timer del round avviato',
      soundTimerEnded: 'Tempo scaduto',
      soundTimer10min: '10 minuti rimanenti',

      // Match chat
      chat: {
        title: 'Chat con l\'avversario',
        placeholder: 'Scrivi un messaggio...',
        noMessages: 'Nessun messaggio. Di\' ciao!',
        send: 'Invia',
      },

      // Section headers
      essentialInfo: 'Informazioni Essenziali',
      schedule: 'Programma',
      configuration: 'Configurazione',
      locationAccess: 'Luogo & Accesso',
      rulesAndFees: 'Regole & Quote',
      deckRegistration: 'Registrazione Mazzo',
      required: 'Obbligatorio',
      optional: 'Opzionale',
      notRequired: 'Non obbligatorio',
      decklistExternal: 'Decklist obbligatoria (esterna)',
      swissRoundsCount: 'Round svizzero',
      eliminationRoundsCount: 'Round eliminazione',

      // Draft warning
      draftWarning: 'Questo torneo è attualmente in modalità bozza e non è visibile pubblicamente. Apri le iscrizioni per consentire ai giocatori di iscriversi.',

      // Tabs
      infoTab: 'Informazioni',
      roundsTab: 'Round',
      standingsTab: 'Classifica',
      bracketTab: 'Tabellone',
      statsTab: 'Statistiche',

      stats: {
        title: 'Statistiche colori',
        totalPlayers: 'Partecipanti',
        monoColor: 'Mono-colore',
        biColor: 'Bi-colore',
        triColor: 'Tri-colore',
        fourPlusColor: '4+ colori',
        colorPresence: 'Presenza dei colori',
        colorCombinations: 'Combinazioni di colori',
        players: 'giocatori',
        player: 'giocatore',
        noColorData: 'Nessun dato sui colori disponibile.',
      },

      // My participation section
      myParticipation: 'La Mia Partecipazione',
      registeredForTournament: 'Sei iscritto a questo torneo',
      pendingApprovalMessage: 'La tua iscrizione è in attesa di approvazione',
      waitlistedForTournament: 'Sei in lista d\'attesa per questo torneo',
      checkInRequired: 'Check-in richiesto',
      checkInWindow: 'Finestra di check-in',
      checkInCompleted: 'Check-in completato',
      checkInNotYetOpen: 'Check-in non ancora aperto',
      checkInClosed: 'Check-in chiuso',
      deckRequired: 'Deck richiesto',
      deckRegistered: 'Deck registrato',
      deckNotSelected: 'Non selezionato',
      selectDuringCheckIn: 'Selezione durante il check-in',
      selectDeck: 'Seleziona un deck',
      viewMyDeck: 'Visualizza il mio deck',
      modifyDeck: 'Modifica deck',
      deckHidden: 'Deck nascosto',
      showDeckInfo: 'Mostra deck',
      hideDeckInfo: 'Nascondi deck',
      // Colors (for requireColors tournaments)
      colorsRequired: 'Colori richiesti',
      colorsRegistered: 'Colori registrati',
      colorsNotSelected: 'Non selezionati',
      selectColors: 'Seleziona colori',
      modifyColors: 'Modifica colori',
      colorsHidden: 'Colori nascosti',
      showColors: 'Mostra colori',
      hideColors: 'Nascondi colori',
      colorsUpdated: 'Colori aggiornati',
      colorsUpdateError: 'Errore durante l\'aggiornamento dei colori',
      currentMatch: 'Match in Corso',
      currentMatchRound: 'Match in Corso - Round {round}',
      round: 'Round',
      table: 'Tavolo',
      vs: 'VS',
      you: 'Tu',
      opponent: 'Avversario',
      lore: 'Lore',
      inProgress: 'In Corso',
      reportResult: 'Comunica Risultato',
      callJudge: 'Chiama un Arbitro',
      resetLore: 'Azzera Lore',
      confirmResetLore: 'Sei sicuro di voler azzerare il tuo contatore di lore?',
      contestResult: 'Contesta Risultato',
      completedMatch: 'Match Completato',
      winner: 'Vincitore',
      byeMatchTitle: 'BYE - Vittoria Automatica',
      byeMatchMessage: 'Hai un BYE per questo round. Vinci automaticamente e passi al round successivo. Attendi il prossimo match.',
      roundCompletedTitle: 'Round Completato',
      roundCompletedMessage: 'Il round è terminato. Attendi che l\'organizzatore avvii il prossimo round.',
      lastRoundCompletedMessage: 'L\'ultimo round è terminato. Attendi che l\'organizzatore concluda il torneo.',
      tournamentFinishedTitle: 'Torneo Terminato',
      tournamentFinishedMessage: 'Il tuo torneo è finito. Grazie per aver partecipato!',
      eliminatedTitle: 'Sei stato eliminato',
      eliminatedMessage: 'Il tuo torneo è finito. Grazie per aver partecipato!',
      registeredDeck: 'Deck Registrato',
      victoryPossible: 'Vittoria possibile! Comunica il tuo risultato qui sotto.',
      updatedByOpponent: 'Aggiornato dall\'avversario',
      tournamentProgress: 'Progressione del Torneo',
      ranking: 'Classifica',
      matchPoints: 'Punti Match',
      matches: 'Match',
      games: 'Partite',
      wl: 'V-S',
      wld: 'V-S-P',
      roundsCount: 'round',
      swissOnly: 'Round svizzeri',
      swissRounds: 'Round svizzeri',
      singleElimination: 'Eliminazione diretta',
      hybrid: 'Ibrido (Svizzera + Playoff)',
      active: 'Attivo',
      droppedAfterRound: 'Ritirato dopo il round {round}',
      dropped: 'Ritirato',
      dropTournament: 'Abbandona torneo',
      dropDescription: 'Non vuoi più partecipare al torneo? Puoi ritirarti.',
      dropButton: 'Abbandona',
      error: 'Errore',
      unknownError: 'Errore sconosciuto',

      // Elimination rounds
      eliminationRounds: {
        FINALS: 'Finale',
        SEMIFINALS: 'Semifinali',
        QUARTERFINALS: 'Quarti di finale',
        ROUND_OF_16: 'Ottavi di finale',
        THIRD_PLACE: 'Finale 3° posto',
      },

      // Tournament standings
      tournamentStandings: 'Classifica del Torneo',
      noPublishedRounds: 'Nessun round pubblicato ancora.',
      standingsHidden: 'L\'organizzatore ha nascosto la classifica fino alla fine del torneo.',
      standingsHiddenStaffNotice: 'Classifica nascosta: solo lo staff la vede fino alla fine del torneo.',
      standingsBetweenRoundsNotice: 'La classifica viene aggiornata alla fine di ogni round.',

      // Tournament information
      startDate: 'Data di Inizio',
      endDate: 'Data di Fine',
      checkInPeriod: 'Periodo di Check-in',
      startsIn: 'Inizia tra',
      checkInOpensIn: 'Check-in tra',
      format: 'Formato',
      type: 'Tipo',
      typePhysical: 'In Presenza',
      typeRemote: 'Remoto',
      matchFormat: 'Formato Match',
      bestOf1: 'Best of 1',
      bestOf3: 'Best of 3',
      bestOf5: 'Best of 5',
      structure: 'Struttura del torneo',
      topCutPlayers: 'giocatori',
      rounds: 'Numero di Round',
      roundsFlexible: 'Può essere inferiore in base al numero di partecipanti',
      roundDuration: 'Durata Round',
      minutes: 'minuti',
      topCutDuration: 'Playoff',
      participants: 'Partecipanti',
      spots: 'posti',
      spot: 'posto',
      waitlist: 'in lista d\'attente',
      remaining: 'rimanenti',
      remainingSingular: 'rimanente',
      proxies: 'Proxy',
      allowed: 'Consentiti',
      forbidden: 'Vietati',
      allowedForChapters: 'Consentiti per',
      allChapters: 'tutti i capitoli',
      entryFee: 'Quota Iscrizione',
      free: 'Gratuito',
      location: 'Luogo',
      streamUrl: 'Stream',
      watchStream: 'Guarda lo Stream',
      locationTitle: 'Posizione',
      description: 'Descrizione',

      // Staff section
      creator: 'Creatore',
      organizer: 'Organizzatore',
      createdBy: 'Creato da',
      tournamentOrganizer: 'Organizzatore del Torneo',
      organizationManager: 'Responsabile dell\'organizzazione e della logistica del torneo',
      headJudge: 'Arbitro Principale',
      chiefJudge: 'Arbitro principale del torneo, responsabile dell\'applicazione delle regole',

      // Participants section
      participantsList: 'Partecipanti',
      pendingApproval: 'In Attesa di Approvazione',
      waitlistedStatus: 'Lista d\'Attesa',
      droppedStatus: 'Ritirato',

      // Messages
      withdrawnSuccess: 'Ti sei ritirato dal torneo',
      withdrawnError: 'Errore nel ritiro',
      droppedSuccess: 'Hai abbandonato il torneo',
      droppedError: 'Errore nell\'abbandono',
      incidentReported: 'Incidente segnalato all\'arbitro',

      // Share modal
      shareTitle: 'Condividi Torneo',
      linkLabel: 'Link del Torneo',
      copyButton: 'Copia',
      copied: 'Copiato',
      shareOnSocial: 'Condividi sui Social',
      nativeShare: 'Condividi',
      shareMessage: 'Unisciti a me al torneo {name} su LorcaHub!',
      linkCopied: 'Link copiato negli appunti!',
      linkCopyError: 'Errore nella copia del link',
      discordCopyMessage: 'Link copiato! Incollalo su Discord',
      qrCodeLabel: 'QR Code',
      qrCodeDescription: 'Scansiona questo QR code per accedere direttamente al torneo',
      qrCodeEnlarge: 'Clicca per ingrandire',
      copyQrCode: 'Copia QR code',
      qrCodeCopied: 'QR code copiato negli appunti!',
      qrCodeDownloaded: 'QR code scaricato!',
      downloadImage: 'Scarica immagine',
      copyImage: 'Copia immagine',
      imageCopied: 'Immagine copiata!',
      generatingImage: 'Generazione...',
      imageLabel: 'Immagine del torneo',
      close: 'Chiudi',
      teamShareInfoCompleted: 'Per condividere i risultati dei membri della tua squadra, vai alla scheda Classifica > Teams.',
      teamShareInfoPending: 'La condivisione della classifica della squadra sarà disponibile una volta terminato il torneo.',

      // Dialogs
      withdrawTitle: 'Ritirati dal Torneo',
      withdrawMessage: 'Sei sicuro di volerti ritirare dal torneo?',
      withdrawConfirm: 'Ritirati',
      withdrawCancel: 'Annulla',
      dropTitle: 'Abbandona Torneo',
      dropMessage: 'Sei sicuro di voler abbandonare questo torneo? Questa azione è irreversibile. Tutti i tuoi match in sospeso saranno dichiarati forfait e rimarrai nella classifica ma verrai contrassegnato come ritirato.',
      dropConfirm: 'Abbandona',
      dropCancel: 'Annulla',
    },

    // Tournament create/edit page
    form: {
      // Titles
      createTitle: 'Crea Torneo',
      editTitle: 'Modifica Torneo',
      modifyTitle: 'Modifica - {name}',
      backToTournaments: '← Torna ai Tornei',
      backToAdmin: '← Torna all\'Amministrazione',
      needHelp: 'Hai bisogno di aiuto per creare il tuo torneo?',
      consultGuide: 'Consulta la nostra guida completa',

      // Sections
      generalInfo: 'Informazioni Generali',
      settings: 'Impostazioni',
      tournamentConfiguration: 'Configurazione Torneo',
      locationOrganization: 'Luogo & Organizzazione',
      matchSettings: 'Impostazioni Partita',
      gameRules: 'Regole del Gioco',
      playerCapacity: 'Capacità Giocatori',
      staffInfo: 'Dopo aver creato il torneo, potrai aggiungere amministratori e arbitri dalla pagina di modifica.',
      locationTitle: 'Luogo',
      organizationTitle: 'Organizzazione',

      // Fields
      name: 'Nome del Torneo',
      nameRequired: 'Nome del Torneo *',
      namePlaceholder: 'Torneo Domenicale Lorcana',
      nameValidation: 'Il nome del torneo è obbligatorio',

      format: 'Formato',
      formatRequired: 'Formato *',
      formatCannotChange: 'Il formato non può essere modificato una volta pubblicato il torneo',

      type: 'Tipo',
      typeRequired: 'Tipo *',
      physical: 'In Presenza',
      remote: 'A Distanza',

      matchFormat: 'Formato Match',
      matchFormatRequired: 'Formato Match *',
      matchFormatCannotChange: 'Il formato match non può essere modificato una volta pubblicato il torneo',
      bestOf1: 'Best of 1',
      bestOf3: 'Best of 3',
      bestOf5: 'Best of 5',

      startDate: 'Data di Inizio',
      startDateRequired: 'Data di Inizio *',
      startDateValidation: 'La data di inizio è obbligatoria',
      startDatePastValidation: 'La data di inizio non può essere nel passato',
      startDateCannotChange: 'La data non può essere modificata per un torneo in corso o completato',

      endDate: 'Data di Fine',
      endDateValidation: 'La data di fine non può essere prima della data di inizio',

      location: 'Indirizzo del Luogo',
      locationPlaceholder: 'Indirizzo completo o nome del negozio',
      discordLink: 'Link Discord',
      discordPlaceholder: 'https://discord.gg/...',

      organizedBy: 'Organizzato da',
      organizedByPlaceholder: 'Nome associazione, azienda, ecc.',
      organizedByHelp: 'Se compilato, questo nome sostituirà il tuo username come nome dell\'organizzatore',

      organizer: 'Organizzatore del Torneo',
      organizerPlaceholder: 'Cerca un utente...',
      organizerHelp: 'Utente che avrà i diritti di organizzatore per il torneo',

      headJudge: 'Arbitro Principale',
      headJudgeHelp: 'Arbitro principale che avrà diritti estesi per gestire i round e gli incidenti',

      permissionsInfo: 'Una tabella dettagliata dei permessi è disponibile nella',
      permissionsGuideLink: 'guida al torneo',

      description: 'Descrizione',
      descriptionPlaceholder: 'Descrizione del torneo (opzionale)...',

      structure: 'Struttura del torneo',
      structureRequired: 'Struttura del torneo *',
      structureSwiss: 'Turni svizzeri',
      structureSingleElimination: 'Eliminazione diretta',
      structureHybrid: 'Ibrido (Svizzera + Top Cut)',
      structureSwissHelp: 'Tutti i giocatori si affrontano in più turni. Gli abbinamenti vengono calcolati secondo il sistema svizzero.',
      structureSingleEliminationHelp: 'Eliminazione diretta: perdi una volta e sei fuori. Ideale per tornei brevi.',
      structureHybridHelp: 'Inizia con turni svizzeri, poi esegui un tabellone di eliminazione Top Cut con i migliori giocatori.',
      structureCannotChange: 'Impossibile modificare la struttura dopo la pubblicazione del torneo',
      topCutSize: 'Dimensione Top Cut',
      topCutSizeRequired: 'Dimensione Top Cut *',
      topCutSizePlaceholder: 'Seleziona dimensione Top Cut',
      topCutSizeHelp: 'Numero di giocatori che accederanno al tabellone di eliminazione dopo i turni svizzeri (deve essere una potenza di 2)',
      topCutMatchFormat: 'Formato Match Top Cut',
      topCutMatchFormatPlaceholder: 'Stesso formato principale se non specificato',
      topCutMatchFormatHelp: 'Formato match per il tabellone di eliminazione. Se non specificato, usa lo stesso formato dei turni svizzeri.',
      topCutRoundDuration: 'Durata Turno Playoff',
      topCutRoundDurationHelp: 'Durata del turno in minuti per il Top Cut (predefinito: uguale ai turni svizzeri)',
      thirdPlaceMatch: 'Finale 3° posto',
      thirdPlaceMatchHelp: 'Includi una partita tra i perdenti delle semifinali per determinare il 3° posto',
      isInterTeam: 'Torneo Inter-Team',
      isInterTeamHelp: 'Evita gli scontri tra compagni di squadra e mostra la classifica per team',

      maxPlayers: 'Numero Massimo di Giocatori',
      maxPlayersRequired: 'Numero Massimo di Giocatori *',
      maxPlayersValidation: 'Il numero di giocatori deve essere almeno 2',

      entryFee: 'Quota Iscrizione (€)',
      entryFeePlaceholder: '0',
      entryFeeHelp: 'Prezzo di iscrizione in euro (opzionale)',

      requireApproval: 'Approvazione richiesta',
      requireApprovalHelp: 'Se abilitato, le iscrizioni dei giocatori dovranno essere approvate manualmente',
      requireApprovalCannotChange: 'Questa impostazione non può essere modificata una volta pubblicato il torneo.',

      numberOfRounds: 'Numero di Round',
      numberOfRoundsPlaceholder: 'Lascia vuoto per usare il consiglio',
      numberOfRoundsHelp: 'Se non specificato, il numero di round sarà calcolato automaticamente secondo le raccomandazioni del sistema Svizzero',
      numberOfSwissRounds: 'Numero di turni svizzeri',
      numberOfSwissRoundsHelp: 'Numero di turni svizzeri prima del Top Cut (calcolato automaticamente se non impostato)',
      swissRecommendations: '📊 Raccomandazioni Sistema Svizzero:',
      swissTable: {
        players: 'Giocatori',
        rounds: 'Round',
      },

      roundDuration: 'Durata di un Round in Minuti',
      roundDurationPlaceholder: '50',
      roundDurationHelp: 'Se specificato, un conto alla rovescia apparirà in cima alla pagina durante il torneo',

      estimatedDuration: 'Durata stimata',
      estimatedDurationHelp: 'Tempo totale approssimativo basato sul numero di turni, formato partita e durata dei turni. La durata effettiva può variare.',

      // Deck/Colors requirement
      deckRequirement: 'Requisito Deck',
      requireNothing: 'Nessun requisito',
      requireNothingHelp: 'I giocatori possono iscriversi senza deck o colori',
      requireColors: 'Colori obbligatori',
      requireColorsHelp: 'I giocatori devono indicare i colori del loro deck senza rivelare la lista completa',
      requireDecklist: 'Decklist obbligatoria (gestione esterna)',
      requireDecklistHelp: 'La gestione della decklist è delegata agli admin del torneo (es: decklist cartacea in negozio). I giocatori non devono registrare nulla su LorcaHub. A differenza di "Deck obbligatorio", gli admin possono aggiungere partecipanti manuali (senza account LorcaHub).',
      requireDeck: 'Deck obbligatorio',
      requireDeckHelp: 'I giocatori devono registrare il loro deck completo durante l\'iscrizione o il check-in',
      requireDeckCannotChange: 'Questa impostazione può essere modificata solo prima della pubblicazione del torneo',

      // Check-in settings
      checkInSettings: 'Impostazioni Check-in',
      checkInEnabled: 'Abilita Check-in Giocatori',
      checkInEnabledHelp: 'Se abilitato, i giocatori iscritti devono fare il check-in prima dell\'inizio del torneo per confermare la loro presenza',
      checkInStartMinutes: 'Apertura check-in (minuti prima dell\'inizio)',
      checkInStartMinutesHelp: 'Quanti minuti prima dell\'inizio del torneo si apre la finestra di check-in',
      checkInEndMinutes: 'Chiusura check-in (minuti prima dell\'inizio)',
      checkInEndMinutesHelp: 'Quanti minuti prima dell\'inizio del torneo si chiude la finestra di check-in (0 = fino all\'inizio)',

      timezone: 'Fuso Orario',
      timezoneRequired: 'Fuso Orario *',
      timezoneWarning: '⚠️ Le date del torneo saranno interpretate in questo fuso orario',

      // Banner upload
      banner: {
        label: 'Banner del torneo',
        upload: 'Carica banner',
        change: 'Cambia banner',
        delete: 'Elimina',
        noBanner: 'Nessun banner caricato',
        help: 'Max 2MB • PNG, JPG, WEBP • Min 600x200px • Rapporto 3:1',
        errorSize: 'La dimensione del file deve essere inferiore a 2MB',
        errorType: 'Tipo di file non valido. Sono ammessi solo JPEG, PNG e WEBP.',
        errorDimensions: 'Le dimensioni dell\'immagine devono essere almeno 600x200px',
      },

      streamUrl: 'Link dello Stream',
      streamUrlPlaceholder: 'https://twitch.tv/...',

      proxiesAllowed: 'Proxy Consentiti',
      proxyChaptersLabel: 'Capitoli consentiti per proxy',
      proxyChaptersHelp: 'Seleziona i capitoli per i quali i proxy sono consentiti. Se non ne selezioni nessuno, i proxy sono consentiti per tutti i capitoli.',
      proxyAllChapters: 'Tutti i capitoli',
      proxyChaptersSelected: 'capitoli selezionati',

      isPublic: 'Torneo Pubblico',
      isPublicHelp: 'Il torneo sarà visibile a tutti nell\'elenco dei tornei del sito (una volta aperte le iscrizioni)',

      // Buttons
      cancel: 'Annulla',
      create: 'Crea Torneo',
      creating: 'Creazione...',
      save: 'Salva Modifiche',
      saving: 'Salvataggio...',

      // Messages
      createSuccess: 'Torneo creato con successo',
      createError: 'Errore nella creazione del torneo',
      dailyLimitReached: 'Limite giornaliero di creazione tornei raggiunto',
      updateSuccess: 'Torneo aggiornato con successo',
      updateError: 'Errore nell\'aggiornamento del torneo',
      noPermission: 'Non hai il permesso di modificare questo torneo',
      notFound: 'Torneo non trovato',
      dangerZone: 'Zona di pericolo',
      cancelTournamentWarning: 'Questa azione è irreversibile. Tutti i partecipanti saranno notificati.',
    },

    // Admin tournaments list page
    adminList: {
      title: 'Tornei',
      subtitle: 'Gestisci i tornei della piattaforma',
      backToDashboard: 'Torna alla Dashboard',

      // Filters
      search: 'Cerca',
      searchPlaceholder: 'Nome del torneo...',
      status: 'Stato',
      allStatuses: 'Tutti',
      format: 'Formato',
      allFormats: 'Tutti',
      type: 'Tipo',
      allTypes: 'Tutti',
      physical: 'In Presenza',
      remote: 'A Distanza',

      // Table
      showing: 'Visualizzazione di {count} su {total} tornei',
      name: 'Nome',
      creator: 'Creatore',
      startDate: 'Inizio',
      statusCol: 'Stato',
      formatCol: 'Formato',
      typeCol: 'Tipo',
      participants: 'Partecipanti',
      actions: 'Azioni',
      by: 'Da',
      view: 'Visualizza',
      edit: 'Modifica',
      manage: 'Gestisci',

      // Messages
      loading: 'Caricamento...',
      error: 'Si è verificato un errore durante il caricamento dei tornei',
      retry: 'Riprova',
      noTournaments: 'Nessun torneo trovato',
    },

    // Registration modal
    registration: {
      title: 'Iscrizione al Torneo',
      fullWarning: 'Attenzione: Il torneo è completo. Sarai aggiunto alla lista d\'attesa.',

      // Role selection
      role: 'Ruolo',
      roleRequired: 'Ruolo *',
      roleFullWarning: 'Torneo Completo: Tutti i posti giocatore sono occupati. Sarai aggiunto alla lista d\'attesa.',
      roleHeadJudgeWarning: 'Arbitro Principale: Sei già l\'arbitro principale di questo torneo.',
      player: 'Giocatore',
      full: '(Completo)',
      alreadyHeadJudge: '(Arbitro Principale)',

      // Stream URL
      streamUrl: 'URL dello Stream',
      streamUrlRequired: 'URL dello Stream *',
      streamUrlPlaceholder: 'https://twitch.tv/tuo-canale',
      streamUrlHelp: 'URL del tuo canale Twitch, YouTube o altra piattaforma di streaming',

      // Notes
      notes: 'Note',
      notesOptional: 'Note (opzionale)',
      notesPlaceholder: 'Informazioni aggiuntive...',
      notesHelp: 'Informazioni aggiuntive per l\'organizzatore (trasporto, alloggio, ecc.)',

      // Buttons
      cancel: 'Annulla',
      register: 'Iscriviti',
      registering: 'Iscrizione...',

      // Messages
      success: 'Iscrizione riuscita!',
      error: 'Errore nell\'iscrizione',
      deckRequired: 'Seleziona un deck',
      streamUrlValidation: 'Fornisci l\'URL del tuo stream',
    },

    // Rounds view component
    rounds: {
      loading: 'Caricamento round...',
      title: 'Round',
      swissRoundsTab: 'Round Svizzeri',
      playoffsTab: 'Playoff',
      listView: 'Lista',
      bracketView: 'Albero',
      roundsCreated: '{count} round creato/i',
      noRounds: 'Nessun round creato',
      updatedAgo: 'Aggiornato {seconds}s fa',
      finishTournament: 'Termina Torneo',
      startTopCut: 'Avvia Top Cut',
      generateNext: 'Genera Prossimo Round',
      generateNextShort: 'Round',
      noRoundsYet: 'Non sono ancora stati generati round',
      clickToGenerate: 'Clicca su "Genera Prossimo Round" per iniziare',
      noMatchingPlayers: 'Nessun match trovato per questa ricerca',

      // Round card
      round: 'Round {number}',
      matchesCompletedWithPercent: '{completed}/{total} match completati ({percent}%)',
      ongoing: 'In Corso',
      completed: 'Completato',
      draft: 'Bozza',
      finals: 'Finale',
      semifinals: 'Semifinali',
      quarterfinals: 'Quarti di finale',
      roundOf16: 'Ottavi di finale',
      roundOf32: 'Sedicesimi di finale',
      roundOf64: 'Trentaduesimi di finale',
      thirdPlace: 'Finale 3° posto',
      eliminationRound: 'Eliminazione',
      publish: 'Pubblica',
      delete: 'Elimina',
      deleteTooltip: 'Elimina questo round',
      notPublishedWarning: 'Questo round non è ancora stato pubblicato. I giocatori non possono vederlo. Puoi ancora modificare i match.',

      // Messages
      generateSuccess: 'Nuovo round generato con successo',
      generateError: 'Errore nella generazione del round',
      publishSuccess: 'Round pubblicato con successo',
      publishError: 'Errore nella pubblicazione del round',
      deleteSuccess: 'Round eliminato con successo',
      deleteError: 'Errore nell\'eliminazione del round',
      finishSuccess: 'Torneo terminato con successo',
      finishError: 'Errore nella conclusione del torneo',
      startTopCutSuccess: 'Top Cut avviato con successo',
      startTopCutError: 'Errore nell\'avvio del Top Cut',

      // Dialogs
      generateTitle: 'Genera Nuovo Round',
      generateMessage: 'Sei sicuro di voler generare il prossimo round? Gli abbinamenti saranno calcolati automaticamente con il sistema svizzero.',
      generateConfirm: 'Genera',
      generateCancel: 'Annulla',

      publishTitle: 'Pubblica Round',
      publishMessage: 'Sei sicuro di voler pubblicare questo round? Una volta pubblicato, non potrai più modificare gli abbinamenti e i giocatori potranno vedere i loro match.',
      publishConfirm: 'Pubblica',
      publishCancel: 'Annulla',

      deleteTitle: 'Elimina Round',
      deleteMessage: 'Sei sicuro di voler eliminare questo round? Tutti i match di questo round saranno eliminati. Questa azione è irreversibile.',
      deleteConfirm: 'Elimina',
      deleteCancel: 'Annulla',
      deletePublishedTitle: 'Elimina Round Pubblicato',
      deletePublishedMessage: 'ATTENZIONE: Questo round è già pubblicato e visibile ai giocatori. L\'eliminazione potrebbe interrompere il torneo. Tutti i risultati e le classifiche saranno ricalcolati. Questa azione è irreversibile.',
      deletePublishedConfirmLabel: 'Digita SUPPRIMER per confermare:',
      deletePublishedTooltip: 'Elimina questo round pubblicato (azione pericolosa)',

      finishTitle: 'Termina Torneo',
      finishMessage: 'Sei sicuro di voler terminare questo torneo? Tutti i round sono completati e la classifica finale sarà bloccata. Questa azione è irreversibile.',
      finishConfirm: 'Termina Torneo',
      finishCancel: 'Annulla',

      startTopCutTitle: 'Avvia Top Cut',
      startTopCutMessage: 'Sei sicuro di voler avviare la fase di Top {topCutSize}? I migliori {topCutSize} giocatori avanzeranno al tabellone a eliminazione diretta. Questa azione non può essere annullata.',
      startTopCutConfirm: 'Avvia Top Cut',
      startTopCutCancel: 'Annulla',
      cancelTopCut: 'Annulla il Top Cut',
      cancelTopCutTitle: 'Annulla il Top Cut',
      cancelTopCutMessage: 'Tutti i turni del Top Cut (abbinamenti e risultati già inseriti) verranno eliminati. Potrai poi correggere i turni svizzeri e riavviare il Top Cut.',
      cancelTopCutConfirm: 'Annulla il Top Cut',
      cancelTopCutSuccess: 'Top Cut annullato',
      cancelTopCutError: 'Errore nell\'annullamento del Top Cut',

      // Filter
      showOnlyUnfinished: 'Solo non completati',
      allMatchesCompleted: 'Tutti i match in questo round sono completati',
      disableFilterToSee: 'Disattiva il filtro per vedere i match',
      showAllMatches: 'Mostra tutti i match',

      // Timer
      startTimer: 'Avvia timer',
      timerStarted: 'Timer avviato',
      timerNotStarted: 'Timer non avviato',
      timerStartError: 'Errore nell\'avvio del timer',
      startTimerTitle: 'Avvia Timer',
      startTimerMessage: 'Avviare il timer per questo round? Tutti i partecipanti saranno avvisati con un suono.',
      startTimerConfirm: 'Avvia Timer',
      startTimerCancel: 'Annulla',
      addMinutes: 'Aggiungi 5 minuti',
      removeMinutes: 'Rimuovi 5 minuti',
      timerAdjusted: 'Timer regolato: {minutes} min',
      timerAdjustment: 'Regolazione timer',

      // Tournament completed modal
      completedModalTitle: 'Torneo completato!',
      completedModalMessage: 'Grazie per aver organizzato il tuo torneo su LorcaHub! Speriamo che tutto sia andato bene.',
      completedModalFeedback: 'Domande o feedback? Unisciti a noi su Discord!',
      joinDiscord: 'Unisciti a Discord',
      viewTournament: 'Vedi torneo',
    },

    // Matches table component
    matches: {
      noMatches: 'Nessun match per questo round',

      // Warnings
      pairingErrorTitle: 'Errore di abbinamento rilevato',
      pairingErrorMessage: 'Uno o più giocatori compaiono in più match in questo round. Questo non dovrebbe accadere. I giocatori interessati sono evidenziati di seguito.',
      missingPlayersTitle: 'Giocatori senza match in questo round',
      missingPlayersMessage: '{count} giocatore/i approvato/i non ha/hanno un match assegnato in questo round:',

      // Table headers
      table: 'Tavolo',
      match: 'Partita',
      player1: 'Giocatore 1',
      vs: 'VS',
      player2: 'Giocatore 2',
      result: 'Risultato',
      status: 'Stato',
      actions: 'Azioni',

      // Match statuses
      completed: 'Completato',
      inProgress: 'In Corso',
      pending: 'In Attesa',

      // Result types
      bye: 'Bye',
      draw: 'Pareggio',
      forfeit: 'Forfait',

      // Deleted user
      deletedUser: '[Utente eliminato]',

      // Actions
      editMatch: 'Modifica match',
      viewIncidents: 'Visualizza incidenti',
      callJudge: 'Chiama un arbitro',
      reportResult: 'Comunica risultato',
      reportResultButton: 'Risultato',
      overrideResult: 'Modifica risultato',
      overrideResultButton: 'Modifica',

      // Edit match modal
      tableNumber: 'Numero tavolo',
      selectPlayer: '-- Seleziona un giocatore --',
      byeOption: '-- Bye (nessun avversario) --',
      player: 'Giocatore',
      warning: 'Attenzione',
      editWarning: 'I match possono essere modificati solo prima della pubblicazione del round.',
      edit: 'Modifica',
      editing: 'Modifica in corso...',
      editSuccess: 'Match modificato con successo',
      editError: 'Errore durante la modifica del match',
      selectPlayer1: 'Seleziona il giocatore 1',
      playersMustBeDifferent: 'I due giocatori devono essere diversi',
      viewDecklistButton: 'Visualizza decklist',

      // Time extension
      addTimeExtension: 'Aggiungi tempo',
      timeExtensionGranted: 'Estensione di {minutes} minuti concessa',
      timeExtensionError: 'Errore nell\'aggiunta del tempo',
      invalidTimeExtension: 'Seleziona un\'estensione valida (1-60 minuti)',
      currentExtension: 'Estensione attuale',
      selectTimeExtension: 'Seleziona il tempo da aggiungere',
      customTimeExtension: 'Oppure inserisci minuti personalizzati (1-60)',
      cancel: 'Annulla',
      adding: 'Aggiunta...',
      addTime: 'Aggiungi Tempo',
    },

    // Result modal component
    result: {
      title: 'Comunica Risultato',
      editTitle: 'Modifica Risultato',
      tableNumber: 'Tavolo {number}',
      currentResult: 'Risultato Attuale: {result}',
      reportedBy: 'Comunicato da: {name}',
      judgeEditWarning: 'Come arbitro/organizzatore, puoi correggere il risultato comunicato dai giocatori.',

      // Match format
      matchFormat: 'Formato Match',
      bestOf1: 'Best of 1',
      bestOf3: 'Best of 3',
      bestOf5: 'Best of 5',

      // Game selection
      selectWinner: 'Seleziona il vincitore di ogni partita',
      currentScore: 'Punteggio Attuale: {p1}-{p2}-{draws}',
      game: 'Partita {number}',
      draw: 'Pareggio',

      // Forfeit
      orDeclareForfeit: 'o dichiara un forfait',
      declareForfeit: 'Dichiara Forfait',
      forfeitHelp: 'Un giocatore non si è presentato o ha abbandonato? Seleziona il vincitore per forfait.',
      forfeit: 'Forfait',

      // Edit reason
      editReason: 'Motivo della Modifica',
      editReasonRequired: 'Motivo della Modifica *',
      editReasonPlaceholder: 'Es: Errore di inserimento, reclamo giocatore...',

      // Buttons
      cancel: 'Annulla',
      submit: 'Salva Risultato',
      update: 'Aggiorna Risultato',
      submitting: 'Salvataggio...',

      // Messages
      success: 'Risultato salvato con successo',
      error: 'Errore nel salvataggio del risultato',
      updateSuccess: 'Risultato aggiornato con successo',
      updateError: 'Errore nell\'aggiornamento del risultato',
      reasonRequired: 'Indica il motivo della modifica',
      invalidResult: 'Risultato non valido. Controlla le selezioni.',

      // Result types
      bye: 'Bye',
      drawResult: 'Pareggio',
      forfeitResult: 'Forfait',
    },

    // Standings table component
    standings: {
      noStandings: 'Nessuna classifica disponibile',
      afterFirstMatch: 'La classifica apparirà dopo il primo match',

      // Tabs (for Hybrid tournaments)
      roundsStandingsTab: 'Classifica dei Round',
      roundsStandingsTabShort: 'Round',
      playoffStandingsTab: 'Classifica Playoff',
      playoffStandingsTabShort: 'Playoff',
      finalStandingsTab: 'Classifica Finale',
      finalStandingsTabShort: 'Finale',
      remainingStandings: 'Resto della Classifica',
      individualStandingsTab: 'Classifica Individuale',
      individualStandingsTabShort: 'Giocatori',

      // Headers
      rank: 'Posizione',
      player: 'Giocatore',
      points: 'Punti',
      record: 'V-S-P',
      recordSE: 'V-S',
      gamesRecord: 'Partite',
      omw: 'OMW%',
      gw: 'GW%',
      ogw: 'OGW%',
      status: 'Stato',

      // Tooltips
      omwTooltip: 'Opponent Match Win Percentage',
      gwTooltip: 'Game Win Percentage',
      ogwTooltip: 'Opponent Game Win Percentage',
      tiebreaker1: '(Tie-breaker 1)',
      tiebreaker2: '(Tie-breaker 2)',
      tiebreaker3: '(Tie-breaker 3)',

      // Status
      active: 'Attivo',
      dropped: 'Ritirato',

      // Legend
      legend: 'Legenda Tiebreaker:',
      omwDescription: 'Percentuale di vittorie dei tuoi avversari (minimo 33,33% per avversario)',
      gwDescription: 'Percentuale partite vinte (minimo 33,33%)',
      ogwDescription: 'Percentuale di vittorie delle partite dei tuoi avversari',
      tiebreakOrder: 'In caso di parità di punti, la classifica è determinata da OMW%, poi GW%, poi OGW%',
    },

    // Team standings (for inter-team tournaments)
    teamStandings: {
      team: 'Team',
      members: 'Partecipanti',
      avgPlacement: 'Piazzamento Medio',
      avgPoints: 'Punti Medi',
      noTeams: 'Nessun team con 2+ membri partecipanti',
      tab: 'Classifica Team',
      tabShort: 'Team',
      podiumTitle: 'Podio dei Team',
      minParticipantsNote: 'Vengono visualizzati solo i team con almeno 2 partecipanti al torneo.',
      ourResults: 'I nostri risultati',
    },

    // Match incidents component
    incidents: {
      callJudge: 'Chiama un arbitro',
      matchIncidents: 'Incidenti del match',
      match: 'Match',
      player1: 'Giocatore 1',
      player2: 'Giocatore 2',
      reportedIncidents: 'Incidenti segnalati ({count})',
      resolveAll: 'Risolvi tutto',
      noUnresolvedIncidents: 'Nessun incidente non risolto per questo match',
      describeIssue: 'Descrivi il problema riscontrato',
      placeholder: 'Es: Il mio avversario ha giocato una carta vietata, c\'è un disaccordo sulle regole, etc.',
      characterCount: '{current}/500 caratteri',
      noteLabel: 'Nota',
      noteText: 'La tua segnalazione sarà visibile agli arbitri e organizzatori. Un arbitro ti contatterà a breve per risolvere il problema.',
      sending: 'Invio...',
      reportIncident: 'Segnala incidente',
      mustBePlayer: 'Devi essere un giocatore in questo match per segnalare un incidente',
      resolveTitle: 'Risolvi incidenti',
      resolveMessage: 'Sei sicuro di voler risolvere tutti gli incidenti di questo match? Questa azione segnerà tutti gli incidenti come risolti.',
      resolveConfirm: 'Risolvi',
      createSuccess: 'Incidente segnalato con successo. Un arbitro sarà notificato.',
      createError: 'Errore durante la segnalazione',
      resolveSuccess: 'Incidente(i) risolto(i) con successo',
      resolveError: 'Errore durante la risoluzione',
    },

    // Podium component
    podium: {
      title: 'Podio',
      points: '{points} pt',
    },

    // Bracket component
    bracket: {
      noEliminationYet: 'Nessun round di eliminazione ancora',
      eliminationBracket: 'Tabellone di eliminazione',
      bye: 'Bye',
      forfeit: 'Forfait',
      draw: 'Pareggio',
      notStartedYet: 'Il tabellone sarà disponibile una volta iniziato il primo round',
      waitForOrganizer: 'Attendi che l\'organizzatore avvii il primo round di eliminazione.',
    },

    // Tournament admin page
    admin: {
      // Page metadata
      pageTitle: 'Amministrazione Torneo',
      backToTournament: '← Torna al torneo',

      // Tabs
      participantsTab: 'Partecipanti',
      roundsTab: 'Round',
      bracketTab: 'Tabellone',
      staffTab: 'Staff',
      historyTab: 'Cronologia',
      permissionsTab: 'Permessi',
      settingsTab: 'Impostazioni & Azioni',

      // Settings
      publicDecklists: 'Decklist pubbliche',
      publicDecklistsDescription: 'Rendi le decklist visibili a tutti i partecipanti durante il torneo',
      publicColors: 'Colori pubblici',
      publicColorsDescription: 'Rendi i colori dei deck visibili a tutti i partecipanti durante il torneo',
      publicStandings: 'Classifica visibile',
      publicStandingsDescription: 'Mostra la classifica a giocatori e spettatori durante il torneo. Lo staff la vede sempre e viene rivelata a tutti al termine del torneo.',
      liveStandings: 'Classifica in tempo reale',
      liveStandingsDescription: 'Aggiorna la classifica dopo ogni match. Se disattivato, si aggiorna solo quando tutti i match del round sono terminati. Vale anche per lo staff.',
      tools: 'Strumenti',
      quickOptions: 'Opzioni rapide',
      publicTournament: 'Torneo pubblico',
      publicTournamentDescription: 'Il torneo sarà visibile a tutti nella lista dei tornei del sito',
      broadcastMessageTitle: 'Messaggio broadcast',

      // Actions
      actions: 'Azioni',
      view: 'Visualizza',
      edit: 'Modifica',
      duplicate: 'Duplica',
      publish: 'Apri iscrizioni',
      start: 'Inizia',
      cancelStart: 'Annulla avvio',
      startTopCut: 'Avvia Top Cut',
      cancel: 'Annulla',
      judgeViewMode: 'Modalità Visualizzazione (Arbitro)',

      // Recalculate standings
      recalculateStandings: 'Ricalcola classifica',
      recalculateStandingsTooltip: 'Forza il ricalcolo della classifica',
      standingsRecalculated: 'Classifica ricalcolata con successo',
      recalculateError: 'Errore durante il ricalcolo della classifica',

      // Broadcast message
      broadcastMessage: 'Messaggio di trasmissione',
      broadcastMessageButton: 'Messaggio di trasmissione',
      broadcastMessageDescription: 'Questo messaggio sarà visibile a tutti i partecipanti',
      broadcastMessagePlaceholder: 'Esempio: Il torneo finisce stasera, riprende domani alle 20:00',
      broadcastMessageUpdated: 'Messaggio di trasmissione aggiornato',
      broadcastMessageError: 'Errore nell\'aggiornamento del messaggio',
      characters: 'caratteri',
      clearMessage: 'Cancella messaggio',
      save: 'Salva',
      saving: 'Salvataggio...',

      // Staff section
      tournamentOrganizerTitle: 'Organizzatore del Torneo',
      you: '(tu)',
      organizerResponsibilities: 'Responsabile dell\'organizzazione',
      headJudgeTitle: 'Arbitro Principale',
      headJudgeResponsibilities: 'Arbitro capo del torneo',
      judgesTitle: 'Arbitri',

      // Participants section
      decklistVisibility: 'Visibilità Decklist',
      decklistVisibilityHelp: 'L\'arbitro principale e gli arbitri approvati possono visualizzare le decklist dei giocatori registrati.',
      refreshDecklists: 'Aggiorna Liste',
      searchParticipants: 'Cerca partecipanti...',
      filterAll: 'Tutti',
      filterPending: 'In attesa',
      filterWaitlisted: 'Lista d\'attesa',
      filterNotCheckedIn: 'Non registrato',
      filterNoDeck: 'Senza deck',
      filterNoColors: 'Senza colori',
      refreshHistory: 'Aggiorna Cronologia',
      droppedAfterRound: 'Ritirato',
      registeredOn: 'Registrato il',
      note: 'Nota: ',
      staffNote: 'Staff: ',
      staffNotesButton: 'Note staff',
      staffNotesTitle: 'Note dello Staff',
      staffNotesDescription: 'Questa nota è visibile a tutto lo staff del torneo',
      staffNotesPlaceholder: 'Aggiungi una nota su questo partecipante...',
      staffNotesUpdated: 'Note staff aggiornate',
      staffNotesError: 'Errore durante l\'aggiornamento delle note staff',
      staffNotesClear: 'Cancella nota',
      filterHasNote: 'Con nota',
      filterHasStaffNote: 'Con nota staff',
      viewDecklist: 'Visualizza Decklist',
      dropFromTournament: 'Ritira dal Torneo',
      cancelDrop: 'Annulla ritiro',
      recentDropsTitle: 'Giocatori che si sono ritirati in questo round',
      recentDropsDescription: 'Questi giocatori possono essere reintegrati nel torneo.',
      approve: 'Approva',
      reject: 'Rifiuta',
      waitlist: 'Metti in lista d\'attesa',
      remove: 'Rimuovi',
      noParticipants: 'Nessun partecipante ancora',

      // Toast messages - Success
      participantApproved: 'Partecipante approvato',
      participantRejected: 'Partecipante rifiutato',
      participantWaitlisted: 'Giocatore messo in lista d\'attesa',
      participantRemoved: 'Partecipante rimosso',
      playerDropped: 'Giocatore ritirato dal torneo',
      playerUndropped: 'Il ritiro del giocatore è stato annullato',
      tournamentStarted: 'Torneo iniziato',
      tournamentCancelled: 'Torneo annullato',
      tournamentPublished: 'Iscrizioni aperte',
      topCutStarted: 'Top Cut avviato con successo',

      // Toast messages - Errors
      noAccess: 'Non hai accesso a questa pagina',
      approvalError: 'Errore nell\'approvazione',
      rejectionError: 'Errore nel rifiuto',
      waitlistError: 'Errore nella messa in lista d\'attesa',
      removalError: 'Errore nella rimozione',
      dropError: 'Errore nel ritiro',
      undropError: 'Errore nell\'annullamento del ritiro',
      startError: 'Errore nell\'avvio',
      cancelStartError: 'Errore nell\'annullamento dell\'avvio',
      cannotCancelStartWithRounds: 'Impossibile annullare l\'avvio: i round sono già stati generati',
      cancelError: 'Errore nell\'annullamento',
      publishError: 'Errore nell\'apertura delle iscrizioni',
      topCutStartError: 'Errore nell\'avvio del Top Cut',
      updateError: 'Errore nell\'aggiornamento',
      noApprovedPlayers: 'Nessun giocatore approvato per iniziare il torneo',
      minimumTwoPlayers: 'Minimo 2 giocatori approvati richiesti',
      tournamentNotFound: 'Torneo non trovato',

      // Dialogs
      publishDialog: {
        title: 'Apri iscrizioni',
        message: 'Sei sicuro di voler aprire le iscrizioni? I giocatori potranno iscriversi al torneo.',
        confirm: 'Apri iscrizioni',
        cancel: 'Annulla',
      },
      startDialog: {
        title: 'Inizia Torneo',
        message: 'Sei sicuro di voler iniziare il torneo? Le registrazioni saranno chiuse e non potrai più modificarle.',
        confirm: 'Inizia',
        cancel: 'Annulla',
      },
      startWithExclusionsDialog: {
        title: 'Giocatori non registrati',
        message: 'I seguenti giocatori non hanno effettuato il check-in e saranno esclusi dal torneo:',
        confirm: 'Inizia comunque',
        cancel: 'Annulla',
      },
      cancelStartDialog: {
        title: 'Annulla Avvio',
        message: 'Sei sicuro di voler annullare l\'avvio del torneo? Il torneo tornerà allo stato pubblicato e le registrazioni saranno riaperte.',
        confirm: 'Annulla avvio',
        cancel: 'Indietro',
      },
      cancelDialog: {
        title: 'Annulla Torneo',
        message: 'Sei sicuro di voler annullare il torneo? Questa azione è irreversibile.',
        confirm: 'Sì, annulla',
        cancel: 'No, mantieni',
      },
      approveDialog: {
        title: 'Approva Partecipante',
        message: 'Sei sicuro di voler approvare questo partecipante?',
        confirm: 'Approva',
        cancel: 'Annulla',
        overwriteStreamUrl: 'Sovrascrivi il link dello stream del torneo con quello dello streamer',
      },
      rejectDialog: {
        title: 'Rifiuta Partecipante',
        message: 'Sei sicuro di voler rifiutare questo partecipante?',
        confirm: 'Rifiuta',
        cancel: 'Annulla',
      },
      removeDialog: {
        title: 'Rimuovi Partecipante',
        message: 'Sei sicuro di voler rimuovere questo partecipante?',
        confirm: 'Rimuovi',
        cancel: 'Annulla',
      },
      dropDialog: {
        title: 'Ritira dal Torneo',
        message: 'Sei sicuro di voler ritirare questo giocatore dal torneo? Questa azione è irreversibile. Tutti i match in sospeso saranno dichiarati forfait e il giocatore rimarrà in classifica ma sarà segnato come ritirato.',
        confirm: 'Ritira',
        cancel: 'Annulla',
      },
      topCutDialog: {
        title: 'Avvia Top Cut',
        message: 'Tutti i turni svizzeri sono completi. Vuoi avviare il tabellone di eliminazione con i migliori {size} giocatori in base alla classifica?',
        confirm: 'Avvia Top Cut',
        cancel: 'Annulla',
      },

      // Permissions table
      permissionsTitle: 'Tabella dei Permessi',
      permissionsNote: 'Nota:',
      permissionsNoteText: 'I permessi mostrati sopra sono basati sull\'analisi del codice attuale. I giudici hanno accesso in sola lettura alla pagina di amministrazione del torneo.',
      permissionsTable: {
        action: 'Azione',
        creatorAdmin: 'Creatore / Admin',
        headJudge: 'Giudice Capo',
        judge: 'Giudice',
        // Simplified permissions
        fullManagement: 'Gestione completa (modificare, pubblicare, avviare, annullare, eliminare, gestire staff e partecipanti)',
        roundsAndMatches: 'Gestire i turni e modificare i match',
        publishDecklistsAndTimer: 'Pubblicare le decklist, avviare il timer',
        resultsAndOverride: 'Inserire e modificare i risultati',
        reportResultsOnly: 'Inserire i risultati (senza modificare)',
        timeExtension: 'Aggiungere estensione di tempo',
        viewDecklistsDuringTournament: 'Vedere le decklist (durante il torneo)',
        viewAdminPage: 'Accedere alla pagina admin, storico, classifica',
        // Legacy keys kept for compatibility
        tournamentManagement: 'Gestione del Torneo',
        createTournament: 'Creare un torneo',
        editTournament: 'Modificare il torneo',
        deleteTournament: 'Eliminare il torneo',
        publishTournament: 'Aprire le iscrizioni',
        startTournament: 'Avviare il torneo',
        cancelTournamentDraft: 'Annullare il torneo (Bozza/Pubblicato)',
        cancelTournamentOngoing: 'Annullare il torneo (In corso)',
        cancelStart: 'Annullare l\'avvio',
        editPublishStart: 'Modificare, pubblicare, avviare, annullare il torneo',
        publishDecklists: 'Pubblicare le decklist',
        manageStaff: 'Gestire lo staff (aggiungere/rimuovere)',
        participantManagement: 'Gestione dei Partecipanti',
        manageParticipants: 'Approvare, rifiutare, rimuovere, ritirare, check-in',
        approveParticipant: 'Approvare un partecipante',
        rejectParticipant: 'Rifiutare un partecipante',
        waitlistParticipant: 'Mettere in lista d\'attesa',
        removeParticipant: 'Rimuovere un partecipante',
        dropPlayer: 'Ritirare un giocatore',
        manualCheckIn: 'Check-in manuale (se deck non richiesto)',
        cancelCheckIn: 'Annullare il check-in',
        roundManagement: 'Gestione dei Turni',
        manageRounds: 'Generare, pubblicare, eliminare turni, modificare partite',
        generateRounds: 'Generare i turni',
        publishRounds: 'Pubblicare i turni',
        deleteRounds: 'Eliminare i turni',
        editMatches: 'Modificare le partite',
        startTimer: 'Avviare il timer',
        addTimeExtension: 'Aggiungere estensione di tempo',
        resultReporting: 'Inserimento dei Risultati',
        reportResults: 'Inserire i risultati',
        overrideResults: 'Modificare risultati completati',
        consultation: 'Consultazione',
        viewDecklists: 'Visualizzare le decklist',
        viewDecklistsCompleted: 'Visualizzare le decklist (torneo completato)',
        viewHistory: 'Visualizzare la cronologia',
        viewStandings: 'Visualizzare la classifica',
        viewAll: 'Cronologia, classifica, decklist (dopo il torneo), pagina admin',
      },
    },

    // Result modal
    resultModal: {
      // Titles
      reportResult: 'Segnala Risultato',
      editResult: 'Modifica Risultato',
      table: 'Tavolo',

      // Current result section
      currentResult: 'Risultato attuale:',
      winner: 'Vincitore',
      reportedBy: 'Segnalato da:',

      // Override section
      overrideCheckbox: 'Sovrascrivere il risultato esistente',
      overrideHelp: 'Come giudice/organizzatore, puoi correggere il risultato segnalato',
      overrideReasonLabel: 'Motivo della modifica',
      overrideReasonRequired: 'Motivo della modifica *',
      overrideReasonPlaceholder: 'Es: Errore di inserimento, reclamo del giocatore...',

      // Format section
      matchFormat: 'Formato del match',
      bestOf1: 'Best of 1',
      bestOf3: 'Best of 3',
      bestOf5: 'Best of 5',

      // Elimination warning
      eliminationWarning: 'Match a Eliminazione',
      eliminationWarningMessage: 'Questo match non può terminare in parità. Una partita può essere pari, ma il match deve avere un vincitore.',

      // Game selection
      selectWinner: 'Seleziona il vincitore di ogni partita',
      currentScore: 'Punteggio attuale: {score}',
      game: 'Partita {number}',
      draw: 'Pareggio',
      you: '(tu)',

      // Forfeit section
      orDeclare: 'o dichiarare un forfait',
      declareForfeit: 'Dichiarare forfait',
      forfeitHelp: 'Un giocatore non si è presentato o si è ritirato? Clicca sul suo nome per dichiarare la sua sconfitta per forfait.',
      forfeit: 'Forfait',

      // Actions
      cancel: 'Annulla',
      submit: 'Segnala risultato',
      submitEdit: 'Modifica risultato',
      submitting: 'Salvataggio...',

      // Toast messages
      successReport: 'Risultato segnalato con successo',
      successEdit: 'Risultato modificato con successo',
      errorReport: 'Errore durante la segnalazione del risultato',
      errorEdit: 'Errore durante la modifica del risultato',
      errorReasonRequired: 'Si prega di indicare il motivo della modifica',
      errorInvalidResult: 'Risultato non valido. Si prega di verificare le selezioni.',

      // Validation messages
      validation: {
        tooManyGames: 'Troppe partite giocate',
        winsExceedRequired: '{wins} vittorie sono sufficienti',
        noDrawAfterWin: 'Nessun pareggio possibile dopo una vittoria decisiva',
        onlyOneDrawAllowed: 'Solo un pareggio consentito per match',
        matchIncomplete: 'Match incompleto - timer non scaduto',
        noDrawInElimination: 'Nessun pareggio nei turni eliminatori',
        availableWhenExpired: 'Questo risultato sarà disponibile quando il timer scade',
        timerExpired: 'Timer scaduto - tutti i risultati sono disponibili',
        timerRunning: 'Timer in corso - alcuni risultati richiedono che il timer scada',
      },
    },

    // Registration modal
    registrationModal: {
      // Title
      title: 'Iscrizione al torneo',

      // Warnings
      waitlistWarning: 'Il torneo è completo. Sarai aggiunto alla lista d\'attesa.',
      waitlistWarningStrong: 'Attenzione:',
      fullWarning: 'Tutti i posti giocatore (inclusa la lista d\'attesa) sono occupati. Puoi iscriverti come arbitro o streamer.',
      fullWarningStrong: 'Torneo completo:',
      headJudgeWarning: 'Sei già arbitro principale di questo torneo. Non puoi iscriverti come arbitro.',
      headJudgeWarningStrong: 'Arbitro principale:',

      // Role section
      roleLabel: 'Ruolo',
      roleRequired: 'Ruolo *',
      playerRole: 'Giocatore',
      playerDescription: 'Partecipare al torneo come giocatore',
      judgeRole: 'Arbitro',
      judgeDescription: 'Arbitrare le partite del torneo',
      streamerRole: 'Streamer',
      streamerDescription: 'Trasmettere il torneo in streaming',
      fullBadge: '(Completo)',
      headJudgeBadge: '(Arbitro principale)',

      // Stream URL section
      streamUrlLabel: 'URL dello stream',
      streamUrlRequired: 'URL dello stream *',
      streamUrlPlaceholder: 'https://twitch.tv/tuo-canale',
      streamUrlHelp: 'URL del tuo canale Twitch, YouTube o altra piattaforma di streaming',

      // Notes section
      notesLabel: 'Note',
      notesPlaceholder: 'Informazioni aggiuntive...',
      notesHelp: 'Informazioni aggiuntive per l\'organizzatore (disponibilità, preferenze, ecc.).',
    notesDeckWarning: 'Non inserire qui la tua deck list.',

      // Actions
      cancel: 'Annulla',
      register: 'Iscriviti',
      registering: 'Iscrizione...',

      // Colors section (when requireColors is enabled)
      colorsLabel: 'Colori del deck',
      colorsHelp: 'Seleziona 1 o 2 colori corrispondenti al tuo deck',
      selectedColors: 'Colori selezionati',
      colorsAtCheckInTitle: 'Colori richiesti al check-in',
      colorsAtCheckInMessage: 'Dovrai selezionare i tuoi colori durante il check-in prima del torneo. Puoi selezionarli ora o durante il check-in.',

      // Toast messages
      successRegister: 'Iscrizione riuscita!',
      errorRegister: 'Errore durante l\'iscrizione',
      errorDeckRequired: 'Si prega di selezionare un deck',
      errorColorsRequired: 'Si prega di selezionare almeno un colore',
      errorStreamUrlRequired: 'Si prega di inserire l\'URL del tuo stream',

      // Important reminder
      importantLabel: 'Importante:',
      rulesReminder: 'Iscrivendoti, ti impegni a rispettare le regole del torneo. Si prega di leggere attentamente la descrizione completa del torneo prima di confermare la tua iscrizione.',

      // Check-in info (when registering outside check-in period)
      deckAtCheckInTitle: 'Deck richiesto al check-in',
      deckAtCheckInMessage: 'La registrazione del tuo deck è obbligatoria per poter effettuare il check-in. Puoi selezionarlo e modificarlo in qualsiasi momento dopo l\'iscrizione.',
      deckModifiableUntilStart: 'Puoi modificare il tuo deck fino all\'inizio del torneo.',
    },

    // Check-in
    checkIn: {
      // Modal
      title: 'Check-in',
      confirmPresenceTitle: 'Conferma la tua presenza',
      confirmPresenceMessage: 'Stai per confermare la tua partecipazione al torneo.',
      deckRequiredTitle: 'Deck richiesto',
      deckRequiredMessage: 'Devi selezionare il tuo deck per questo torneo. Una volta effettuato il check-in, non potrai più modificarlo.',
      deckRequiredBeforeCheckIn: 'Devi selezionare un deck prima di poter effettuare il check-in. Chiudi questa finestra e utilizza il pulsante "Seleziona un deck" nella sezione "La mia partecipazione".',
      colorsRequiredTitle: 'Colori richiesti',
      colorsRequiredBeforeCheckIn: 'Devi selezionare i tuoi colori prima di poter effettuare il check-in. Chiudi questa finestra e utilizza il pulsante "Seleziona colori" nella sezione "La mia partecipazione".',

      // Buttons
      checkInButton: 'Check-in',
      checkingIn: 'Check-in in corso...',

      // Status
      checkedIn: 'Checked-in',
      notCheckedIn: 'Non checked-in',

      // Toast messages
      successCheckIn: 'Check-in riuscito!',
      errorCheckIn: 'Errore durante il check-in',

      // Admin
      manualCheckIn: 'Check-in manuale',
      adminCheckInSuccess: 'Partecipante checked-in con successo',
      adminCheckInError: 'Errore durante il check-in manuale',
      cancelCheckIn: 'Annulla check-in',
      cancelCheckInSuccess: 'Check-in annullato con successo',
      cancelCheckInError: 'Errore durante l\'annullamento del check-in',

      // Modify deck
      modifyDeck: 'Modifica deck',
      modifyDeckSuccess: 'Deck aggiornato con successo',
      modifyDeckError: 'Errore durante l\'aggiornamento del deck',
    },

    // Deck selector
    deckSelector: {
      // Label
      deckLabel: 'Deck',
      deckRequired: 'Deck *',
      deckOptional: 'Deck (opzionale)',

      // Loading & Error states
      loadingDecks: 'Caricamento dei tuoi deck...',
      errorLoadingDecks: 'Errore durante il caricamento dei deck',

      // No decks found
      noDeckFound: 'Nessun deck compatibile trovato',
      noDeckFoundHelp: 'Devi creare un deck in formato {format} per partecipare a questo torneo.',
      formatCore: 'CORE',
      formatCoreOrInfinity: 'CORE o INFINITY',
      formatUnrestricted: 'UNRESTRICTED',

      // Dropdown
      selectDeck: 'Seleziona un deck',
      validDecks: 'Deck validi',
      invalidDecks: 'Deck non validi (non selezionabili)',

      // Deck info
      invalidDeckWarning: 'Questo deck non è valido per il torneo',
      coreOnlyHelp: 'Solo i deck validi in formato CORE possono essere selezionati',
      coreAndInfinityHelp: 'I deck CORE e INFINITY validi possono essere selezionati',
      unrestrictedHelp: 'Tutti i deck possono essere selezionati, nessuna restrizione',
      deckModifiableUntilStart: 'Puoi modificare il tuo deck fino all\'inizio del torneo.',
      noDeck: 'Nessun deck',

      // Info notice
      deckCopyNotice: 'Da sapere:',
      deckCopyNoticeText: 'Al momento dell\'iscrizione, verrà creata una copia del tuo deck per il torneo. Le modifiche future al tuo deck non saranno prese in considerazione.',
      deckReselectNotice: 'Se selezioni lo stesso deck, la versione attuale sostituirà quella registrata per il torneo.',
    },

    // Tournament history
    history: {
      noActions: 'Nessuna azione registrata per il momento',
      system: 'Sistema',

      // Action types
      tournamentCreated: 'Torneo creato',
      tournamentUpdated: 'Torneo modificato',
      tournamentPublished: 'Iscrizioni aperte',
      tournamentStarted: 'Torneo iniziato',
      tournamentStartCancelled: 'Avvio del torneo annullato',
      tournamentCompleted: 'Torneo completato',
      tournamentCancelled: 'Torneo annullato',
      roundGenerated: 'Round {number} generato',
      roundPublished: 'Round {number} pubblicato',
      roundDeleted: 'Round {number} eliminato ({count} match{plural})',
      timerStarted: 'Timer avviato - Round {number}',
      matchEdited: 'Match modificato (Round {number})',
      resultReported: 'Risultato segnalato (Round {number}){players}',
      resultOverridden: 'Risultato sovrascritto dall\'arbitro (Round {number}){players}',
      playerDropped: 'DROP (R{number}) "{name}"',
      playerUndropped: 'UNDROP (R{number}) "{name}"',
      timeExtensionAdded: 'Estensione di tempo (+{minutes}min) - Round {number}{players}',

      // Player labels
      player1: 'Giocatore 1',
      vs: 'vs',
      bye: 'BYE',

      // Result details
      type: 'Tipo',
      reason: 'Motivo',
      totalExtension: 'Totale',

      // Filters
      filter: 'Filtra',
      filterByType: 'Filtra per tipo di azione',
      selectAll: 'Tutti',
      selectNone: 'Nessuno',
      noMatchingActions: 'Nessuna azione corrisponde ai filtri',
      filterLabels: {
        created: 'Creato',
        updated: 'Aggiornato',
        published: 'Pubblicato',
        started: 'Iniziato',
        startCancelled: 'Avvio annullato',
        roundGenerated: 'Turno generato',
        roundPublished: 'Turno pubblicato',
        roundDeleted: 'Turno eliminato',
        timerStarted: 'Timer avviato',
        matchEdited: 'Match modificato',
        resultReported: 'Risultato riportato',
        resultOverridden: 'Risultato modificato',
        playerDropped: 'Giocatore ritirato',
        playerUndropped: 'Giocatore reintegrato',
        completed: 'Completato',
        cancelled: 'Annullato',
        timeExtension: 'Estensione di tempo',
      },
    },

    // Tournament Guide
    tournamentGuide: {
      title: 'Guida per Organizzatori di Tornei',
      description: 'Scopri come creare e gestire un torneo Lorcana su LorcaHub',
      subtitle: 'Guida completa per organizzare e gestire con successo il tuo torneo Lorcana',
      backToTournaments: 'Torna ai Tornei',
      tableOfContents: 'Sommario',
      tipsLabel: 'Suggerimenti',
      sections: {
        introduction: 'Introduzione',
        beforeStarting: 'Prima di iniziare',
        creating: 'Creare un Torneo',
        during: 'Durante il Torneo',
        after: 'Dopo il Torneo',
        glossary: 'Glossario',
        faq: 'Domande Frequenti',
      },
      introduction: {
        paragraphs: [
          'Benvenuti nella guida completa per organizzare tornei Lorcana su LorcaHub!',
          'LorcaHub offre un sistema completo di gestione tornei con più formati: Sistema Svizzero, Eliminazione Singola e Ibrido.',
          'Questa guida fornisce tutte le informazioni necessarie per un torneo di successo.',
        ],
      },
      beforeStarting: {
        items: [
          { title: 'Definire il Formato', description: 'Scegli tra CORE o INFINITY.' },
          { title: 'Determinare la Struttura', description: 'Girone Svizzero, Eliminazione Singola o Ibrido.' },
          { title: 'Scegliere Formato Match', description: 'Best of 1, 3 o 5.' },
          { title: 'Pianificare la Logistica', description: 'Prenotare sede, calcolare durata.' },
          { title: 'Costruire il Team (Staff)', description: 'Admin (pieni diritti), Head Judge (regole e decklist), Judge (assistono head judge).' },
        ],
      },
      creating: {
        steps: [
          { title: 'Informazioni Generali', description: 'Inserire informazioni base.', tips: ['Scegliere nome descrittivo'] },
          { title: 'Configurazione Torneo', description: 'Configurare impostazioni di gioco.', tips: ['Usare tabella raccomandazioni'] },
          { title: 'Luogo e Organizzazione', description: 'Specificare luogo e team staff.', tips: ['Usare indirizzo completo', 'Aggiungere staff: Admin, Head Judge, Judge'] },
          { title: 'Capacità e Proxy', description: 'Max giocatori, quota e regole proxy.', tips: ['Limitare giocatori', 'Configurare proxy per capitolo', 'Usare "Decklist obbligatoria (esterna)" per tornei fisici con decklist cartacea'] },
          { title: 'Configurazione Ibrida', description: 'Configurare dimensione Top Cut.', tips: ['Top Cut deve essere potenza di 2'] },
          { title: 'Presentazione', description: 'Aggiungere descrizione e banner.', tips: ['Caricare banner personalizzato', 'Includere info premi'] },
          { title: 'Pubblicazione', description: 'Pubblicare torneo.', tips: ['Controllare tutte le impostazioni'] },
        ],
      },
      during: {
        tasks: [
          { title: 'Avviare Torneo', description: 'Avviare dalla pagina admin.', actions: ['Verificare mazzi', 'Confermare giocatori'] },
          { title: 'Gestione Turni', description: 'Gestire ogni turno.', actions: ['Pubblicare turno', 'Timer si avvia automaticamente (se configurato)'] },
          { title: 'Gestione Incidenti', description: 'Gestire situazioni speciali.', actions: ['Usare sistema incidenti'] },
          { title: 'Top Cut', description: 'Avviare fase eliminazione.', actions: ['Controllare classifica svizzera finale'] },
          { title: 'Comunicazione', description: 'Mantenere comunicazione chiara.', actions: ['Annunciare inizio turni'] },
        ],
      },
      after: {
        items: [
          'Terminare torneo',
          'Classifica finale calcolata automaticamente',
          'Giocatori possono vedere storico',
          'Esportare risultati',
          'Ringraziare giocatori',
        ],
      },
      glossary: {
        terms: [
          { term: 'Girone Svizzero', definition: 'Sistema di accoppiamento con punteggi simili.' },
          { term: 'Eliminazione Singola', definition: 'Formato bracket con eliminazione.' },
          { term: 'Ibrido', definition: 'Combinazione girone svizzero e Top Cut.' },
          { term: 'Top Cut', definition: 'Fase eliminazione con top X giocatori.' },
          { term: 'BYE', definition: 'Giocatore non gioca, riceve vittoria automatica.' },
          { term: 'Match Points', definition: '3 per vittoria, 1 per pareggio, 0 per sconfitta.' },
          { term: 'OMW%', definition: 'Percentuale vittorie degli avversari.' },
          { term: 'GW%', definition: 'Percentuale vittorie partite.' },
          { term: 'OGW%', definition: 'Percentuale vittorie partite avversari.' },
          { term: 'Best of 1 (BO1)', definition: 'Una partita decide.' },
          { term: 'Best of 3 (BO3)', definition: 'Primo a 2 vittorie vince.' },
          { term: 'Best of 5 (BO5)', definition: 'Primo a 3 vittorie vince.' },
          { term: 'CORE', definition: 'Solo carte set regolari.' },
          { term: 'INFINITY', definition: 'Tutte le carte disponibili.' },
          { term: 'Proxies', definition: 'Carte sostitutive. Organizzatore può vietarle, permetterle per tutti i capitoli, o selezionare capitoli specifici.' },
          { term: 'Staff Torneo', definition: 'Team: Creatore (pieni diritti), Admin (stessi diritti), Head Judge (regole, decklist), Judge (assistono).' },
          { term: 'Drop', definition: 'Giocatore si ritira.' },
          { term: 'Incidente', definition: 'Evento richiede arbitro.' },
          { term: 'Game Loss', definition: 'Penalità: perdita partita.' },
          { term: 'Match Loss', definition: 'Penalità: perdita match.' },
          { term: 'Decklist obbligatoria (esterna)', definition: 'Opzione torneo dove la decklist è obbligatoria ma gestita esternamente dagli admin (es: decklist cartacea in negozio). I giocatori non devono registrare nulla su LorcaHub, e gli admin possono aggiungere partecipanti manuali senza account.' },
        ],
      },
      faq: {
        questions: [
          { question: 'Quanti turni svizzeri?', answer: 'Usare tabella raccomandazioni.' },
          { question: 'Cosa con numero dispari giocatori?', answer: 'Un giocatore riceve automaticamente BYE.' },
          { question: 'Modificare impostazioni dopo pubblicazione?', answer: 'Alcune impostazioni possono essere modificate.' },
          { question: 'Come funzionano accoppiamenti svizzeri?', answer: 'Giocatori con punteggi simili sono accoppiati.' },
          { question: 'Parità?', answer: 'Sistema usa tiebreaker: OMW% > GW% > OGW%.' },
          { question: 'Gestire imbroglio?', answer: 'Usare sistema incidenti.' },
          { question: 'Quando avviare Top Cut?', answer: 'Dopo tutti i turni svizzeri.' },
          { question: 'Modificare mazzo durante torneo?', answer: 'No, salvo permesso esplicito.' },
          { question: 'Annullare torneo avviato?', answer: 'Sì, ma solo admin può annullare torneo in corso.' },
          { question: 'Durata turno?', answer: '30-40min per BO1, 50-60min per BO3, 80-100min per BO5.' },
          { question: 'Posso aggiungere partecipanti senza account Discord?', answer: 'Sì, se la registrazione del mazzo non è richiesta, puoi aggiungere partecipanti manualmente dalla pagina admin. Questo permette di registrare giocatori senza account Discord/LorcaHub, come bambini. Se i colori sono richiesti (ma non il mazzo completo), puoi specificarli durante l\'aggiunta.' },
          { question: 'Qual è la differenza tra "Deck obbligatorio" e "Decklist obbligatoria"?', answer: '"Deck obbligatorio" obbliga i giocatori a registrare il loro deck completo su LorcaHub. "Decklist obbligatoria (gestione esterna)" significa che la decklist è obbligatoria ma gestita al di fuori di LorcaHub (es: decklist cartacea in negozio). Con l\'opzione esterna, i giocatori non devono compilare nulla su LorcaHub e gli admin possono aggiungere partecipanti manuali senza account.' },
        ],
      },
      cta: {
        title: 'Pronto a creare il tuo torneo?',
        description: 'Ora hai tutte le informazioni per un torneo di successo!',
        button: 'Crea Torneo',
      },

      discord: {
        title: 'Hai bisogno di aiuto o una dimostrazione?',
        description: 'Unisciti al nostro server Discord per fare domande, richiedere una dimostrazione del sistema di tornei o chattare con la community degli organizzatori!',
        button: 'Unisciti a Discord',
      },
    },

    // Common translations
    // Pagina I Miei Tornei
    myTournaments: {
      title: 'I Miei Tornei',
      description: 'Visualizza e gestisci i tuoi tornei',
      createTournament: 'Crea Torneo',
      createFirstTournament: 'Crea il tuo primo torneo',
      filters: 'Filtri',
      roleFilter: 'Ruolo',
      statusFilter: 'Stato',
      formatFilter: 'Formato',
      allRoles: 'Tutti',
      created: 'Creati',
      organizer: 'Organizzatore del Torneo',
      headJudge: 'Arbitro Capo',
      participant: 'Partecipante',
      noTournaments: 'Non hai ancora tornei',
      noTournamentsWithFilters: 'Nessun torneo corrisponde ai tuoi filtri',
      errorLoading: 'Errore nel caricamento dei tornei. Riprova.',
      view: 'Visualizza',
      manage: 'Gestisci',
      participantStatuses: {
        pending: 'In attesa',
        approved: 'Approvato',
        rejected: 'Rifiutato',
        withdrawn: 'Ritirato',
        waitlisted: 'In lista d\'attesa',
      },
    },

    // Export decks
    exportDecks: 'Esporta Deck',
    deckAvailable: 'deck disponibile',
    decksAvailable: 'deck disponibili',
    exportDecksTop: 'Top (opzionale)',
    exportDecksTopPlaceholder: 'Tutti i giocatori',
    exportDecksTopHint: 'Lascia vuoto per esportare tutti i deck',
    exportDecksTournamentName: 'Nome del torneo (opzionale)',
    exportDecksTournamentNameHint: 'Verrà visualizzato nel nome di ogni deck',
    exportDecksNamePreview: 'Formato del nome:',
    exportDecksNoDecks: 'Nessun deck da esportare',
    exporting: 'Esportazione...',
    exportDecksButton: 'Esporta',

    common: {
      loading: 'Caricamento...',
      error: 'Errore',
      retry: 'Riprova',
      close: 'Chiudi',
      cancel: 'Annulla',
      confirm: 'Conferma',
      save: 'Salva',
      delete: 'Elimina',
      edit: 'Modifica',
      view: 'Visualizza',
      back: 'Indietro',
      warning: 'Attenzione',
    },

    // Manual participants
    manualParticipants: {
      title: 'Aggiungi partecipanti manuali',
      description: 'Per giocatori senza account Discord/LorcaHub (es. bambini)',
      buttonText: 'Aggiungi manualmente',
      pseudoPlaceholder: 'Nome del giocatore',
      addAnother: 'Aggiungi un altro partecipante',
      removeParticipant: 'Rimuovi',
      cancel: 'Annulla',
      add: 'Aggiungi',
      adding: 'Aggiunta...',
      badge: 'Manuale',
      successMessage: '{count} partecipante/i aggiunto/i',
      errorNoParticipants: 'Aggiungi almeno un partecipante',
      errorDuplicatePseudo: 'Nomi duplicati trovati',
      errorColorsRequired: 'Seleziona i colori per tutti i partecipanti',
      errorPseudoExists: 'Un partecipante con questo nome esiste già',
      errorTournamentFull: 'Il torneo è pieno',
      errorGeneric: 'Si è verificato un errore',
      bulkLabel: 'Un nome per riga',
      bulkPlaceholder: 'Giocatore1\nGiocatore2\nGiocatore3',
      participantCount: 'partecipante/i',
      validate: 'Valida',
      checkingPseudos: 'Verifica dei nomi...',
      validationTitle: 'Validazione partecipanti',
      validationDescription: 'Verifica le corrispondenze con gli account esistenti',
      validationWarning: 'Alcuni nomi corrispondono a utenti esistenti. Scegli se collegare il loro account o creare un partecipante manuale.',
      originalPseudo: 'Nome inserito',
      userAlreadyInTournament: 'Questo utente è già iscritto',
      pseudoAlreadyUsed: 'Questo nome è già utilizzato',
      linkAccount: 'Collega account',
      keepManual: 'Crea manuale',
      newPseudo: 'Nuovo nome',
      pseudo: 'Nome',
      colors: 'Colori',
      back: 'Indietro',
      errorUserAlreadyInTournament: 'Questo utente è già iscritto al torneo',
    },
  };
