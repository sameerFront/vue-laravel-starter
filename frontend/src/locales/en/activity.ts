/** Messages for the activity feature (English defines the schema). */
const activity = {
  title: 'Activity log',
  subtitle: 'Sign-ins and account changes across the app, newest first.',
  listLabel: 'Activity entries',
  filter: {
    label: 'Event',
    all: 'All events',
    clear: 'Show all events',
  },
  // Short labels, used in the filter and on each entry's badge.
  events: {
    created: 'Created',
    updated: 'Updated',
    deleted: 'Deleted',
    restored: 'Restored',
    login: 'Sign-in',
    logout: 'Sign-out',
    login_failed: 'Failed sign-in',
    other: 'Other',
  },
  // One sentence per event; {causer}, {subject} and {email} are interpolated.
  sentence: {
    created: '{causer} created {subject}',
    updated: '{causer} updated {subject}',
    deleted: '{causer} deleted {subject}',
    restored: '{causer} restored {subject}',
    login: '{causer} signed in',
    logout: '{causer} signed out',
    login_failed: 'Failed sign-in for {email}',
    login_failedNoEmail: 'Failed sign-in attempt',
    // Unknown events fall back to the backend's description.
    other: '{causer}: {description}',
  },
  // Shown in place of the causer when an entry has none.
  causer: {
    system: 'System',
    unknown: 'Unknown user',
  },
  subject: {
    User: 'User #{id}',
    other: '{type} #{id}',
  },
  ip: 'IP {ip}',
  changes: {
    show: 'Show changes ({count})',
    hide: 'Hide changes',
    // Screen-reader prefixes for the old and new value of a field.
    before: 'Before:',
    after: 'After:',
    empty: 'empty',
  },
  fields: {
    name: 'Name',
    email: 'Email',
    email_verified_at: 'Email verified',
  },
  empty: {
    title: 'No activity yet',
    description: 'Sign-ins and account changes will show up here.',
    filteredTitle: 'Nothing matches this filter',
    filteredDescription: 'No “{event}” events were recorded.',
  },
  pagination: {
    label: 'Activity pages',
    previous: 'Previous',
    next: 'Next',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    status: 'Page {page} of {total}',
  },
}

export default activity
