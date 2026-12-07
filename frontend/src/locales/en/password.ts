/** Messages for the password feature (English defines the schema). */
const password = {
  email: 'Email',
  backToLogin: 'Back to sign in',
  requestNewLink: 'Request a new link',
  forgot: {
    title: 'Forgot your password?',
    description: "Enter your account's email and we'll send you a link to choose a new password.",
    submit: 'Send reset link',
    sentTitle: 'Check your email',
    sent: "If an account exists for {email}, we've sent a link to reset your password.",
    sentHint: "Didn't get it? Check your spam folder or try again in a few minutes.",
    tryAgain: 'Use a different email',
  },
  reset: {
    title: 'Choose a new password',
    description: "Pick a strong password you don't use anywhere else.",
    password: 'New password',
    confirmation: 'Confirm new password',
    submit: 'Reset password',
    success: 'Your password has been reset. You can now sign in.',
    missingTitle: "This reset link isn't complete",
    missingDescription:
      'Open the link from your password reset email again, or request a new one. Make sure the whole link was copied.',
    invalidTitle: "This reset link can't be used",
    invalidHint: 'Reset links expire after a while and can only be used once.',
  },
}

export default password
