/** Messages for the users feature (English defines the schema). */
const users = {
  title: 'Users',
  // Plural: zero | one | many. `count` is the locale-formatted number.
  count: 'No users yet | {count} user | {count} users',
  caption: 'List of users',
  columns: {
    user: 'User',
    name: 'Name',
    email: 'Email',
    roles: 'Roles',
    verified: 'Status',
    joined: 'Joined',
  },
  search: {
    label: 'Search users',
    placeholder: 'Search by name or email…',
    clear: 'Clear search',
  },
  filters: {
    role: 'Filter by role',
    allRoles: 'All roles',
    verified: 'Filter by email status',
    allStatuses: 'All statuses',
    reset: 'Reset filters',
  },
  status: {
    verified: 'Verified',
    unverified: 'Unverified',
  },
  noRoles: 'No role',
  empty: {
    title: 'No users yet',
    description: 'Users appear here once they sign up.',
  },
  filteredEmpty: {
    title: 'No users match your filters',
    description: 'Try a different search term or reset the filters.',
  },
  // Generic data-table strings (DataTable / DataTablePagination). Move to a
  // shared locale module when the table is extracted into the UI kit.
  dataTable: {
    pagination: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    previousPage: 'Go to previous page',
    nextPage: 'Go to next page',
    pageOf: 'Page {page} of {pages}',
    range: '{from}–{to} of {total}',
    rowsPerPage: 'Rows per page',
  },
}

export default users
