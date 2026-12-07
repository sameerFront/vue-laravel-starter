/** Messages for the auth feature (English defines the schema). */
const auth = {
  fields: {
    name: 'Full name',
    email: 'Email',
    password: 'Password',
    passwordConfirmation: 'Confirm password',
  },
  login: {
    title: 'Welcome back',
    description: 'Sign in to your account to continue.',
    forgotPassword: 'Forgot password?',
    remember: 'Remember me',
    submit: 'Sign in',
    submitting: 'Signing in…',
    noAccount: "Don't have an account?",
    registerLink: 'Create one',
    welcome: 'Welcome back, {name}!',
  },
  register: {
    title: 'Create an account',
    description: 'Enter your details to get started.',
    passwordHint: 'At least 8 characters.',
    submit: 'Create account',
    submitting: 'Creating account…',
    hasAccount: 'Already have an account?',
    loginLink: 'Sign in',
    success: 'Account created. Check your inbox to verify your email.',
  },
  demo: {
    title: 'Demo accounts',
    description: 'Fill in the form with a seeded account.',
    fill: 'Fill in the {role} demo account',
    roles: {
      admin: 'Admin',
      manager: 'Manager',
      user: 'User',
    },
  },
}

export default auth
