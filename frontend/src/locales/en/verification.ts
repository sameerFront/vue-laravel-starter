/** Messages for the email verification feature (English defines the schema). */
const verification = {
  resend: 'Resend email',
  // Shown on the disabled resend button while the cooldown runs.
  resendIn: 'Resend in {seconds}s',
  resent: 'A new verification link is on its way.',
  alreadyVerified: 'Your email is already verified.',
  notice: {
    title: 'Verify your email',
    description: 'We sent a verification link to {email}. Open it to activate your account.',
    hint: "Can't find it? Check your spam folder, or send yourself a new link.",
    logout: 'Use another account',
  },
  confirm: {
    title: 'Verifying your email',
    loading: 'Confirming your email address…',
    success: 'Your email is verified. Welcome aboard!',
    invalidTitle: 'This link is invalid or has expired',
    invalidDescription:
      'Verification links expire after a while and only work for the account that asked for them. Send yourself a new one.',
    retry: 'Try again',
    backHome: 'Back to home',
  },
}

export default verification
