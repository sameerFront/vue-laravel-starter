/**
 * English messages. This object defines the message schema: every other locale
 * is typed against it, so a missing or extra key fails `vue-tsc`.
 */
const en = {
  app: {
    name: 'Vue + Laravel Starter',
    tagline: 'Foundation is up. Features land wave by wave.',
  },
  theme: {
    label: 'Theme: {mode}',
    mode: {
      light: 'light',
      dark: 'dark',
      system: 'system',
    },
  },
  locale: {
    label: 'Language',
    // Name of the *other* language, shown on the switcher button.
    switchTo: 'العربية',
  },
  health: {
    title: 'Backend health',
    checking: 'Checking…',
    error: 'Backend unreachable or unhealthy.',
    api: 'API: {status}',
    database: 'Database: {status}',
    redis: 'Redis: {status}',
    status: {
      ok: 'ok',
      down: 'down',
    },
  },
}

export type MessageSchema = typeof en

export default en
