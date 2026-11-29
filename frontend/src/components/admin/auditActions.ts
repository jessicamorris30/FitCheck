/** Friendly names for admin audit-log actions (the server's codes, see AdminAudit). */
export const ACTIONS: Record<string, string> = {
  FREEZE: 'Suspended',
  UNFREEZE: 'Unsuspended',
  FORCE_PASSWORD_RESET: 'Password reset forced',
  SIGN_OUT_EVERYWHERE: 'Signed out everywhere',
  RESEND_CONFIRMATION: 'Confirmation email resent',
  DELETE_ACCOUNT: 'Account deleted',
  '2FA_ENABLED': '2-step login turned on',
  '2FA_DISABLED': '2-step login turned off',
  '2FA_BACKUP_CODE_USED': 'Backup code used',
  '2FA_BACKUP_CODES_RENEWED': 'New backup codes made',
}
