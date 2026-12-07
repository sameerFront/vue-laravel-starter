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
  actions: {
    column: 'Actions',
    // Accessible label of the icon-only row menu button.
    menu: 'Actions for {name}',
    add: 'Add user',
    edit: 'Edit',
    delete: 'Delete',
  },
  form: {
    createTitle: 'Add user',
    createDescription: "Create an account for someone. They won't need to verify their email.",
    editTitle: 'Edit user',
    editDescription: 'Update the details and role of {name}.',
    name: 'Full name',
    email: 'Email',
    role: 'Role',
    password: 'Password',
    passwordConfirmation: 'Confirm password',
    passwordHint: 'At least 8 characters.',
    keepPassword: 'Leave blank to keep the current password.',
    cancel: 'Cancel',
    create: 'Create user',
    creating: 'Creating…',
    save: 'Save changes',
    saving: 'Saving…',
    created: '{name} was added.',
    updated: 'Changes to {name} were saved.',
  },
  delete: {
    title: 'Delete user',
    description: 'Delete {name}? They will no longer be able to sign in.',
    cancel: 'Cancel',
    confirm: 'Delete user',
    deleting: 'Deleting…',
    deleted: '{name} was deleted.',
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
