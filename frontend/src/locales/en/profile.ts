/** Messages for the profile feature (English defines the schema). */
const profile = {
  description: 'Manage your personal details, profile picture and password.',
  info: {
    title: 'Profile information',
    description: 'Update your name and email address.',
    name: 'Full name',
    email: 'Email',
    roles: 'Roles',
    memberSince: 'Member since {date}',
    // Shown under the email field once it differs from the saved address.
    emailChangeNote:
      "We'll send a verification link to the new address. You'll need to verify it before continuing.",
    save: 'Save changes',
    saving: 'Saving…',
    saved: 'Your profile has been updated.',
    verifyNewEmail: 'Profile updated. Check {email} for a link to verify your new address.',
  },
  avatar: {
    title: 'Profile picture',
    description: 'JPG, PNG or WebP, up to {size}.',
    current: 'Your profile picture',
    preview: 'Preview of your new profile picture',
    previewHint: 'This is a preview. Upload it to save, or cancel to keep your current picture.',
    choose: 'Choose image',
    change: 'Change image',
    upload: 'Upload',
    uploading: 'Uploading…',
    cancel: 'Cancel',
    remove: 'Remove',
    removing: 'Removing…',
    uploaded: 'Your profile picture has been updated.',
    removed: 'Your profile picture has been removed.',
    invalidType: 'Choose a JPG, PNG or WebP image.',
    tooLarge: 'The image must be {size} or smaller.',
    confirmTitle: 'Remove your profile picture?',
    confirmDescription:
      'Your initials will be shown instead. You can upload a new picture at any time.',
    confirmRemove: 'Remove picture',
  },
  password: {
    title: 'Change password',
    description: "Use a strong password you don't use anywhere else.",
    current: 'Current password',
    new: 'New password',
    hint: 'At least 8 characters.',
    confirmation: 'Confirm new password',
    save: 'Update password',
    saving: 'Updating…',
    saved: 'Your password has been changed.',
  },
}

export default profile
