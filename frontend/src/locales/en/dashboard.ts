/** Messages for the dashboard feature (English defines the schema). */
const dashboard = {
  welcome: 'Welcome back, {name}',
  subtitle: "Here's what's happening in your workspace.",
  updatedAt: 'Updated {time}',
  stats: {
    totalUsers: {
      title: 'Total users',
      hint: 'All registered accounts',
    },
    newThisWeek: {
      title: 'New this week',
      vsLastWeek: 'vs last week',
      noComparison: 'No signups last week to compare with',
    },
    staff: {
      title: 'Staff',
      hint: 'Admins: {admins} · Managers: {managers}',
    },
    // {days} is the locale-formatted length of the signups window.
    recentSignups: {
      title: 'Signups ({days} days)',
      hint: 'Daily average: {average}',
    },
  },
  delta: {
    // Screen-reader sentences; {value} is the formatted percentage, {context} e.g. "vs last week".
    up: 'Up {value} {context}',
    down: 'Down {value} {context}',
    flat: 'No change {context}',
  },
  charts: {
    signups: {
      title: 'Signups',
      description: 'New accounts per day over the last {days} days',
      series: 'Signups',
      date: 'Date',
      count: 'Signups',
    },
    roles: {
      title: 'Users by role',
      description: 'How accounts are split across roles',
      total: 'Total',
      role: 'Role',
      count: 'Users',
    },
  },
  comingSoon: {
    title: 'Coming soon',
    description: 'This section is being built in the next wave.',
  },
}

export default dashboard
