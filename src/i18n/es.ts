import type { Messages } from './en';

// Draft. A fluent Spanish speaker should review this before a real launch.
export const es: Messages = {
  language: 'Idioma',
  skipToContent: 'Ir al contenido',
  loading: 'Cargando…',
  refresh: 'Actualizar',
  photoOf: (location) => `Foto enviada para ${location}`,

  demo: {
    label: 'Demostración de portafolio.',
    fictional: 'Todos los avistamientos son ficticios.',
    connected:
      'Los reportes se envían a nuestro servidor y se borran después de unas seis horas. No envíes reportes reales.',
    offline: 'Nada de lo que escribas sale de este navegador.',
  },
  nav: {
    label: 'Principal',
    redCards: 'Tarjetas rojas',
    report: 'Reportar',
    activity: 'Actividad',
  },
  welcome: {
    title: 'Te damos la bienvenida',
    intro:
      'Mira cómo una comunidad podría compartir avistamientos de agentes de inmigración, con cada reporte revisado antes de publicarse.',
    start: 'Probar la demostración',
    rights: 'Conoce tus derechos',
  },
  notFound: {
    title: 'Página no encontrada',
    text: 'Esa página no existe.',
    link: 'Ver la actividad reciente',
  },
  redCards: {
    title: 'Tarjetas rojas',
    intro:
      'Las tarjetas rojas del Immigrant Legal Resource Center (ILRC) ayudan a las personas a hacer valer sus derechos y a defenderse en muchas situaciones, como cuando agentes de ICE van a una casa.',
    link: 'Obtener una tarjeta del ILRC',
    listTitle: 'Algunos de los idiomas disponibles',
    languages: [
      'Amárico', 'Árabe', 'Chino', 'Inglés', 'Farsi', 'Francés', 'Criollo haitiano', 'Hmong',
      'Jemer', 'Coreano', 'Pastún', 'Portugués', 'Panyabí', 'Ruso', 'Español', 'Tagalo',
      'Tigriña', 'Ucraniano', 'Vietnamita',
    ],
  },
  activity: {
    title: 'Actividad',
    recent: 'Avistamientos recientes',
    recentFailed: 'No pudimos cargar los avistamientos recientes. Intenta actualizar.',
    recentEmpty: 'No hay avistamientos en las últimas seis horas.',
    own: 'Tus reportes',
    ownEmpty: 'Todavía no has enviado ningún reporte.',
    ownLink: 'Reportar un avistamiento',
    samples: 'Avistamientos de ejemplo',
    sent: 'Enviado para revisión',
    ownPin: (location) => `Tu reporte: ${location}`,
    samplePin: (location) => `Ejemplo: ${location}`,
  },
  samples: {
    plaza: {
      location: 'Plaza Ejemplo, entrada norte',
      description:
        'Dos vehículos oficiales estacionados junto a la entrada norte. Sin actividad por ahora.',
    },
    station: {
      location: 'Estación Calle de Muestra',
      description: 'Cuatro agentes hablando con personas cerca de las máquinas de boletos.',
    },
    park: {
      location: 'Parque Ficticio',
      description:
        'Una camioneta sin identificación junto al área de juegos. Se fue después de unos diez minutos.',
    },
  },
  time: {
    justNow: 'Ahora mismo',
    minutesAgo: (count) => `Hace ${count} min`,
    hoursAgo: (count) => `Hace ${count} h`,
    daysAgo: (count) => (count === 1 ? 'Hace 1 día' : `Hace ${count} días`),
    expired: 'vencido',
    minutesLeft: (count) => `quedan ${count} min`,
    hoursLeft: (count) => `quedan ${count} h`,
  },
  map: {
    label: 'Mapa',
    open: 'Abrir el mapa',
    close: 'Cerrar el mapa',
    loading: 'Cargando el mapa…',
    privacy: 'El mapa viene de OpenStreetMap, que puede ver tu dirección IP y la zona que consultes.',
    pinAtCenter: 'Poner el marcador en el centro del mapa',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    closePopup: 'Cerrar',
    contributors: '(colaboradores)',
  },
  report: {
    title: 'Reportar un avistamiento',
    location: 'Lugar',
    pin: 'Marcador en el mapa (opcional)',
    choosePin: 'Elegir en el mapa',
    pinLabel: 'Tu marcador',
    pinSet: (latitude, longitude) =>
      `Marcador en ${latitude}, ${longitude}, redondeado a unos 100 metros.`,
    removePin: 'Quitar el marcador',
    description: '¿Qué viste?',
    photo: 'Foto (opcional)',
    photoHint: 'JPG, PNG o WebP, hasta 10 MB. Se eliminan los datos de ubicación de la foto.',
    photoPreparing: 'Preparando la foto…',
    photoAlt: 'La foto que elegiste',
    removePhoto: 'Quitar la foto',
    submit: 'Enviar reporte',
    sending: 'Enviando…',
  },
  fieldErrors: {
    location: {
      missing: 'Escribe un lugar.',
      'too-long': 'El lugar puede tener hasta 120 caracteres.',
    },
    description: {
      missing: 'Describe lo que viste.',
      'too-long': 'La descripción puede tener hasta 500 caracteres.',
    },
  },
  photoErrors: {
    type: 'Elige una foto JPG, PNG o WebP.',
    size: 'Elige una foto de menos de 10 MB.',
    unreadable: 'No pudimos leer esa foto. Prueba con otra.',
  },
  submitErrors: {
    limit: 'Se han enviado demasiados reportes hace poco. Inténtalo de nuevo en una hora.',
    invalid: 'El servidor no pudo aceptar este reporte. Revísalo e inténtalo de nuevo.',
    connection: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    failed: 'No pudimos guardar tu reporte. Inténtalo de nuevo.',
  },
  moderate: {
    title: 'Moderar reportes',
    noServer: 'La moderación necesita un servidor y esta demostración no está conectada a ninguno.',
    checking: 'Comprobando tu acceso…',
    checkFailed: 'No pudimos comprobar tu acceso.',
    tryAgain: 'Intentar de nuevo',
    notModerator:
      'Esta cuenta no tiene permisos de moderación. Pide acceso a la persona responsable del proyecto.',
    signInIntro: 'Inicia sesión con la cuenta que te dio la persona responsable del proyecto.',
    email: 'Correo electrónico',
    password: 'Contraseña',
    signIn: 'Iniciar sesión',
    signingIn: 'Iniciando sesión…',
    signOut: 'Cerrar sesión',
    show: 'Mostrar reportes',
    tabs: {
      pending: { label: 'Pendientes', empty: 'No hay nada que revisar.' },
      approved: { label: 'Publicados', empty: 'No hay nada publicado en este momento.' },
      rejected: { label: 'Rechazados', empty: 'No hay reportes rechazados.' },
    },
    loadFailed: 'No pudimos cargar los reportes. Intenta actualizar.',
    saveFailed: 'No se guardó la decisión. Inténtalo de nuevo.',
    done: {
      approved: (location) => `Publicado: ${location}`,
      rejected: (location) => `Rechazado: ${location}`,
      conflict: (location) => `Otra persona ya lo cambió: ${location}`,
    },
    photoMissing:
      'La foto de este reporte no se cargó, así que todavía no se puede aprobar. Intenta actualizar.',
    checkPin: 'Comprobar el marcador',
    approve: 'Aprobar',
    reject: 'Rechazar',
    takeDown: 'Retirar',
  },
  signInErrors: {
    credentials: 'El correo o la contraseña no son correctos.',
    attempts: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
    failed: 'No pudimos iniciar tu sesión. Revisa tu conexión e inténtalo de nuevo.',
  },
};
