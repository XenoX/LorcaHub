export const tournaments = {
  // Common statuses
  statuses: {
    draft: 'Borrador',
    published: 'Inscripciones abiertas',
    ongoing: 'En curso',
    completed: 'Completado',
    cancelled: 'Cancelado',
  },

  // Participant roles
  roles: {
    player: 'Jugador',
    judge: 'Árbitro',
    headJudge: 'Árbitro Principal',
    streamer: 'Streamer',
    admin: 'Admin',
  },

  // Staff manager
  staffManager: {
    title: 'Staff del torneo',
    addStaff: 'Añadir Staff',
    addStaffTitle: 'Añadir miembro del Staff',
    searchUser: 'Buscar usuario',
    searchPlaceholder: 'Buscar por nombre de usuario...',
    selectRole: 'Seleccionar rol',
    add: 'Añadir',
    changeRole: 'Cambiar rol',
    remove: 'Eliminar',
    confirmRemove: '¿Eliminar este miembro del staff?',
    creator: 'Creador',
    creatorRole: 'Creador del torneo',
    noStaff: 'Aún no hay miembros del staff',
    addStaffHint: 'Haz clic en "Añadir Staff" para añadir admins o árbitros',
    addSuccess: 'Miembro del staff añadido con éxito',
    addError: 'Error al añadir miembro del staff',
    updateSuccess: 'Rol actualizado con éxito',
    updateError: 'Error al actualizar el rol',
    removeSuccess: 'Miembro del staff eliminado',
    removeError: 'Error al eliminar miembro del staff',
  },

  // Participant statuses
  participantStatuses: {
    approved: 'Aprobado',
    registered: 'Inscrito',
    pending: 'Pendiente de aprobación',
    waitlisted: 'En lista de espera',
    rejected: 'Rechazado',
    withdrawn: 'Retirado',
    dropped: 'Abandonado',
    droppedAfterRound: 'Abandonó después de la ronda {round}',
    active: 'Activo',
  },

  // Match results
  matchResults: {
    win: 'Victoria',
    draw: 'Empate',
    bye: 'Bye',
    forfeit: 'Abandono',
  },

  // Tournament list page
  list: {
    title: 'Torneos',
    description: 'Descubre y participa en torneos de Lorcana',
    searchPlaceholder: 'Buscar un torneo...',
    clearSearch: 'Borrar búsqueda',
    locationPlaceholder: 'Filtrar por ubicación...',
    clearLocation: 'Borrar filtro de ubicación',
    allFormats: 'Todos los formatos',
    allTypes: 'Todos los tipos',
    physical: 'Presencial',
    remote: 'Remoto',
    proxiesAll: 'Proxies (todos)',
    proxiesAllowed: 'Proxies permitidos',
    proxiesForbidden: 'Proxies prohibidos',
    createTournament: '+ Crear torneo',
    createTournamentShort: 'Crear',
    organizerGuide: 'Guía del organizador',
    organizerGuideShort: 'Guía',
    players: 'jugadores',
    entryFee: 'Inscripción',
    organizedBy: 'Organizado por',
    noTournaments: 'No hay torneos disponibles',
    beFirstToCreate: '¡Sé el primero en crear un torneo!',
    loginToCreate: 'Inicia sesión para crear un torneo',
    errorLoading: 'Error al cargar los torneos',
  },

  // Tournament detail page
  detail: {
    backToTournaments: '← Volver a Torneos',
    tournamentNotFound: 'Torneo no encontrado',
    share: 'Compartir',
    manageTournament: 'Gestionar torneo',
    register: 'Inscribirse',
    withdraw: 'Retirarse',
    drop: 'Abandonar el torneo',

    // Waiting for tournament start
    waitingForStartTitle: 'Esperando el inicio',
    waitingForStartMatch: 'Cuando el torneo comience, tu partida aparecerá aquí automáticamente',
    waitingForStartSound: 'Se reproducirá un sonido para notificarte cuando una nueva partida esté disponible',
    waitingForStartNoRefresh: 'No es necesario actualizar la página, las actualizaciones son en tiempo real',
    testSound: 'Probar sonido',
    soundPermissionHint: '¿Cómo activar las notificaciones de sonido?',
    soundPermissionInstructions: 'Para activar los sonidos: haz clic en el icono 🔒 en la barra de direcciones → Permisos del sitio → Sonido → Permitir',
    soundEnabled: '¡Sonido activado! Se te notificará cuando comience el torneo.',
    soundBlocked: 'Los sonidos están bloqueados por tu navegador. Haz clic de nuevo o permite los sonidos en la configuración del sitio.',
    soundNotificationsTitle: 'Notificaciones de sonido',
    soundNewMatch: 'Nueva partida disponible',
    soundTimerStarted: 'Temporizador de ronda iniciado',
    soundTimerEnded: 'Se acabó el tiempo',
    soundTimer10min: 'Quedan 10 minutos',

    // Match chat
    chat: {
      title: 'Chat con el oponente',
      placeholder: 'Escribe un mensaje...',
      noMessages: 'Aún no hay mensajes. ¡Di hola!',
      send: 'Enviar',
    },

    // Section headers
    essentialInfo: 'Información esencial',
    schedule: 'Horario',
    configuration: 'Configuración',
    locationAccess: 'Ubicación y acceso',
    rulesAndFees: 'Reglas y tarifas',
    deckRegistration: 'Registro de mazo',
    required: 'Obligatorio',
    optional: 'Opcional',
    notRequired: 'No obligatorio',
    decklistExternal: 'Decklist obligatoria (externa)',
    swissRoundsCount: 'Ronda Swiss',
    eliminationRoundsCount: 'Rondas de eliminación',

    // Draft warning
    draftWarning: 'Este torneo está actualmente en modo borrador y no es visible públicamente. Abre las inscripciones para permitir que los jugadores se inscriban.',

    // Tabs
    infoTab: 'Información',
    roundsTab: 'Rondas',
    standingsTab: 'Clasificación',
    bracketTab: 'Cuadro',
    statsTab: 'Estadísticas',

    stats: {
      title: 'Estadísticas de colores',
      totalPlayers: 'Participantes',
      monoColor: 'Monocolor',
      biColor: 'Bicolor',
      triColor: 'Tricolor',
      fourPlusColor: '4+ colores',
      colorPresence: 'Presencia de colores',
      colorCombinations: 'Combinaciones de colores',
      players: 'jugadores',
      player: 'jugador',
      noColorData: 'Aún no hay datos de colores disponibles.',
    },

    // My participation section
    myParticipation: 'Mi participación',
    registeredForTournament: 'Estás inscrito en este torneo',
    pendingApprovalMessage: 'Tu inscripción está pendiente de aprobación',
    waitlistedForTournament: 'Estás en la lista de espera de este torneo',
    checkInRequired: 'Check-in obligatorio',
    checkInWindow: 'Período de check-in',
    checkInCompleted: 'Check-in completado',
    checkInNotYetOpen: 'El check-in aún no está abierto',
    checkInClosed: 'Check-in cerrado',
    deckRequired: 'Mazo obligatorio',
    deckRegistered: 'Mazo registrado',
    deckNotSelected: 'No seleccionado',
    selectDuringCheckIn: 'Selección durante el check-in',
    selectDeck: 'Seleccionar un mazo',
    viewMyDeck: 'Ver mi mazo',
    modifyDeck: 'Modificar mazo',
    deckHidden: 'Mazo oculto',
    showDeckInfo: 'Mostrar mazo',
    hideDeckInfo: 'Ocultar mazo',
    // Colors (for requireColors tournaments)
    colorsRequired: 'Colores obligatorios',
    colorsRegistered: 'Colores registrados',
    colorsNotSelected: 'No seleccionado',
    selectColors: 'Seleccionar colores',
    modifyColors: 'Modificar colores',
    colorsHidden: 'Colores ocultos',
    showColors: 'Mostrar colores',
    hideColors: 'Ocultar colores',
    colorsUpdated: 'Colores actualizados',
    colorsUpdateError: 'Error al actualizar los colores',
    currentMatch: 'Partida actual',
    currentMatchRound: 'Partida actual - Ronda {round}',
    round: 'Ronda',
    table: 'Mesa',
    vs: 'VS',
    you: 'Tú',
    opponent: 'Oponente',
    lore: 'Lore',
    inProgress: 'En curso',
    reportResult: 'Reportar resultado',
    callJudge: 'Llamar a un árbitro',
    resetLore: 'Reiniciar Lore',
    confirmResetLore: '¿Estás seguro de que quieres reiniciar tu contador de Lore a 0?',
    contestResult: 'Impugnar resultado',
    completedMatch: 'Partida completada',
    winner: 'Ganador',
    victoryPossible: '¡Victoria posible! Reporta tu resultado a continuación.',
    updatedByOpponent: 'Actualizado por el oponente',
    byeMatchTitle: 'BYE - Victoria automática',
    byeMatchMessage: 'Tienes un BYE en esta ronda. Ganas automáticamente y avanzas a la siguiente ronda. Por favor, espera la siguiente partida.',
    roundCompletedTitle: 'Ronda completada',
    roundCompletedMessage: 'La ronda ha terminado. Por favor, espera a que el organizador inicie la siguiente ronda.',
    lastRoundCompletedMessage: 'La última ronda ha terminado. Por favor, espera a que el organizador finalice el torneo.',
    tournamentFinishedTitle: 'Torneo finalizado',
    tournamentFinishedMessage: 'Tu torneo ha terminado. ¡Gracias por participar!',
    eliminatedTitle: 'Has sido eliminado',
    eliminatedMessage: 'Tu torneo ha terminado. ¡Gracias por participar!',
    registeredDeck: 'Mazo registrado',
    tournamentProgress: 'Progreso del torneo',
    ranking: 'Clasificación',
    matchPoints: 'Puntos de partida',
    matches: 'Partidas',
    games: 'Juegos',
    wl: 'V-D',
    wld: 'V-D-E',
    roundsCount: 'rondas',
    swissOnly: 'Rondas Swiss',
    swissRounds: 'Rondas Swiss',
    singleElimination: 'Eliminación directa',
    hybrid: 'Swiss + Playoffs',
    active: 'Activo',
    droppedAfterRound: 'Abandonó después de la ronda {round}',
    dropped: 'Abandonado',
    dropTournament: 'Abandonar el torneo',
    dropDescription: '¿Ya no deseas participar en el torneo? Puedes retirarte.',
    dropButton: 'Abandonar',
    error: 'Error',
    unknownError: 'Error desconocido',

    // Elimination rounds
    eliminationRounds: {
      FINALS: 'Final',
      SEMIFINALS: 'Semifinales',
      QUARTERFINALS: 'Cuartos de final',
      ROUND_OF_16: 'Octavos de final',
      THIRD_PLACE: 'Partido por el 3er puesto',
    },

    // Tournament standings
    tournamentStandings: 'Clasificación del torneo',
    noPublishedRounds: 'Aún no hay rondas publicadas.',
    standingsHidden: 'El organizador ha ocultado la clasificación hasta el final del torneo.',
    standingsHiddenStaffNotice: 'Clasificación oculta: solo el staff la ve hasta el final del torneo.',
    standingsBetweenRoundsNotice: 'La clasificación se actualiza al final de cada ronda.',

    // Tournament information
    startDate: 'Fecha de inicio',
    endDate: 'Fecha de fin',
    checkInPeriod: 'Período de check-in',
    startsIn: 'Comienza en',
    checkInOpensIn: 'Check-in en',
    format: 'Formato',
    type: 'Tipo',
    typePhysical: 'Presencial',
    typeRemote: 'Remoto',
    matchFormat: 'Formato de partida',
    bestOf1: 'Mejor de 1',
    bestOf3: 'Mejor de 3',
    bestOf5: 'Mejor de 5',
    structure: 'Estructura del torneo',
    topCutPlayers: 'jugadores',
    rounds: 'Número de rondas',
    roundsFlexible: 'Puede ser menor según el número de participantes',
    roundDuration: 'Duración de la ronda',
    minutes: 'minutos',
    topCutDuration: 'Playoff',
    participants: 'Participantes',
    spots: 'plazas',
    spot: 'plaza',
    waitlist: 'en lista de espera',
    remaining: 'restantes',
    remainingSingular: 'restante',
    proxies: 'Proxies',
    allowed: 'Permitidos',
    forbidden: 'Prohibidos',
    allowedForChapters: 'Permitidos para',
    allChapters: 'todos los capítulos',
    entryFee: 'Inscripción',
    free: 'Gratuito',
    location: 'Ubicación',
    streamUrl: 'Stream',
    watchStream: 'Ver Stream',
    locationTitle: 'Ubicación',
    description: 'Descripción',

    // Staff section
    creator: 'Creador',
    organizer: 'Organizador',
    createdBy: 'Creado por',
    tournamentOrganizer: 'Organizador del torneo',
    organizationManager: 'Responsable de la organización y logística del torneo',
    headJudge: 'Árbitro Principal',
    chiefJudge: 'Árbitro principal del torneo, responsable de la aplicación de las reglas',

    // Participants section
    participantsList: 'Participantes',
    pendingApproval: 'Pendiente de aprobación',
    waitlistedStatus: 'Lista de espera',
    droppedStatus: 'Abandonado',

    // Messages
    withdrawnSuccess: 'Te has retirado del torneo',
    withdrawnError: 'Error al retirarse',
    droppedSuccess: 'Has abandonado el torneo',
    droppedError: 'Error al abandonar',
    incidentReported: 'Incidente reportado al árbitro',

    // Share modal
    shareTitle: 'Compartir torneo',
    linkLabel: 'Enlace del torneo',
    copyButton: 'Copiar',
    copied: 'Copiado',
    shareOnSocial: 'Compartir en redes sociales',
    nativeShare: 'Compartir',
    shareMessage: '¡Únete al torneo {name} en LorcaHub!',
    linkCopied: '¡Enlace copiado al portapapeles!',
    linkCopyError: 'Error al copiar el enlace',
    discordCopyMessage: '¡Enlace copiado! Pégalo en Discord',
    qrCodeLabel: 'Código QR',
    qrCodeDescription: 'Escanea este código QR para acceder directamente al torneo',
    qrCodeEnlarge: 'Clic para ampliar',
    copyQrCode: 'Copiar código QR',
    qrCodeCopied: '¡Código QR copiado al portapapeles!',
    qrCodeDownloaded: '¡Código QR descargado!',
    downloadImage: 'Descargar imagen',
    copyImage: 'Copiar imagen',
    imageCopied: '¡Imagen copiada!',
    generatingImage: 'Generando...',
    imageLabel: 'Imagen del torneo',
    close: 'Cerrar',
    teamShareInfoCompleted: 'Para compartir los resultados de los miembros de tu equipo, ve a la pestaña Clasificación > Equipos.',
    teamShareInfoPending: 'La clasificación por equipos estará disponible una vez que el torneo haya finalizado.',

    // Dialogs
    withdrawTitle: 'Retirarse del torneo',
    withdrawMessage: '¿Estás seguro de que quieres retirarte del torneo?',
    withdrawConfirm: 'Retirarse',
    withdrawCancel: 'Cancelar',
    dropTitle: 'Abandonar el torneo',
    dropMessage: '¿Estás seguro de que quieres abandonar este torneo? Esta acción es irreversible. Todas tus partidas pendientes serán declaradas abandono y permanecerás en la clasificación pero marcado como abandonado.',
    dropConfirm: 'Abandonar',
    dropCancel: 'Cancelar',
  },

  // Tournament create/edit page
  form: {
    // Titles
    createTitle: 'Crear torneo',
    editTitle: 'Editar torneo',
    modifyTitle: 'Editar - {name}',
    backToTournaments: '← Volver a Torneos',
    backToAdmin: '← Volver a Admin',
    needHelp: '¿Necesitas ayuda para crear tu torneo?',
    consultGuide: 'Consulta nuestra guía completa',

    // Sections
    generalInfo: 'Información general',
    settings: 'Configuración',
    tournamentConfiguration: 'Configuración del torneo',
    locationOrganization: 'Ubicación y organización',
    matchSettings: 'Configuración de partidas',
    gameRules: 'Reglas del juego',
    playerCapacity: 'Capacidad de jugadores',
    staffInfo: 'Después de crear el torneo, puedes añadir admins y árbitros desde la página de edición.',
    locationTitle: 'Ubicación',
    organizationTitle: 'Organización',

    // Fields
    name: 'Nombre del torneo',
    nameRequired: 'Nombre del torneo *',
    namePlaceholder: 'Torneo de Lorcana del domingo',
    nameValidation: 'El nombre del torneo es obligatorio',

    format: 'Formato',
    formatRequired: 'Formato *',
    formatCannotChange: 'El formato no se puede cambiar una vez publicado el torneo',

    type: 'Tipo',
    typeRequired: 'Tipo *',
    physical: 'Presencial',
    remote: 'Remoto',

    matchFormat: 'Formato de partida',
    matchFormatRequired: 'Formato de partida *',
    matchFormatCannotChange: 'El formato de partida no se puede cambiar una vez publicado el torneo',
    bestOf1: 'Mejor de 1',
    bestOf3: 'Mejor de 3',
    bestOf5: 'Mejor de 5',

    startDate: 'Fecha de inicio',
    startDateRequired: 'Fecha de inicio *',
    startDateValidation: 'La fecha de inicio es obligatoria',
    startDatePastValidation: 'La fecha de inicio no puede ser en el pasado',
    startDateCannotChange: 'La fecha no se puede cambiar para un torneo en curso o completado',

    endDate: 'Fecha de fin',
    endDateValidation: 'La fecha de fin no puede ser anterior a la fecha de inicio',

    location: 'Dirección del lugar',
    locationPlaceholder: 'Dirección completa o nombre de la tienda',
    discordLink: 'Enlace de Discord',
    discordPlaceholder: 'https://discord.gg/...',

    organizedBy: 'Organizado por',
    organizedByPlaceholder: 'Asociación, nombre de empresa, etc.',
    organizedByHelp: 'Si se completa, este nombre reemplazará tu nombre de usuario como nombre del organizador',

    organizer: 'Organizador del torneo',
    organizerPlaceholder: 'Buscar un usuario...',
    organizerHelp: 'Usuario que tendrá los derechos de organizador del torneo',

    headJudge: 'Árbitro Principal',
    headJudgeHelp: 'Árbitro principal que tendrá derechos extendidos para gestionar rondas e incidentes',

    permissionsInfo: 'Una tabla detallada de permisos está disponible en la',
    permissionsGuideLink: 'guía del torneo',

    description: 'Descripción',
    descriptionPlaceholder: 'Descripción del torneo (opcional)...',

    structure: 'Estructura del torneo',
    structureRequired: 'Estructura del torneo *',
    structureSwiss: 'Rondas Swiss',
    structureSingleElimination: 'Eliminación directa',
    structureHybrid: 'Híbrido (Swiss + Top Cut)',
    structureSwissHelp: 'Todos los jugadores se enfrentan en varias rondas. Los emparejamientos se realizan con el sistema Swiss.',
    structureSingleEliminationHelp: 'Eliminación directa: pierdes una vez y quedas fuera. Ideal para torneos cortos.',
    structureHybridHelp: 'Comienza con rondas Swiss, luego se ejecuta un cuadro de eliminación Top Cut con los mejores jugadores.',
    structureCannotChange: 'No se puede cambiar la estructura después de publicar el torneo',
    topCutSize: 'Tamaño del Top Cut',
    topCutSizeRequired: 'Tamaño del Top Cut *',
    topCutSizePlaceholder: 'Seleccionar tamaño del Top Cut',
    topCutSizeHelp: 'Número de jugadores que avanzarán al cuadro de eliminación después de las rondas Swiss (debe ser potencia de 2)',
    topCutMatchFormat: 'Formato de partida del Top Cut',
    topCutMatchFormatPlaceholder: 'Mismo formato que el principal si no se especifica',
    topCutMatchFormatHelp: 'Formato de partida para el cuadro de eliminación. Si no se especifica, usa el mismo formato que las rondas Swiss.',
    topCutRoundDuration: 'Duración de la ronda de Playoff',
    topCutRoundDurationHelp: 'Duración de la ronda en minutos para el Top Cut (por defecto la duración de las rondas Swiss)',
    thirdPlaceMatch: 'Partido por el 3er puesto',
    thirdPlaceMatchHelp: 'Incluir un partido entre los perdedores de semifinales para determinar el 3er puesto',
    isInterTeam: 'Torneo interequipos',
    isInterTeamHelp: 'Evitar emparejamientos entre miembros del mismo equipo y mostrar clasificación por equipos',

    maxPlayers: 'Número máximo de jugadores',
    maxPlayersRequired: 'Número máximo de jugadores *',
    maxPlayersValidation: 'El número de jugadores debe ser al menos 2',

    entryFee: 'Inscripción (€)',
    entryFeePlaceholder: '0',
    entryFeeHelp: 'Precio de inscripción en euros (opcional)',

    requireApproval: 'Requiere aprobación',
    requireApprovalHelp: 'Si está activado, las inscripciones de los jugadores deben ser aprobadas manualmente',
    requireApprovalCannotChange: 'Esta configuración no se puede cambiar una vez publicado el torneo.',

    numberOfRounds: 'Número de rondas',
    numberOfRoundsPlaceholder: 'Dejar en blanco para usar la recomendación',
    numberOfRoundsHelp: 'Si no se especifica, el número de rondas se calculará automáticamente según las recomendaciones del sistema Swiss',
    numberOfSwissRounds: 'Número de rondas Swiss',
    numberOfSwissRoundsHelp: 'Número de rondas Swiss antes del Top Cut (calculado automáticamente si no se establece)',
    swissRecommendations: '📊 Recomendaciones del sistema Swiss:',
    swissTable: {
      players: 'Jugadores',
      rounds: 'Rondas',
    },

    roundDuration: 'Duración de la ronda en minutos',
    roundDurationPlaceholder: '50',
    roundDurationHelp: 'Si se especifica, aparecerá una cuenta atrás en la parte superior de la página durante el torneo',

    estimatedDuration: 'Duración estimada',
    estimatedDurationHelp: 'Tiempo total aproximado basado en el número de rondas, formato de partida y duración de la ronda. La duración real puede variar.',

    // Deck/Colors requirement
    deckRequirement: 'Requisito de mazo',
    requireNothing: 'Sin requisito',
    requireNothingHelp: 'Los jugadores pueden inscribirse sin mazo ni colores',
    requireColors: 'Colores obligatorios',
    requireColorsHelp: 'Los jugadores deben indicar los colores de su mazo sin revelar la lista completa',
    requireDecklist: 'Decklist obligatoria (gestión externa)',
    requireDecklistHelp: 'La gestión de decklists se delega a los administradores del torneo (p. ej., decklist en papel en la tienda). Los jugadores no necesitan registrar nada en LorcaHub. A diferencia de "Mazo obligatorio", los admins pueden añadir participantes manuales (sin cuenta de LorcaHub).',
    requireDeck: 'Mazo obligatorio',
    requireDeckHelp: 'Los jugadores deben registrar su mazo completo durante la inscripción o el check-in',
    requireDeckCannotChange: 'Esta configuración solo se puede cambiar antes de la publicación del torneo',

    // Check-in settings
    checkInSettings: 'Configuración de check-in',
    checkInEnabled: 'Activar check-in de jugadores',
    checkInEnabledHelp: 'Cuando está activado, los jugadores inscritos deben hacer check-in antes del inicio del torneo para confirmar su asistencia',
    checkInStartMinutes: 'Apertura del check-in (minutos antes del inicio)',
    checkInStartMinutesHelp: 'Cuántos minutos antes de la hora de inicio del torneo se abre la ventana de check-in',
    checkInEndMinutes: 'Cierre del check-in (minutos antes del inicio)',
    checkInEndMinutesHelp: 'Cuántos minutos antes de la hora de inicio del torneo se cierra la ventana de check-in (0 = hasta que comience el torneo)',

    timezone: 'Zona horaria',
    timezoneRequired: 'Zona horaria *',
    timezoneWarning: '⚠️ Las fechas del torneo se interpretarán en esta zona horaria',

    // Banner upload
    banner: {
      label: 'Banner del torneo',
      upload: 'Subir banner',
      change: 'Cambiar banner',
      delete: 'Eliminar',
      noBanner: 'No se ha subido ningún banner',
      help: 'Máx. 2MB • PNG, JPG, WEBP • Mín. 600x200px • Ratio 3:1',
      errorSize: 'El tamaño del archivo debe ser inferior a 2MB',
      errorType: 'Tipo de archivo no válido. Solo se permiten JPEG, PNG y WEBP.',
      errorDimensions: 'Las dimensiones de la imagen deben ser al menos 600x200px',
    },

    streamUrl: 'Enlace del Stream',
    streamUrlPlaceholder: 'https://twitch.tv/...',

    proxiesAllowed: 'Proxies permitidos',
    proxyChaptersLabel: 'Capítulos con proxies permitidos',
    proxyChaptersHelp: 'Selecciona los capítulos para los que se permiten proxies. Si no se selecciona ninguno, los proxies están permitidos para todos los capítulos.',
    proxyAllChapters: 'Todos los capítulos',
    proxyChaptersSelected: 'capítulos seleccionados',

    isPublic: 'Torneo público',
    isPublicHelp: 'El torneo será visible para todos en la lista de torneos del sitio (una vez abiertas las inscripciones)',

    // Buttons
    cancel: 'Cancelar',
    create: 'Crear torneo',
    creating: 'Creando...',
    save: 'Guardar cambios',
    saving: 'Guardando...',

    // Messages
    createSuccess: 'Torneo creado con éxito',
    createError: 'Error al crear el torneo',
    dailyLimitReached: 'Límite diario de creación de torneos alcanzado',
    updateSuccess: 'Torneo actualizado con éxito',
    updateError: 'Error al actualizar el torneo',
    noPermission: 'No tienes permiso para editar este torneo',
    notFound: 'Torneo no encontrado',
    dangerZone: 'Zona de peligro',
    cancelTournamentWarning: 'Esta acción es irreversible. Todos los participantes serán notificados.',
  },

  // Admin tournaments list page
  adminList: {
    title: 'Torneos',
    subtitle: 'Gestionar torneos de la plataforma',
    backToDashboard: 'Volver al panel',

    // Filters
    search: 'Buscar',
    searchPlaceholder: 'Nombre del torneo...',
    status: 'Estado',
    allStatuses: 'Todos',
    format: 'Formato',
    allFormats: 'Todos',
    type: 'Tipo',
    allTypes: 'Todos',
    physical: 'Presencial',
    remote: 'Remoto',

    // Table
    showing: 'Mostrando {count} de {total} torneos',
    name: 'Nombre',
    creator: 'Creador',
    startDate: 'Inicio',
    statusCol: 'Estado',
    formatCol: 'Formato',
    typeCol: 'Tipo',
    participants: 'Participantes',
    actions: 'Acciones',
    by: 'Por',
    view: 'Ver',
    edit: 'Editar',
    manage: 'Gestionar',

    // Messages
    loading: 'Cargando...',
    error: 'Se produjo un error al cargar los torneos',
    retry: 'Reintentar',
    noTournaments: 'No se encontraron torneos',
  },

  // Registration modal
  registration: {
    title: 'Inscripción al torneo',
    fullWarning: 'Atención: El torneo está lleno. Serás añadido a la lista de espera.',

    // Role selection
    role: 'Rol',
    roleRequired: 'Rol *',
    roleFullWarning: 'Torneo lleno: Todas las plazas de jugador están ocupadas. Serás añadido a la lista de espera.',
    roleHeadJudgeWarning: 'Árbitro Principal: Ya eres el árbitro principal de este torneo.',
    player: 'Jugador',
    full: '(Lleno)',
    alreadyHeadJudge: '(Árbitro Principal)',

    // Stream URL
    streamUrl: 'URL del Stream',
    streamUrlRequired: 'URL del Stream *',
    streamUrlPlaceholder: 'https://twitch.tv/tu-canal',
    streamUrlHelp: 'URL de tu canal de Twitch, YouTube u otra plataforma de streaming',

    // Notes
    notes: 'Notas',
    notesOptional: 'Notas (opcional)',
    notesPlaceholder: 'Información adicional...',
    notesHelp: 'Información adicional para el organizador (transporte, alojamiento, etc.)',

    // Buttons
    cancel: 'Cancelar',
    register: 'Inscribirse',
    registering: 'Inscribiendo...',

    // Messages
    success: '¡Inscripción realizada con éxito!',
    error: 'Error en la inscripción',
    deckRequired: 'Por favor, selecciona un mazo',
    streamUrlValidation: 'Por favor, proporciona la URL de tu stream',
  },

  // Rounds view component
  rounds: {
    loading: 'Cargando rondas...',
    title: 'Rondas',
    swissRoundsTab: 'Rondas Swiss',
    playoffsTab: 'Playoffs',
    listView: 'Lista',
    bracketView: 'Cuadro',
    roundsCreated: '{count} ronda(s) creada(s)',
    noRounds: 'No se han creado rondas',
    updatedAgo: 'Actualizado hace {seconds}s',
    finishTournament: 'Finalizar torneo',
    startTopCut: 'Iniciar Top Cut',
    generateNext: 'Generar siguiente ronda',
    generateNextShort: 'Ronda',
    noRoundsYet: 'Aún no se han generado rondas',
    clickToGenerate: 'Haz clic en "Generar siguiente ronda" para comenzar',
    noMatchingPlayers: 'No se encontraron partidas para esta búsqueda',

    // Round card
    round: 'Ronda {number}',
    matchesCompletedWithPercent: '{completed}/{total} partidas completadas ({percent}%)',
    ongoing: 'En curso',
    completed: 'Completada',
    draft: 'Borrador',
    finals: 'Final',
    semifinals: 'Semifinales',
    quarterfinals: 'Cuartos de final',
    roundOf16: 'Octavos de final',
    roundOf32: 'Dieciseisavos de final',
    roundOf64: 'Treintaidosavos de final',
    thirdPlace: 'Partido por el 3er puesto',
    eliminationRound: 'Eliminación',
    publish: 'Publicar',
    delete: 'Eliminar',
    deleteTooltip: 'Eliminar esta ronda',
    notPublishedWarning: 'Esta ronda aún no está publicada. Los jugadores no pueden verla. Aún puedes modificar las partidas.',

    // Messages
    generateSuccess: 'Nueva ronda generada con éxito',
    generateError: 'Error al generar la ronda',
    publishSuccess: 'Ronda publicada con éxito',
    publishError: 'Error al publicar la ronda',
    deleteSuccess: 'Ronda eliminada con éxito',
    deleteError: 'Error al eliminar la ronda',
    finishSuccess: 'Torneo finalizado con éxito',
    finishError: 'Error al finalizar el torneo',
    startTopCutSuccess: 'Top Cut iniciado con éxito',
    startTopCutError: 'Error al iniciar el Top Cut',

    // Dialogs
    generateTitle: 'Generar nueva ronda',
    generateMessage: '¿Estás seguro de que quieres generar la siguiente ronda? Los emparejamientos se calcularán automáticamente usando el sistema Swiss.',
    generateConfirm: 'Generar',
    generateCancel: 'Cancelar',

    publishTitle: 'Publicar ronda',
    publishMessage: '¿Estás seguro de que quieres publicar esta ronda? Una vez publicada, no podrás modificar los emparejamientos y los jugadores podrán ver sus partidas.',
    publishConfirm: 'Publicar',
    publishCancel: 'Cancelar',

    deleteTitle: 'Eliminar ronda',
    deleteMessage: '¿Estás seguro de que quieres eliminar esta ronda? Todas las partidas de esta ronda también serán eliminadas. Esta acción es irreversible.',
    deleteConfirm: 'Eliminar',
    deleteCancel: 'Cancelar',
    deletePublishedTitle: 'Eliminar ronda publicada',
    deletePublishedMessage: 'ADVERTENCIA: Esta ronda ya está publicada y es visible para los jugadores. Eliminarla puede interrumpir el torneo. Todos los resultados y clasificaciones serán recalculados. Esta acción es irreversible.',
    deletePublishedConfirmLabel: 'Escribe SUPPRIMER para confirmar:',
    deletePublishedTooltip: 'Eliminar esta ronda publicada (acción peligrosa)',

    finishTitle: 'Finalizar torneo',
    finishMessage: '¿Estás seguro de que quieres finalizar este torneo? Todas las rondas están completadas y la clasificación final será bloqueada. Esta acción es irreversible.',
    finishConfirm: 'Finalizar torneo',
    finishCancel: 'Cancelar',

    startTopCutTitle: 'Iniciar Top Cut',
    startTopCutMessage: '¿Estás seguro de que quieres iniciar la fase Top {topCutSize}? Los mejores {topCutSize} jugadores avanzarán al cuadro de eliminación directa. Esta acción no se puede deshacer.',
    startTopCutConfirm: 'Iniciar Top Cut',
    startTopCutCancel: 'Cancelar',
    cancelTopCut: 'Anular el Top Cut',
    cancelTopCutTitle: 'Anular el Top Cut',
    cancelTopCutMessage: 'Se eliminarán todas las rondas del Top Cut (emparejamientos y resultados ya registrados). Después podrás corregir las rondas suizas y volver a iniciar el Top Cut.',
    cancelTopCutConfirm: 'Anular el Top Cut',
    cancelTopCutSuccess: 'Top Cut anulado',
    cancelTopCutError: 'Error al anular el Top Cut',

    // Filter
    showOnlyUnfinished: 'Solo sin terminar',
    allMatchesCompleted: 'Todas las partidas de esta ronda están completadas',
    disableFilterToSee: 'Desactiva el filtro para ver las partidas',
    showAllMatches: 'Mostrar todas las partidas',

    // Timer
    startTimer: 'Iniciar temporizador',
    timerStarted: 'Temporizador iniciado',
    timerNotStarted: 'Temporizador no iniciado',
    timerStartError: 'Error al iniciar el temporizador',
    startTimerTitle: 'Iniciar temporizador',
    startTimerMessage: '¿Iniciar el temporizador para esta ronda? Todos los participantes serán notificados con un sonido.',
    startTimerConfirm: 'Iniciar temporizador',
    startTimerCancel: 'Cancelar',
    addMinutes: 'Añadir 5 minutos',
    removeMinutes: 'Quitar 5 minutos',
    timerAdjusted: 'Temporizador ajustado: {minutes} min',
    timerAdjustment: 'Ajuste del temporizador',

    // Tournament completed modal
    completedModalTitle: '¡Torneo completado!',
    completedModalMessage: '¡Gracias por organizar tu torneo en LorcaHub! Esperamos que todo haya ido bien.',
    completedModalFeedback: '¿Preguntas o comentarios? ¡Únete a nosotros en Discord!',
    joinDiscord: 'Unirse a Discord',
    viewTournament: 'Ver torneo',
  },

  // Matches table component
  matches: {
    noMatches: 'No hay partidas para esta ronda',

    // Warnings
    pairingErrorTitle: 'Error de emparejamiento detectado',
    pairingErrorMessage: 'Uno o más jugadores aparecen en múltiples partidas en esta ronda. Esto no debería ocurrir. Los jugadores afectados están resaltados a continuación.',
    missingPlayersTitle: 'Jugadores sin partida en esta ronda',
    missingPlayersMessage: '{count} jugador(es) aprobado(s) no tienen una partida asignada en esta ronda:',

    // Table headers
    table: 'Mesa',
    match: 'Partida',
    player1: 'Jugador 1',
    vs: 'VS',
    player2: 'Jugador 2',
    result: 'Resultado',
    status: 'Estado',
    actions: 'Acciones',

    // Match statuses
    completed: 'Completada',
    inProgress: 'En curso',
    pending: 'Pendiente',

    // Result types
    bye: 'Bye',
    draw: 'Empate',
    forfeit: 'Abandono',

    // Deleted user
    deletedUser: '[Usuario eliminado]',

    // Actions
    editMatch: 'Editar partida',
    viewIncidents: 'Ver incidentes',
    callJudge: 'Llamar a un árbitro',
    reportResult: 'Reportar resultado',
    reportResultButton: 'Resultado',
    overrideResult: 'Anular resultado',
    overrideResultButton: 'Anular',

    // Edit match modal
    tableNumber: 'Número de mesa',
    selectPlayer: '-- Seleccionar un jugador --',
    byeOption: '-- Bye (sin oponente) --',
    player: 'Jugador',
    warning: 'Advertencia',
    editWarning: 'Las partidas solo se pueden editar antes de que la ronda sea publicada.',
    edit: 'Editar',
    editing: 'Editando...',
    editSuccess: 'Partida editada con éxito',
    editError: 'Error al editar la partida',
    selectPlayer1: 'Por favor, selecciona el jugador 1',
    playersMustBeDifferent: 'Ambos jugadores deben ser diferentes',
    viewDecklistButton: 'Ver decklist',

    // Time extension
    addTimeExtension: 'Añadir tiempo',
    timeExtensionGranted: 'Extensión de tiempo de {minutes} minutos concedida',
    timeExtensionError: 'Error al añadir extensión de tiempo',
    invalidTimeExtension: 'Por favor, selecciona una extensión de tiempo válida (1-60 minutos)',
    currentExtension: 'Extensión actual',
    selectTimeExtension: 'Seleccionar tiempo a añadir',
    customTimeExtension: 'O introduce minutos personalizados (1-60)',
    cancel: 'Cancelar',
    adding: 'Añadiendo...',
    addTime: 'Añadir tiempo',
  },

  // Result modal component
  result: {
    title: 'Reportar resultado',
    editTitle: 'Editar resultado',
    tableNumber: 'Mesa {number}',
    currentResult: 'Resultado actual: {result}',
    reportedBy: 'Reportado por: {name}',
    judgeEditWarning: 'Como árbitro/organizador, puedes corregir el resultado reportado por los jugadores.',

    // Match format
    matchFormat: 'Formato de partida',
    bestOf1: 'Mejor de 1',
    bestOf3: 'Mejor de 3',
    bestOf5: 'Mejor de 5',

    // Game selection
    selectWinner: 'Selecciona el ganador de cada juego',
    currentScore: 'Puntuación actual: {p1}-{p2}-{draws}',
    game: 'Juego {number}',
    draw: 'Empate',

    // Forfeit
    orDeclareForfeit: 'o declarar un abandono',
    declareForfeit: 'Declarar abandono',
    forfeitHelp: '¿Un jugador no se presentó o abandonó? Selecciona el ganador por abandono.',
    forfeit: 'Abandono',

    // Edit reason
    editReason: 'Motivo de la edición',
    editReasonRequired: 'Motivo de la edición *',
    editReasonPlaceholder: 'Ej., Error de entrada, queja de jugador...',

    // Buttons
    cancel: 'Cancelar',
    submit: 'Enviar resultado',
    update: 'Actualizar resultado',
    submitting: 'Enviando...',

    // Messages
    success: 'Resultado enviado con éxito',
    error: 'Error al enviar el resultado',
    updateSuccess: 'Resultado actualizado con éxito',
    updateError: 'Error al actualizar el resultado',
    reasonRequired: 'Por favor, proporciona un motivo para la edición',
    invalidResult: 'Resultado no válido. Por favor, verifica tus selecciones.',

    // Result types
    bye: 'Bye',
    drawResult: 'Empate',
    forfeitResult: 'Abandono',
  },

  // Standings table component
  standings: {
    noStandings: 'No hay clasificación disponible',
    afterFirstMatch: 'La clasificación aparecerá después de la primera partida',

    // Tabs (for Hybrid tournaments)
    roundsStandingsTab: 'Clasificación de rondas',
    roundsStandingsTabShort: 'Rondas',
    playoffStandingsTab: 'Clasificación de Playoff',
    playoffStandingsTabShort: 'Playoff',
    finalStandingsTab: 'Clasificación final',
    finalStandingsTabShort: 'Final',
    remainingStandings: 'Clasificación restante',
    individualStandingsTab: 'Clasificación individual',
    individualStandingsTabShort: 'Jugadores',

    // Headers
    rank: 'Posición',
    player: 'Jugador',
    points: 'Puntos',
    record: 'V-D-E',
    recordSE: 'V-D',
    gamesRecord: 'Juegos',
    omw: 'OMW%',
    gw: 'GW%',
    ogw: 'OGW%',
    status: 'Estado',

    // Tooltips
    omwTooltip: 'Porcentaje de victorias de los oponentes',
    gwTooltip: 'Porcentaje de victorias en juegos',
    ogwTooltip: 'Porcentaje de victorias en juegos de los oponentes',
    tiebreaker1: '(Desempate 1)',
    tiebreaker2: '(Desempate 2)',
    tiebreaker3: '(Desempate 3)',

    // Status
    active: 'Activo',
    dropped: 'Abandonado',

    // Legend
    legend: 'Leyenda de desempate:',
    omwDescription: 'Porcentaje de victorias de tus oponentes (mínimo 33,33% por oponente)',
    gwDescription: 'Porcentaje de juegos ganados (mínimo 33,33%)',
    ogwDescription: 'Porcentaje de victorias en juegos de tus oponentes',
    tiebreakOrder: 'En caso de empate en puntos, la clasificación se determina por OMW%, luego GW%, luego OGW%',
  },

  // Team standings (for inter-team tournaments)
  teamStandings: {
    team: 'Equipo',
    members: 'Participantes',
    avgPlacement: 'Pos. media',
    avgPoints: 'Puntos medios',
    noTeams: 'No hay equipos con 2+ miembros participando',
    tab: 'Clasificación por equipos',
    tabShort: 'Equipos',
    podiumTitle: 'Podio de equipos',
    minParticipantsNote: 'Solo se muestran los equipos con al menos 2 participantes en el torneo.',
    ourResults: 'Nuestros resultados',
  },

  // Match incidents component
  incidents: {
    callJudge: 'Llamar a un árbitro',
    matchIncidents: 'Incidentes de la partida',
    match: 'Partida',
    player1: 'Jugador 1',
    player2: 'Jugador 2',
    reportedIncidents: 'Incidentes reportados ({count})',
    resolveAll: 'Resolver todos',
    noUnresolvedIncidents: 'No hay incidentes sin resolver para esta partida',
    describeIssue: 'Describe el problema encontrado',
    placeholder: 'Ej: Mi oponente jugó una carta prohibida, hay un desacuerdo de reglas, etc.',
    characterCount: '{current}/500 caracteres',
    noteLabel: 'Nota',
    noteText: 'Tu reporte será visible para los árbitros y organizadores. Un árbitro se pondrá en contacto contigo pronto para resolver el problema.',
    sending: 'Enviando...',
    reportIncident: 'Reportar incidente',
    mustBePlayer: 'Debes ser un jugador en esta partida para reportar un incidente',
    resolveTitle: 'Resolver incidentes',
    resolveMessage: '¿Estás seguro de que quieres resolver todos los incidentes de esta partida? Esta acción marcará todos los incidentes como resueltos.',
    resolveConfirm: 'Resolver',
    createSuccess: 'Incidente reportado con éxito. Un árbitro será notificado.',
    createError: 'Error al reportar el incidente',
    resolveSuccess: 'Incidente(s) resuelto(s) con éxito',
    resolveError: 'Error al resolver los incidentes',
  },

  // Podium component
  podium: {
    title: 'Podio',
    points: '{points} pts',
  },

  // Bracket component
  bracket: {
    noEliminationYet: 'Aún no hay rondas de eliminación',
    eliminationBracket: 'Cuadro de eliminación',
    bye: 'Bye',
    forfeit: 'Abandono',
    draw: 'Empate',
    notStartedYet: 'El cuadro estará disponible una vez que se inicie la primera ronda',
    waitForOrganizer: 'Por favor, espera a que el organizador inicie la primera ronda de eliminación.',
  },

  // Tournament admin page
  admin: {
    // Page metadata
    pageTitle: 'Administración del torneo',
    backToTournament: '← Volver al torneo',

    // Tabs
    participantsTab: 'Participantes',
    roundsTab: 'Rondas',
    bracketTab: 'Cuadro',
    staffTab: 'Staff',
    historyTab: 'Historial',
    permissionsTab: 'Permisos',
    settingsTab: 'Configuración y acciones',

    // Settings
    publicDecklists: 'Decklists públicas',
    publicDecklistsDescription: 'Hacer las decklists visibles para todos los participantes durante el torneo',
    publicColors: 'Colores públicos',
    publicColorsDescription: 'Hacer los colores del mazo visibles para todos los participantes durante el torneo',
    publicStandings: 'Clasificación visible',
    publicStandingsDescription: 'Mostrar la clasificación a los jugadores y espectadores durante el torneo. El staff siempre la ve, y se revela a todos cuando termina el torneo.',
    liveStandings: 'Clasificación en directo',
    liveStandingsDescription: 'Actualizar la clasificación después de cada partida. Si se desactiva, solo se actualiza cuando terminan todas las partidas de la ronda. Esto también se aplica al staff.',
    tools: 'Herramientas',
    quickOptions: 'Opciones rápidas',
    publicTournament: 'Torneo público',
    publicTournamentDescription: 'El torneo será visible para todos en la lista de torneos del sitio',
    broadcastMessageTitle: 'Mensaje de difusión',

    // Actions
    actions: 'Acciones',
    view: 'Ver',
    edit: 'Editar',
    duplicate: 'Duplicar',
    publish: 'Abrir inscripciones',
    start: 'Iniciar',
    cancelStart: 'Cancelar inicio',
    startTopCut: 'Iniciar Top Cut',
    cancel: 'Cancelar',
    judgeViewMode: 'Modo vista (Juez)',

    // Recalculate standings
    recalculateStandings: 'Recalcular clasificación',
    recalculateStandingsTooltip: 'Forzar el recálculo de la clasificación',
    standingsRecalculated: 'Clasificación recalculada correctamente',
    recalculateError: 'Error al recalcular la clasificación',

    // Broadcast message
    broadcastMessage: 'Mensaje de difusión',
    broadcastMessageButton: 'Mensaje de difusión',
    broadcastMessageDescription: 'Este mensaje será visible para todos los participantes',
    broadcastMessagePlaceholder: 'Ejemplo: El torneo termina esta noche, se reanuda mañana a las 20h',
    broadcastMessageUpdated: 'Mensaje de difusión actualizado',
    broadcastMessageError: 'Error al actualizar el mensaje',
    characters: 'caracteres',
    clearMessage: 'Borrar mensaje',
    save: 'Guardar',
    saving: 'Guardando...',

    // Staff section
    tournamentOrganizerTitle: 'Organizador del torneo',
    you: '(tú)',
    organizerResponsibilities: 'Encargado de la organización',
    headJudgeTitle: 'Juez principal',
    headJudgeResponsibilities: 'Juez jefe del torneo',
    judgesTitle: 'Jueces',

    // Participants section
    decklistVisibility: 'Visibilidad de listas de mazos',
    decklistVisibilityHelp: 'El juez principal y los jueces aprobados pueden ver las listas de mazos de los jugadores inscritos.',
    refreshDecklists: 'Actualizar listas',
    searchParticipants: 'Buscar participantes...',
    filterAll: 'Todos',
    filterPending: 'Pendientes',
    filterWaitlisted: 'En lista de espera',
    filterNotCheckedIn: 'Sin check-in',
    filterNoDeck: 'Sin mazo',
    filterNoColors: 'Sin colores',
    refreshHistory: 'Actualizar historial',
    droppedAfterRound: 'Retirado',
    registeredOn: 'Inscrito el',
    note: 'Nota: ',
    staffNote: 'Staff: ',
    staffNotesButton: 'Notas del staff',
    staffNotesTitle: 'Notas del staff',
    staffNotesDescription: 'Esta nota es visible para todo el staff del torneo',
    staffNotesPlaceholder: 'Añadir una nota sobre este participante...',
    staffNotesUpdated: 'Notas del staff actualizadas',
    staffNotesError: 'Error al actualizar las notas del staff',
    staffNotesClear: 'Borrar nota',
    filterHasNote: 'Con nota',
    filterHasStaffNote: 'Con nota del staff',
    viewDecklist: 'Ver lista de mazo',
    dropFromTournament: 'Retirar del torneo',
    cancelDrop: 'Cancelar retirada',
    recentDropsTitle: 'Jugadores que se retiraron esta ronda',
    recentDropsDescription: 'Estos jugadores pueden ser reincorporados al torneo.',
    approve: 'Aprobar',
    reject: 'Rechazar',
    waitlist: 'Mover a lista de espera',
    remove: 'Eliminar',
    noParticipants: 'Aún no hay participantes',

    // Toast messages - Success
    participantApproved: 'Participante aprobado',
    participantRejected: 'Participante rechazado',
    participantWaitlisted: 'Jugador movido a lista de espera',
    participantRemoved: 'Participante eliminado',
    playerDropped: 'Jugador retirado del torneo',
    playerUndropped: 'La retirada del jugador ha sido cancelada',
    tournamentStarted: 'Torneo iniciado',
    tournamentCancelled: 'Torneo cancelado',
    tournamentPublished: 'Inscripciones abiertas',
    topCutStarted: 'Top Cut iniciado correctamente',

    // Toast messages - Errors
    noAccess: 'No tienes acceso a esta página',
    approvalError: 'Error al aprobar al participante',
    rejectionError: 'Error al rechazar al participante',
    waitlistError: 'Error al mover a lista de espera',
    removalError: 'Error al eliminar al participante',
    dropError: 'Error al retirar al jugador',
    undropError: 'Error al cancelar la retirada del jugador',
    startError: 'Error al iniciar el torneo',
    cancelStartError: 'Error al cancelar el inicio del torneo',
    cannotCancelStartWithRounds: 'No se puede cancelar el inicio: ya se han generado rondas',
    cancelError: 'Error al cancelar el torneo',
    publishError: 'Error al abrir inscripciones',
    topCutStartError: 'Error al iniciar el Top Cut',
    updateError: 'Error al actualizar',
    noApprovedPlayers: 'No hay jugadores aprobados para iniciar el torneo',
    minimumTwoPlayers: 'Se requieren al menos 2 jugadores aprobados',
    tournamentNotFound: 'Torneo no encontrado',

    // Dialogs
    publishDialog: {
      title: 'Abrir inscripciones',
      message: '¿Estás seguro de que quieres abrir las inscripciones? Los jugadores podrán inscribirse en el torneo.',
      confirm: 'Abrir inscripciones',
      cancel: 'Cancelar',
    },
    startDialog: {
      title: 'Iniciar torneo',
      message: '¿Estás seguro de que quieres iniciar el torneo? Las inscripciones se cerrarán y no podrás modificarlo.',
      confirm: 'Iniciar',
      cancel: 'Cancelar',
    },
    startWithExclusionsDialog: {
      title: 'Jugadores sin check-in',
      message: 'Los siguientes jugadores no han hecho check-in y serán excluidos del torneo:',
      confirm: 'Iniciar de todos modos',
      cancel: 'Cancelar',
    },
    cancelStartDialog: {
      title: 'Cancelar inicio',
      message: '¿Estás seguro de que quieres cancelar el inicio del torneo? El torneo volverá al estado publicado y las inscripciones se reabrirán.',
      confirm: 'Cancelar inicio',
      cancel: 'Volver',
    },
    cancelDialog: {
      title: 'Cancelar torneo',
      message: '¿Estás seguro de que quieres cancelar el torneo? Esta acción es irreversible.',
      confirm: 'Sí, cancelar',
      cancel: 'No, mantener',
    },
    approveDialog: {
      title: 'Aprobar participante',
      message: '¿Estás seguro de que quieres aprobar a este participante?',
      confirm: 'Aprobar',
      cancel: 'Cancelar',
      overwriteStreamUrl: 'Sobrescribir el enlace de stream del torneo con el enlace del streamer',
    },
    rejectDialog: {
      title: 'Rechazar participante',
      message: '¿Estás seguro de que quieres rechazar a este participante?',
      confirm: 'Rechazar',
      cancel: 'Cancelar',
    },
    removeDialog: {
      title: 'Eliminar participante',
      message: '¿Estás seguro de que quieres eliminar a este participante?',
      confirm: 'Eliminar',
      cancel: 'Cancelar',
    },
    dropDialog: {
      title: 'Retirar del torneo',
      message: '¿Estás seguro de que quieres retirar a este jugador del torneo? Esta acción es irreversible. Todas las partidas pendientes serán concedidas por abandono y el jugador permanecerá en la clasificación pero marcado como retirado.',
      confirm: 'Retirar',
      cancel: 'Cancelar',
    },
    topCutDialog: {
      title: 'Iniciar Top Cut',
      message: 'Todas las rondas Swiss están completas. ¿Quieres iniciar la fase de eliminación con los {size} mejores jugadores según la clasificación?',
      confirm: 'Iniciar Top Cut',
      cancel: 'Cancelar',
    },

    // Permissions table
    permissionsTitle: 'Tabla de permisos',
    permissionsNote: 'Nota:',
    permissionsNoteText: 'Los permisos mostrados arriba se basan en el análisis del código actual. Los jueces tienen acceso de solo lectura a la página de administración del torneo.',
    permissionsTable: {
      action: 'Acción',
      creatorAdmin: 'Creador / Admin',
      headJudge: 'Juez principal',
      judge: 'Juez',
      // Simplified permissions
      fullManagement: 'Gestión completa (editar, publicar, iniciar, cancelar, eliminar, gestionar staff y participantes)',
      roundsAndMatches: 'Gestionar rondas y editar partidas',
      publishDecklistsAndTimer: 'Publicar listas de mazos, iniciar temporizador',
      resultsAndOverride: 'Introducir y modificar resultados',
      reportResultsOnly: 'Introducir resultados (sin modificar)',
      timeExtension: 'Añadir extensión de tiempo',
      viewDecklistsDuringTournament: 'Ver listas de mazos (durante el torneo)',
      viewAdminPage: 'Acceder a página de admin, historial, clasificación',
      // Legacy keys kept for compatibility
      tournamentManagement: 'Gestión del torneo',
      createTournament: 'Crear torneo',
      editTournament: 'Editar torneo',
      deleteTournament: 'Eliminar torneo',
      publishTournament: 'Abrir inscripciones',
      startTournament: 'Iniciar torneo',
      cancelTournamentDraft: 'Cancelar torneo (Borrador/Publicado)',
      cancelTournamentOngoing: 'Cancelar torneo (En curso)',
      cancelStart: 'Cancelar inicio',
      editPublishStart: 'Editar, publicar, iniciar, cancelar torneo',
      publishDecklists: 'Publicar listas de mazos',
      manageStaff: 'Gestionar staff (añadir/eliminar)',
      participantManagement: 'Gestión de participantes',
      manageParticipants: 'Aprobar, rechazar, eliminar, retirar, check-in',
      approveParticipant: 'Aprobar participante',
      rejectParticipant: 'Rechazar participante',
      waitlistParticipant: 'Poner en lista de espera',
      removeParticipant: 'Eliminar participante',
      dropPlayer: 'Retirar jugador',
      manualCheckIn: 'Check-in manual (si mazo no requerido)',
      cancelCheckIn: 'Cancelar check-in',
      roundManagement: 'Gestión de rondas',
      manageRounds: 'Generar, publicar, eliminar rondas, editar partidas',
      generateRounds: 'Generar rondas',
      publishRounds: 'Publicar rondas',
      deleteRounds: 'Eliminar rondas',
      editMatches: 'Editar partidas',
      startTimer: 'Iniciar temporizador',
      addTimeExtension: 'Añadir extensión de tiempo',
      resultReporting: 'Reporte de resultados',
      reportResults: 'Reportar resultados',
      overrideResults: 'Sobrescribir resultados completados',
      consultation: 'Consulta',
      viewDecklists: 'Ver listas de mazos',
      viewDecklistsCompleted: 'Ver listas de mazos (torneo completado)',
      viewHistory: 'Ver historial',
      viewStandings: 'Ver clasificación',
      viewAll: 'Historial, clasificación, listas de mazos (post-torneo), página de admin',
    },
  },

  // Result modal
  resultModal: {
    // Titles
    reportResult: 'Reportar resultado',
    editResult: 'Editar resultado',
    table: 'Mesa',

    // Current result section
    currentResult: 'Resultado actual:',
    winner: 'Ganador',
    reportedBy: 'Reportado por:',

    // Override section
    overrideCheckbox: 'Sobrescribir resultado existente',
    overrideHelp: 'Como juez/organizador, puedes corregir el resultado reportado',
    overrideReasonLabel: 'Motivo de la corrección',
    overrideReasonRequired: 'Motivo de la corrección *',
    overrideReasonPlaceholder: 'Ej.: Error de entrada, reclamación de jugador...',

    // Format section
    matchFormat: 'Formato de partida',
    bestOf1: 'Mejor de 1',
    bestOf3: 'Mejor de 3',
    bestOf5: 'Mejor de 5',

    // Elimination warning
    eliminationWarning: 'Partida de eliminación',
    eliminationWarningMessage: 'Esta partida no puede terminar en empate. Un juego puede ser empate, pero la partida debe tener un ganador.',

    // Game selection
    selectWinner: 'Selecciona el ganador de cada juego',
    currentScore: 'Puntuación actual: {score}',
    game: 'Juego {number}',
    draw: 'Empate',
    you: '(tú)',

    // Forfeit section
    orDeclare: 'o declarar abandono',
    declareForfeit: 'Declarar abandono',
    forfeitHelp: '¿Un jugador no se presentó o se rindió? Haz clic en su nombre para declarar su derrota por abandono.',
    forfeit: 'Abandono',

    // Actions
    cancel: 'Cancelar',
    submit: 'Reportar resultado',
    submitEdit: 'Editar resultado',
    submitting: 'Guardando...',

    // Toast messages
    successReport: 'Resultado reportado correctamente',
    successEdit: 'Resultado editado correctamente',
    errorReport: 'Error al reportar el resultado',
    errorEdit: 'Error al editar el resultado',
    errorReasonRequired: 'Por favor, indica un motivo para la corrección',
    errorInvalidResult: 'Resultado no válido. Por favor, verifica tus selecciones.',

    // Validation messages
    validation: {
      tooManyGames: 'Demasiados juegos jugados',
      winsExceedRequired: '{wins} victorias son suficientes',
      noDrawAfterWin: 'No se puede empatar después de una victoria decisiva',
      onlyOneDrawAllowed: 'Solo se permite un empate por partida',
      matchIncomplete: 'Partida incompleta - temporizador no expirado',
      noDrawInElimination: 'No hay empate en ronda de eliminación',
      availableWhenExpired: 'Este resultado estará disponible cuando expire el temporizador',
      timerExpired: 'Temporizador expirado - todos los resultados están disponibles',
      timerRunning: 'Temporizador en marcha - algunos resultados requieren que expire el temporizador',
    },
  },

  // Registration modal
  registrationModal: {
    // Title
    title: 'Inscripción al torneo',

    // Warnings
    waitlistWarning: 'El torneo está lleno. Serás añadido a la lista de espera.',
    waitlistWarningStrong: 'Atención:',
    fullWarning: 'Todas las plazas de jugador (incluida la lista de espera) están ocupadas. Puedes inscribirte como juez o streamer.',
    fullWarningStrong: 'Torneo completo:',
    headJudgeWarning: 'Ya eres el juez principal de este torneo. No puedes inscribirte como juez.',
    headJudgeWarningStrong: 'Juez principal:',

    // Role section
    roleLabel: 'Rol',
    roleRequired: 'Rol *',
    playerRole: 'Jugador',
    playerDescription: 'Participar en el torneo como jugador',
    judgeRole: 'Juez',
    judgeDescription: 'Arbitrar las partidas del torneo',
    streamerRole: 'Streamer',
    streamerDescription: 'Retransmitir el torneo',
    fullBadge: '(Completo)',
    headJudgeBadge: '(Juez principal)',

    // Stream URL section
    streamUrlLabel: 'URL del stream',
    streamUrlRequired: 'URL del stream *',
    streamUrlPlaceholder: 'https://twitch.tv/tu-canal',
    streamUrlHelp: 'URL de tu canal de Twitch, YouTube u otra plataforma de streaming',

    // Notes section
    notesLabel: 'Notas',
    notesPlaceholder: 'Información adicional...',
    notesHelp: 'Información adicional para el organizador (disponibilidad, preferencias, etc.).',
    notesDeckWarning: 'No pongas tu lista de mazo aquí.',

    // Actions
    cancel: 'Cancelar',
    register: 'Inscribirse',
    registering: 'Inscribiendo...',

    // Colors section (when requireColors is enabled)
    colorsLabel: 'Colores del mazo',
    colorsHelp: 'Selecciona 1 o 2 colores correspondientes a tu mazo',
    selectedColors: 'Colores seleccionados',
    colorsAtCheckInTitle: 'Colores requeridos para el check-in',
    colorsAtCheckInMessage: 'Necesitarás seleccionar tus colores durante el check-in antes del torneo. Puedes seleccionarlos ahora o durante el check-in.',

    // Toast messages
    successRegister: '¡Inscripción realizada correctamente!',
    errorRegister: 'Error durante la inscripción',
    errorDeckRequired: 'Por favor, selecciona un mazo',
    errorColorsRequired: 'Por favor, selecciona al menos un color',
    errorStreamUrlRequired: 'Por favor, indica la URL de tu stream',

    // Important reminder
    importantLabel: 'Importante:',
    rulesReminder: 'Al inscribirte, te comprometes a respetar las reglas del torneo. Por favor, lee atentamente la descripción completa del torneo antes de confirmar tu inscripción.',

    // Check-in info (when registering outside check-in period)
    deckAtCheckInTitle: 'Mazo requerido para el check-in',
    deckAtCheckInMessage: 'Debes registrar tu mazo antes de poder hacer el check-in. Puedes seleccionar y modificar tu mazo en cualquier momento después de la inscripción.',
    deckModifiableUntilStart: 'Puedes modificar tu mazo hasta que comience el torneo.',
  },

  // Check-in
  checkIn: {
    // Modal
    title: 'Check-in',
    confirmPresenceTitle: 'Confirma tu presencia',
    confirmPresenceMessage: 'Estás a punto de confirmar tu participación en el torneo.',
    deckRequiredTitle: 'Mazo requerido',
    deckRequiredMessage: 'Debes seleccionar tu mazo para este torneo. Una vez hecho el check-in, no podrás cambiarlo.',
    deckRequiredBeforeCheckIn: 'Debes seleccionar un mazo antes de poder hacer el check-in. Cierra esta ventana y usa el botón "Seleccionar un mazo" en la sección "Mi participación".',
    colorsRequiredTitle: 'Colores requeridos',
    colorsRequiredBeforeCheckIn: 'Debes seleccionar tus colores antes de poder hacer el check-in. Cierra esta ventana y usa el botón "Seleccionar colores" en la sección "Mi participación".',

    // Buttons
    checkInButton: 'Check-in',
    checkingIn: 'Haciendo check-in...',

    // Status
    checkedIn: 'Check-in realizado',
    notCheckedIn: 'Sin check-in',

    // Toast messages
    successCheckIn: '¡Check-in realizado correctamente!',
    errorCheckIn: 'Error durante el check-in',

    // Admin
    manualCheckIn: 'Check-in manual',
    adminCheckInSuccess: 'Check-in del participante realizado correctamente',
    adminCheckInError: 'Error durante el check-in manual',
    cancelCheckIn: 'Cancelar check-in',
    cancelCheckInSuccess: 'Check-in cancelado correctamente',
    cancelCheckInError: 'Error al cancelar el check-in',

    // Modify deck
    modifyDeck: 'Modificar mazo',
    modifyDeckSuccess: 'Mazo actualizado correctamente',
    modifyDeckError: 'Error al actualizar el mazo',
  },

  // Deck selector
  deckSelector: {
    // Label
    deckLabel: 'Mazo',
    deckRequired: 'Mazo *',
    deckOptional: 'Mazo (opcional)',

    // Loading & Error states
    loadingDecks: 'Cargando tus mazos...',
    errorLoadingDecks: 'Error al cargar los mazos',

    // No decks found
    noDeckFound: 'No se encontró ningún mazo compatible',
    noDeckFoundHelp: 'Debes crear un mazo {format} para participar en este torneo.',
    formatCore: 'CORE',
    formatCoreOrInfinity: 'CORE o INFINITY',
    formatUnrestricted: 'UNRESTRICTED',

    // Dropdown
    selectDeck: 'Seleccionar un mazo',
    validDecks: 'Mazos válidos',
    invalidDecks: 'Mazos no válidos (no seleccionables)',

    // Deck info
    invalidDeckWarning: 'Este mazo no es válido para el torneo',
    coreOnlyHelp: 'Solo se pueden seleccionar mazos válidos en formato CORE',
    coreAndInfinityHelp: 'Se pueden seleccionar mazos válidos en CORE e INFINITY',
    unrestrictedHelp: 'Todos los mazos pueden ser seleccionados, sin restricciones',
    deckModifiableUntilStart: 'Puedes modificar tu mazo hasta que comience el torneo.',
    noDeck: 'Sin mazo',

    // Info notice
    deckCopyNotice: 'Ten en cuenta:',
    deckCopyNoticeText: 'Al inscribirte, se creará una copia de tu mazo para el torneo. Los cambios futuros en tu mazo no se tendrán en cuenta.',
    deckReselectNotice: 'Si seleccionas el mismo mazo, la versión actual reemplazará la registrada para el torneo.',
  },

  // Tournament history
  history: {
    noActions: 'Aún no se han registrado acciones',
    system: 'Sistema',

    // Action types
    tournamentCreated: 'Torneo creado',
    tournamentUpdated: 'Torneo actualizado',
    tournamentPublished: 'Inscripciones abiertas',
    tournamentStarted: 'Torneo iniciado',
    tournamentStartCancelled: 'Inicio del torneo cancelado',
    tournamentCompleted: 'Torneo completado',
    tournamentCancelled: 'Torneo cancelado',
    roundGenerated: 'Ronda {number} generada',
    roundPublished: 'Ronda {number} publicada',
    roundDeleted: 'Ronda {number} eliminada ({count} partida{plural})',
    timerStarted: 'Temporizador iniciado - Ronda {number}',
    matchEdited: 'Partida editada (Ronda {number})',
    resultReported: 'Resultado reportado (Ronda {number}){players}',
    resultOverridden: 'Resultado corregido por juez (Ronda {number}){players}',
    playerDropped: 'DROP (R{number}) "{name}"',
    playerUndropped: 'UNDROP (R{number}) "{name}"',
    timeExtensionAdded: 'Extensión de tiempo (+{minutes}min) - Ronda {number}{players}',

    // Player labels
    player1: 'Jugador 1',
    vs: 'vs',
    bye: 'BYE',

    // Result details
    type: 'Tipo',
    reason: 'Motivo',
    totalExtension: 'Total',

    // Filters
    filter: 'Filtrar',
    filterByType: 'Filtrar por tipo de acción',
    selectAll: 'Todos',
    selectNone: 'Ninguno',
    noMatchingActions: 'Ninguna acción coincide con los filtros',
    filterLabels: {
      created: 'Creado',
      updated: 'Actualizado',
      published: 'Publicado',
      started: 'Iniciado',
      startCancelled: 'Inicio cancelado',
      roundGenerated: 'Ronda generada',
      roundPublished: 'Ronda publicada',
      roundDeleted: 'Ronda eliminada',
      timerStarted: 'Temporizador iniciado',
      matchEdited: 'Partida editada',
      resultReported: 'Resultado reportado',
      resultOverridden: 'Resultado corregido',
      playerDropped: 'Jugador retirado',
      playerUndropped: 'Retirada cancelada',
      completed: 'Completado',
      cancelled: 'Cancelado',
      timeExtension: 'Extensión de tiempo',
    },
  },

  // Tournament Guide
  tournamentGuide: {
    title: 'Guía del organizador de torneos',
    description: 'Aprende a crear y gestionar un torneo de Lorcana en LorcaHub',
    subtitle: 'Guía completa para organizar y dirigir con éxito tu torneo de Lorcana',
    backToTournaments: 'Volver a torneos',
    tableOfContents: 'Índice',
    tipsLabel: 'Consejos',

    sections: {
      introduction: 'Introducción',
      beforeStarting: 'Antes de empezar',
      creating: 'Crear un torneo',
      during: 'Durante el torneo',
      after: 'Después del torneo',
      glossary: 'Glosario',
      faq: 'Preguntas frecuentes',
    },

    introduction: {
      paragraphs: [
        '¡Bienvenido a la guía completa para organizar torneos de Lorcana en LorcaHub! Esta guía te acompañará en cada paso de la creación y gestión de un torneo exitoso.',
        'LorcaHub ofrece un sistema completo de gestión de torneos con múltiples formatos: Rondas Swiss, Eliminación directa e Híbrido (Swiss + Top Cut). Nuestra plataforma automatiza los emparejamientos, calcula la clasificación según las reglas oficiales y gestiona todos los aspectos técnicos por ti.',
        'Ya sea que organices un pequeño torneo local o un gran evento, esta guía te proporcionará toda la información necesaria para ofrecer la mejor experiencia posible a tus jugadores.',
      ],
    },

    beforeStarting: {
      items: [
        {
          title: 'Definir el formato',
          description: 'Elige entre CORE (solo cartas de sets regulares) o INFINITY (todas las cartas disponibles). El formato determina qué cartas pueden usar los jugadores en sus mazos.',
        },
        {
          title: 'Determinar la estructura',
          description: 'Rondas Swiss (todos los jugadores juegan el mismo número de rondas), Eliminación directa (eliminación por llaves) o Híbrido (rondas Swiss y luego eliminación Top Cut).',
        },
        {
          title: 'Elegir el formato de partida',
          description: 'BO1 para torneos rápidos, BO3 para equilibrio estándar o BO5 para fases finales importantes.',
        },
        {
          title: 'Planificar la logística',
          description: 'Reservar el local, calcular la duración estimada (50 min por ronda en BO3), preparar los anuncios de premios y asegurar el equipamiento necesario.',
        },
        {
          title: 'Formar tu equipo (Staff)',
          description: 'Para torneos importantes, forma un equipo de staff: Admins (pueden gestionar el torneo como tú), Juez principal (gestiona las reglas y puede ver las listas de mazos) y Jueces (asisten al juez principal). Asegúrate de que conozcan las reglas oficiales de Lorcana.',
        },
      ],
    },

    creating: {
      steps: [
        {
          title: 'Información general',
          description: 'Introduce la información básica del torneo: nombre atractivo, formato de juego (CORE/INFINITY), estructura (Swiss/Eliminación/Híbrido) y fechas.',
          tips: [
            'Elige un nombre descriptivo que incluya el formato y la fecha',
            'Añade una imagen atractiva para tu torneo',
            'Selecciona la zona horaria correcta para torneos en línea',
            'Las fechas no se pueden modificar una vez publicado el torneo',
          ],
        },
        {
          title: 'Configuración del torneo',
          description: 'Configura los ajustes de juego: formato de partida (BO1/BO3/BO5), número de rondas, duración de ronda y reglas especiales.',
          tips: [
            'Usa la tabla de recomendaciones Swiss según el número de jugadores',
            'Planifica 50-60 minutos por ronda en BO3',
            'Para torneos híbridos, el formato del Top Cut puede diferir de las rondas Swiss',
            'La duración estimada se muestra automáticamente para ayudarte',
          ],
        },
        {
          title: 'Ubicación y organización',
          description: 'Especifica la ubicación (dirección física o enlace de Discord para torneos en línea), organizador y gestiona tu equipo de staff.',
          tips: [
            'Para torneos presenciales, usa la dirección completa',
            'Para torneos remotos, proporciona el enlace de Discord',
            'Introduce el nombre de la asociación/tienda si corresponde',
            'Añade miembros del staff: Admins, Jueces principales, Jueces',
            'Los Admins tienen los mismos derechos que tú sobre el torneo',
            'Los Jueces principales pueden ver las listas de mazos y gestionar incidencias',
          ],
        },
        {
          title: 'Capacidad y participación',
          description: 'Establece el número máximo de jugadores, cuota de inscripción, aprobación de registro y configuración de proxies.',
          tips: [
            'Limita los jugadores según el espacio disponible',
            'La cuota de inscripción es opcional y no afecta la aprobación del registro',
            'Activa "Requiere aprobación" si quieres validar manualmente cada inscripción',
            'Para los proxies, puedes prohibirlos, permitirlos para todos los capítulos o seleccionar capítulos específicos',
            'Por ejemplo, permitir proxies solo para capítulos recientes que los jugadores aún no tengan',
          ],
        },
        {
          title: 'Registro de mazo y check-in',
          description: 'Configura cuándo y cómo los jugadores deben registrar su mazo, con o sin fase de check-in.',
          tips: [
            'Si el check-in está DESACTIVADO y el mazo es obligatorio: los jugadores seleccionan su mazo durante la inscripción',
            'Si el check-in está ACTIVADO y el mazo es obligatorio: los jugadores pueden seleccionar/modificar su mazo en cualquier momento después de la inscripción, pero deben tenerlo registrado antes del check-in',
            'El check-in permite confirmar la presencia de los jugadores antes de que comience el torneo',
            'Define la ventana de check-in (ej.: 60 min antes del inicio hasta el lanzamiento del torneo)',
            'Si check-in Y mazo obligatorio: los jugadores que no hagan check-in serán excluidos automáticamente al inicio',
            'Usa "Lista de mazo requerida (externa)" para torneos presenciales donde la gestión de listas se hace en papel por los admins',
          ],
        },
        {
          title: 'Configuración híbrida (opcional)',
          description: 'Para torneos híbridos, configura el tamaño del Top Cut (4, 8, 16 jugadores) y el formato de partida de eliminación.',
          tips: [
            'El Top Cut debe ser una potencia de 2 (4, 8, 16, etc.)',
            'Los formatos BO5 son recomendados para las finales',
            'La partida por el tercer puesto es opcional pero apreciada',
            'Máximo el 50% de los jugadores pueden avanzar al Top Cut',
          ],
        },
        {
          title: 'Presentación y visibilidad',
          description: 'Añade una descripción detallada, banner personalizado, enlace de stream y establece la visibilidad del torneo.',
          tips: [
            'Sube un banner personalizado para dar identidad visual a tu torneo',
            'Puedes recortar la imagen después de subirla para una visualización óptima',
            'Incluye información sobre premios en la descripción',
            'Menciona las reglas de la casa específicas si corresponde',
            'Añade un enlace de stream para torneos importantes',
            'Los torneos públicos aparecen en la lista general',
          ],
        },
        {
          title: 'Publicación',
          description: 'Una vez configurados todos los ajustes, publica tu torneo para permitir las inscripciones. El torneo permanece en modo BORRADOR hasta que se publique.',
          tips: [
            'Revisa todos los ajustes antes de publicar',
            'Una vez publicado, algunos ajustes no se pueden modificar',
            'Los jugadores pueden inscribirse tan pronto como se publique el torneo',
            'Puedes modificar la fecha límite de inscripción en cualquier momento',
          ],
        },
      ],
    },

    during: {
      tasks: [
        {
          title: 'Iniciar el torneo',
          description: 'Una vez cerradas las inscripciones y completado el check-in (si está activado), inicia el torneo desde la página de administración.',
          actions: [
            'Si se requiere aprobación: valida manualmente los participantes pendientes',
            'Si el check-in está activado: espera a que termine el período de check-in',
            'Si check-in activado Y mazo obligatorio: los jugadores que no hayan hecho check-in serán excluidos automáticamente',
            'Verifica que todos los jugadores requeridos hayan hecho check-in (si está activado con mazo)',
            'Haz clic en "Iniciar torneo" para crear la primera ronda',
            'Los emparejamientos de la primera ronda se generan automáticamente',
          ],
        },
        {
          title: 'Gestión de rondas',
          description: 'Cada ronda sigue un ciclo de publicación, juego, registro de resultados y paso a la siguiente ronda.',
          actions: [
            'Publica la ronda para que los jugadores vean sus emparejamientos',
            'El temporizador de ronda se inicia automáticamente si definiste una duración',
            'Los jugadores pueden reportar sus resultados ellos mismos',
            'Puedes sobrescribir los resultados como organizador',
            'Una vez completadas todas las partidas, crea la siguiente ronda',
          ],
        },
        {
          title: 'Gestión de incidencias',
          description: 'Maneja situaciones especiales: jugadores tardíos, empates intencionales, infracciones, etc.',
          actions: [
            'Usa el sistema de incidencias para documentar los problemas',
            'Se pueden asignar Game Loss y Match Loss si es necesario',
            'Puedes forzar el resultado de una partida en caso de disputa',
            'El BYE se asigna automáticamente si hay un número impar de jugadores',
          ],
        },
        {
          title: 'Top Cut (Torneos híbridos)',
          description: 'Después de las rondas Swiss, lanza el Top Cut para iniciar la fase de eliminación.',
          actions: [
            'Revisa la clasificación final de Swiss',
            'Haz clic en "Iniciar Top Cut" una vez completadas las rondas',
            'La llave de eliminación se genera automáticamente',
            'Las partidas de eliminación no pueden terminar en empate',
            'La partida por el tercer puesto se juega en paralelo con la final',
          ],
        },
        {
          title: 'Comunicación',
          description: 'Mantén una comunicación clara con los jugadores durante todo el torneo.',
          actions: [
            'Anuncia claramente el inicio de cada ronda',
            'Indica regularmente el tiempo restante',
            'Recuerda las reglas importantes (proxies, cambios de mazo, etc.)',
            'Mantente disponible para responder preguntas',
          ],
        },
      ],
    },

    after: {
      items: [
        'Finaliza el torneo desde la página de administración',
        'La clasificación final se calcula automáticamente',
        'Para torneos híbridos, la clasificación final refleja los resultados de la llave',
        'Los jugadores pueden consultar el historial completo del torneo',
        'Puedes exportar los resultados para tus archivos',
        'Agradece a tus jugadores y anuncia próximos eventos',
        'Solicita comentarios para mejorar tus futuros torneos',
      ],
    },

    glossary: {
      terms: [
        {
          term: 'Rondas Swiss',
          definition: 'Sistema de emparejamiento donde cada jugador se enfrenta a un oponente con una puntuación similar en cada ronda. Todos los jugadores juegan el mismo número de rondas, nadie es eliminado.',
        },
        {
          term: 'Eliminación directa',
          definition: 'Formato de torneo por llaves donde perder una partida elimina al jugador. Cuartos de final → Semifinales → Final.',
        },
        {
          term: 'Híbrido',
          definition: 'Combina rondas Swiss seguidas de un Top Cut en eliminación directa con los mejores jugadores.',
        },
        {
          term: 'Top Cut',
          definition: 'Fase de eliminación directa con los X mejores jugadores después de las rondas Swiss (ej.: Top 8, Top 16).',
        },
        {
          term: 'BYE',
          definition: 'Un jugador con BYE no juega esta ronda pero recibe automáticamente la victoria. Se asigna cuando el número de jugadores es impar.',
        },
        {
          term: 'Puntos de partida',
          definition: 'Puntos de partida: 3 por victoria, 1 por empate, 0 por derrota.',
        },
        {
          term: 'OMW% (Opponent Match Win Percentage)',
          definition: 'Porcentaje de victorias de partida de tus oponentes. Primer criterio de desempate en el sistema Swiss.',
        },
        {
          term: 'GW% (Game Win Percentage)',
          definition: 'Porcentaje de victorias de juegos. Segundo criterio de desempate.',
        },
        {
          term: 'OGW% (Opponent Game Win Percentage)',
          definition: 'Porcentaje de victorias de juegos de tus oponentes. Tercer criterio de desempate.',
        },
        {
          term: 'Best of 1 (BO1)',
          definition: 'Un solo juego decide la partida. Rápido pero más aleatorio.',
        },
        {
          term: 'Best of 3 (BO3)',
          definition: 'El primero en ganar 2 juegos gana la partida. Formato estándar recomendado.',
        },
        {
          term: 'Best of 5 (BO5)',
          definition: 'El primero en ganar 3 juegos gana la partida. Usado para fases finales importantes.',
        },
        {
          term: 'CORE',
          definition: 'Formato que utiliza solo cartas de sets regulares, excluyendo cartas promocionales y especiales.',
        },
        {
          term: 'INFINITY',
          definition: 'Formato que permite todas las cartas de Lorcana disponibles, incluyendo promos y cartas especiales.',
        },
        {
          term: 'Proxies',
          definition: 'Cartas de reemplazo impresas que representan cartas oficiales. El organizador puede prohibirlas, permitirlas para todos los capítulos o seleccionar capítulos específicos (ej.: permitir proxies solo para capítulos recientes).',
        },
        {
          term: 'Staff del torneo',
          definition: 'Equipo que gestiona el torneo. Incluye al creador (derechos completos), Admins (mismos derechos que el creador), Jueces principales (gestionan las reglas, ven las listas de mazos) y Jueces (asisten al juez principal).',
        },
        {
          term: 'Check-in',
          definition: 'Fase de confirmación de presencia antes de que comience el torneo. Los jugadores deben confirmar su participación durante un período definido. Si se requiere mazo, debe estar registrado antes del check-in (la selección de mazo se puede hacer en cualquier momento después de la inscripción). Los jugadores que no hagan check-in son excluidos automáticamente al inicio.',
        },
        {
          term: 'Aprobación de inscripción',
          definition: 'Opción que permite al organizador validar manualmente cada inscripción de jugador. Independiente de la cuota de inscripción.',
        },
        {
          term: 'Drop',
          definition: 'Un jugador que se retira del torneo. Permanece en la clasificación pero no es emparejado en las rondas siguientes.',
        },
        {
          term: 'Incidencia',
          definition: 'Evento que requiere intervención del juez: retraso, problema con el mazo, comportamiento antideportivo, etc.',
        },
        {
          term: 'Game Loss',
          definition: 'Penalización donde el jugador pierde automáticamente un juego de la partida actual.',
        },
        {
          term: 'Match Loss',
          definition: 'Penalización donde el jugador pierde automáticamente la partida completa.',
        },
        {
          term: 'Lista de mazo requerida (externa)',
          definition: 'Opción de torneo donde la lista de mazo es obligatoria pero gestionada externamente por los admins (ej.: lista de mazo en papel en tienda). Los jugadores no necesitan registrar nada en LorcaHub y los admins pueden añadir participantes manuales sin cuenta.',
        },
      ],
    },

    faq: {
      questions: [
        {
          question: '¿Cuántas rondas Swiss debería programar para mi torneo?',
          answer: 'Usa la tabla de recomendaciones en el formulario de creación. Regla general: 3 rondas para 8 jugadores, 4 rondas para 16, 5 rondas para 32, etc. El objetivo es tener idealmente un jugador invicto al final.',
        },
        {
          question: '¿Qué pasa si el número de jugadores es impar?',
          answer: 'Un jugador recibirá automáticamente un BYE para esa ronda. No juega pero recibe una victoria automática (3 puntos). El sistema evita dar múltiples BYEs al mismo jugador en la medida de lo posible.',
        },
        {
          question: '¿Puedo modificar la configuración del torneo una vez publicado?',
          answer: 'Algunos ajustes se pueden modificar (descripción, fecha de fin, número de rondas), pero otros se bloquean una vez publicado el torneo (formato, estructura) para garantizar la equidad.',
        },
        {
          question: '¿Cómo funcionan los emparejamientos Swiss?',
          answer: 'Cada ronda, los jugadores son emparejados con oponentes que tienen puntuaciones similares. El sistema evita emparejar a los mismos oponentes dos veces y tiene en cuenta los BYEs anteriores.',
        },
        {
          question: '¿Qué pasa si dos jugadores tienen la misma puntuación final?',
          answer: 'El sistema usa los criterios de desempate oficiales en orden: OMW% > GW% > OGW%. Estas estadísticas se calculan automáticamente.',
        },
        {
          question: '¿Cómo manejar a un jugador que hace trampa?',
          answer: 'Usa el sistema de incidencias para documentar el problema. Según la gravedad, puedes dar una advertencia, Game Loss, Match Loss o descalificar al jugador. La descalificación elimina al jugador del torneo.',
        },
        {
          question: '¿Cuándo debo lanzar el Top Cut en un torneo híbrido?',
          answer: 'Lanza el Top Cut una vez que todas las rondas Swiss estén completas y todos los resultados estén confirmados. El botón "Iniciar Top Cut" aparece en la página de administración.',
        },
        {
          question: '¿Cuál es la diferencia entre aprobación de inscripción y cuota de entrada?',
          answer: 'La aprobación de inscripción es un ajuste independiente que permite validar manualmente cada inscripción. La cuota de entrada es simplemente el precio de entrada al torneo y no afecta la aprobación. Puedes tener un torneo gratuito con aprobación obligatoria o un torneo de pago con inscripción automática.',
        },
        {
          question: '¿Cuándo necesitan los jugadores registrar su mazo?',
          answer: 'Depende de tu configuración: Si el check-in está DESACTIVADO y el mazo es obligatorio, los jugadores seleccionan su mazo durante la inscripción. Si el check-in está ACTIVADO y el mazo es obligatorio, los jugadores pueden seleccionar y modificar su mazo en cualquier momento después de la inscripción, pero deben tenerlo registrado antes de poder hacer el check-in.',
        },
        {
          question: '¿Para qué sirve la fase de check-in?',
          answer: 'El check-in permite confirmar la presencia de los jugadores antes de que comience el torneo. Defines una ventana de tiempo (ej.: 60 minutos antes del inicio) durante la cual los jugadores deben confirmar su participación. Si se requiere mazo, debe estar registrado antes del check-in. Importante: los jugadores que no hagan check-in son excluidos automáticamente al inicio.',
        },
        {
          question: '¿Pueden los jugadores modificar su mazo durante el torneo?',
          answer: 'No, una vez iniciado el torneo, los mazos quedan bloqueados. Los jugadores pueden modificar su mazo en cualquier momento antes de que comience el torneo (si el check-in está activado, hasta que comience el torneo, no solo hasta que termine el check-in).',
        },
        {
          question: '¿Puedo cancelar un torneo después de iniciarlo?',
          answer: 'Sí, pero solo un administrador puede cancelar un torneo en curso. Esta restricción evita cancelaciones accidentales durante un evento.',
        },
        {
          question: '¿Cuánto dura una ronda típica?',
          answer: 'Planifica 30-40 minutos para BO1, 50-60 minutos para BO3 y 80-100 minutos para BO5. Añade tiempo entre rondas para emparejamientos y descansos.',
        },
        {
          question: '¿Puedo añadir participantes sin cuenta de Discord?',
          answer: 'Sí, si el registro de mazo no es obligatorio, puedes añadir participantes manualmente desde la página de admin. Esto te permite inscribir jugadores que no tienen cuenta de Discord/LorcaHub, como niños. Si se requieren colores (pero no el mazo completo), puedes especificarlos al añadir.',
        },
        {
          question: '¿Cuál es la diferencia entre "Mazo requerido" y "Lista de mazo requerida"?',
          answer: '"Mazo requerido" obliga a los jugadores a registrar su mazo completo en LorcaHub antes de que comience el torneo. "Lista de mazo requerida (externa)" significa que la lista de mazo es obligatoria pero gestionada fuera de LorcaHub (ej.: lista de mazo en papel en tienda). Con la opción externa, los jugadores no tienen que rellenar nada en LorcaHub y los admins pueden añadir participantes manuales sin cuenta.',
        },
      ],
    },

    cta: {
      title: '¿Listo para crear tu torneo?',
      description: 'Ahora tienes toda la información necesaria para organizar un torneo exitoso. ¡Empieza ya!',
      button: 'Crear un torneo',
    },

    discord: {
      title: '¿Necesitas ayuda o una demostración?',
      description: '¡Únete a nuestro servidor de Discord para hacer preguntas, solicitar una demostración del sistema de torneos o charlar con la comunidad de organizadores!',
      button: 'Unirse a Discord',
    },
  },

  // Common translations
  // My Tournaments page
  myTournaments: {
    title: 'Mis torneos',
    description: 'Ver y gestionar tus torneos',
    createTournament: 'Crear torneo',
    createFirstTournament: 'Crea tu primer torneo',
    filters: 'Filtros',
    roleFilter: 'Rol',
    statusFilter: 'Estado',
    formatFilter: 'Formato',
    allRoles: 'Todos',
    created: 'Creados',
    organizer: 'Organizador del torneo',
    headJudge: 'Juez principal',
    participant: 'Participante',
    noTournaments: 'Aún no tienes torneos',
    noTournamentsWithFilters: 'Ningún torneo coincide con tus filtros',
    errorLoading: 'Error al cargar los torneos. Por favor, inténtalo de nuevo.',
    view: 'Ver',
    manage: 'Gestionar',
    participantStatuses: {
      pending: 'Pendiente',
      approved: 'Aprobado',
      rejected: 'Rechazado',
      withdrawn: 'Retirado',
      waitlisted: 'En lista de espera',
    },
  },

  // Export decks
  exportDecks: 'Exportar mazos',
  deckAvailable: 'mazo disponible',
  decksAvailable: 'mazos disponibles',
  exportDecksTop: 'Top (opcional)',
  exportDecksTopPlaceholder: 'Todos los jugadores',
  exportDecksTopHint: 'Deja vacío para exportar todos los mazos',
  exportDecksTournamentName: 'Nombre del torneo (opcional)',
  exportDecksTournamentNameHint: 'Se mostrará en el nombre de cada mazo',
  exportDecksNamePreview: 'Formato del nombre:',
  exportDecksNoDecks: 'No hay mazos para exportar',
  exporting: 'Exportando...',
  exportDecksButton: 'Exportar',

  common: {
    loading: 'Cargando...',
    error: 'Error',
    retry: 'Reintentar',
    close: 'Cerrar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    save: 'Guardar',
    delete: 'Eliminar',
    edit: 'Editar',
    view: 'Ver',
    back: 'Volver',
    warning: 'Advertencia',
  },

  // Manual participants
  manualParticipants: {
    title: 'Añadir participantes manuales',
    description: 'Para jugadores sin cuenta de Discord/LorcaHub (ej.: niños)',
    buttonText: 'Añadir manualmente',
    pseudoPlaceholder: 'Apodo del jugador',
    addAnother: 'Añadir otro participante',
    removeParticipant: 'Eliminar',
    cancel: 'Cancelar',
    add: 'Añadir',
    adding: 'Añadiendo...',
    badge: 'Manual',
    successMessage: '{count} participante(s) añadido(s)',
    errorNoParticipants: 'Por favor, añade al menos un participante',
    errorDuplicatePseudo: 'Se encontraron apodos duplicados',
    errorColorsRequired: 'Por favor, selecciona colores para todos los participantes',
    errorPseudoExists: 'Ya existe un participante con este apodo',
    errorTournamentFull: 'El torneo está completo',
    errorGeneric: 'Ha ocurrido un error',
    bulkLabel: 'Un apodo por línea',
    bulkPlaceholder: 'Jugador1\nJugador2\nJugador3',
    participantCount: 'participante(s)',
    validate: 'Validar',
    checkingPseudos: 'Verificando apodos...',
    validationTitle: 'Validación de participantes',
    validationDescription: 'Comprobar coincidencias con cuentas existentes',
    validationWarning: 'Algunos apodos coinciden con usuarios existentes. Elige vincular su cuenta o crear un participante manual.',
    originalPseudo: 'Apodo introducido',
    userAlreadyInTournament: 'Este usuario ya está inscrito',
    pseudoAlreadyUsed: 'Este apodo ya está en uso',
    linkAccount: 'Vincular cuenta',
    keepManual: 'Crear manual',
    newPseudo: 'Nuevo apodo',
    pseudo: 'Apodo',
    colors: 'Colores',
    back: 'Volver',
    errorUserAlreadyInTournament: 'Este usuario ya está inscrito en el torneo',
  },
};
