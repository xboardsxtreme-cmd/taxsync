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
      title: 'Sales tax lives in its own bank account—not mixed with operations.',
      body:
        'TaxSync reads your POS and delivery platforms so you know what you owe. You keep tax money in a dedicated tax bank account at your institution. Prepayments follow a clear monthly cadence (we align them with the 24th), funded from that same tax account, and we prepare your quarterly CDTFA reporting package. CDTFA is paid from that tax account, so you are not paying sales tax out of your everyday operating balance.',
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
    footer:
      'TaxSync does not hold your funds—amounts move from your designated tax bank account when you pay CDTFA. Not tax or legal advice.',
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
      title: 'El sales tax vive en su propia cuenta bancaria—no mezclado con operaciones.',
      body:
        'TaxSync lee tu POS y plataformas de delivery para que sepas cuánto debes. Mantienes el dinero de impuestos en una cuenta bancaria dedicada al tax en tu banco. Los prepagos siguen un calendario mensual claro (los alineamos con el día 24), saliendo de esa misma cuenta de impuestos, y preparamos tu paquete de reporte trimestral al CDTFA. El CDTFA se paga desde esa cuenta de tax, no desde el flujo operativo del día a día.',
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
    footer:
      'TaxSync no custodia tus fondos: los montos salen de tu cuenta bancaria designada para impuestos cuando pagas al CDTFA. No es asesoría fiscal ni legal.',
  },
};
