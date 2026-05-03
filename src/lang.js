/** Bilingual copy: use `L[lang]` everywhere UI renders text. */

export const L = {
  en: {
    brand: 'TaxSync',
    tagline: 'California sales tax clarity for restaurants.',
    nav: {
      home: 'Home',
      onboarding: 'Get started',
      admin: 'Admin',
      lang: 'Language',
    },
    home: {
      title: 'Reconcile sales tax without touching your bank.',
      body:
        'TaxSync calculates CDTFA prepayments and quarterly balances from your POS and delivery platforms. You keep funds in your own tax account and pay CDTFA directly.',
      ctaOnboard: 'Start onboarding',
      ctaLogin: 'Restaurant login',
      ctaLoginHint: 'After onboarding, open your unique /restaurant/{id} link and enter your 6-digit PIN.',
    },
    restaurant: {
      pinTitle: 'Enter your 6-digit PIN',
      pinHint: 'Set during onboarding. TaxSync never sees your bank.',
      submit: 'Continue',
      wrongPin: 'Incorrect PIN. Try again.',
      notFound: 'Restaurant not found.',
      loading: 'Loading…',
      dashboard: 'Dashboard',
      signOut: 'Sign out',
    },
    admin: {
      title: 'Admin',
      subtitle: 'All restaurants, alerts, and reports.',
      password: 'Admin password',
      enter: 'Enter',
      signOut: 'Sign out',
      badPassword: 'Incorrect password.',
      loading: 'Loading…',
    },
    onboarding: {
      title: 'Onboarding',
      stub: 'Four-step wizard will be built here next.',
    },
    dashboard: {
      title: 'Dashboard',
      stub: 'Metrics, platform breakdown, and alerts will appear here.',
    },
    rateVerifier: { title: 'Rate verifier', stub: 'Compare platform rates to CDTFA.' },
    reconciler: { title: 'Quarterly reconciler', stub: 'Accumulate / report modes by quarter month.' },
    reportGenerator: { title: 'Reports', stub: 'Prepayment and quarterly PDFs.' },
    weeklyAlert: { title: 'Weekly alerts', stub: 'Monday cron + Resend emails.' },
    footer: 'TaxSync does not move money. Not tax or legal advice.',
  },
  es: {
    brand: 'TaxSync',
    tagline: 'Claridad en sales tax de California para restaurantes.',
    nav: {
      home: 'Inicio',
      onboarding: 'Empezar',
      admin: 'Admin',
      lang: 'Idioma',
    },
    home: {
      title: 'Concilia sales tax sin tocar tu banco.',
      body:
        'TaxSync calcula prepagos CDTFA y el balance trimestral desde tu POS y plataformas de delivery. Tú mantienes los fondos en tu cuenta de impuestos y pagas al CDTFA directamente.',
      ctaOnboard: 'Comenzar registro',
      ctaLogin: 'Acceso restaurante',
      ctaLoginHint: 'Tras el registro, abre tu enlace único /restaurant/{id} e ingresa tu PIN de 6 dígitos.',
    },
    restaurant: {
      pinTitle: 'Ingresa tu PIN de 6 dígitos',
      pinHint: 'Lo definiste en el onboarding. TaxSync no ve tu banco.',
      submit: 'Continuar',
      wrongPin: 'PIN incorrecto. Intenta de nuevo.',
      notFound: 'Restaurante no encontrado.',
      loading: 'Cargando…',
      dashboard: 'Panel',
      signOut: 'Salir',
    },
    admin: {
      title: 'Admin',
      subtitle: 'Todos los restaurantes, alertas e informes.',
      password: 'Contraseña de admin',
      enter: 'Entrar',
      signOut: 'Salir',
      badPassword: 'Contraseña incorrecta.',
      loading: 'Cargando…',
    },
    onboarding: {
      title: 'Onboarding',
      stub: 'El asistente de 4 pasos se construirá aquí a continuación.',
    },
    dashboard: {
      title: 'Panel',
      stub: 'Métricas, desglose por plataforma y alertas aparecerán aquí.',
    },
    rateVerifier: { title: 'Verificador de tasas', stub: 'Compara tasas de plataformas con CDTFA.' },
    reconciler: { title: 'Conciliador trimestral', stub: 'Modos acumular / reportar según el mes del quarter.' },
    reportGenerator: { title: 'Informes', stub: 'PDFs de prepago y trimestral.' },
    weeklyAlert: { title: 'Alertas semanales', stub: 'Cron los lunes + emails Resend.' },
    footer: 'TaxSync no mueve dinero. No es asesoría fiscal ni legal.',
  },
};
