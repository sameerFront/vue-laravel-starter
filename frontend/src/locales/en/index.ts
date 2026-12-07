/**
 * English messages. This object defines the message schema: every other locale
 * is typed against it, so a missing or extra key fails `vue-tsc`.
 *
 * Shared strings live here; each feature keeps its own module (./auth.ts ...)
 * so features developed in parallel don't edit the same file.
 */
import activity from './activity'
import auth from './auth'
import dashboard from './dashboard'
import dataTable from './dataTable'
import password from './password'
import profile from './profile'
import users from './users'
import verification from './verification'

const en = {
  auth,
  password,
  verification,
  dashboard,
  users,
  activity,
  profile,
  dataTable,
  form: {
    // Shown when a request fails for a reason other than validation.
    unexpectedError: 'Something went wrong. Please try again.',
    networkError: "Can't reach the server. Check your connection and try again.",
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    // Under new-password fields; {min} is the locale-formatted minimum length.
    passwordHint: 'At least {min} characters.',
  },
  app: {
    name: 'Vue + Laravel Starter',
    tagline: 'Foundation is up. Features land wave by wave.',
  },
  theme: {
    label: 'Theme: {mode}',
    // Accessible label of the icon-only toggle.
    toggle: 'Change theme (current: {mode})',
    mode: {
      light: 'light',
      dark: 'dark',
      system: 'system',
    },
  },
  locale: {
    // Screen-reader prefix of the switcher, read before the other language's name.
    label: 'Switch language to',
    // Name of the *other* language, shown on the switcher button.
    switchTo: 'العربية',
  },
  roles: {
    admin: 'Admin',
    manager: 'Manager',
    user: 'User',
  },
  common: {
    cancel: 'Cancel',
    retry: 'Try again',
    loading: 'Loading…',
    loadError: "Couldn't load this data.",
  },
  nav: {
    label: 'Main navigation',
    dashboard: 'Dashboard',
    users: 'Users',
    activity: 'Activity',
    profile: 'Profile',
  },
  layout: {
    toggleSidebar: 'Toggle sidebar',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    menuTitle: 'Navigation',
    skipToContent: 'Skip to main content',
  },
  userMenu: {
    label: 'Account menu',
    profile: 'Profile',
    logout: 'Log out',
    guest: 'Guest',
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
  errors: {
    forbidden: {
      title: 'Access denied',
      description: "You don't have permission to view this page.",
    },
    notFound: {
      title: 'Page not found',
      description: "The page you're looking for doesn't exist or was moved.",
    },
    backHome: 'Back to home',
  },
}

export type MessageSchema = typeof en

export default en
