import { api } from './client'

// Admin endpoints under /api/admin (docs/API.md, Phase 8). The server checks admin + 2-step on every
// request; the browser sends the "code entered" pass cookie automatically (HttpOnly, /api/admin only).

// ---- 2-step login ----

export interface TwoStepStatus {
  enabled: boolean
  /** This browser entered a code recently: admin pages are open. */
  unlocked: boolean
  recoveryCodesLeft: number
}

export interface TwoStepSetup {
  /** Base32 secret, for typing into the app by hand. */
  secret: string
  /** What the QR code contains. */
  otpauthUri: string
}

export async function getTwoStepStatus(): Promise<TwoStepStatus> {
  const { data } = await api.get<TwoStepStatus>('/admin/2fa/status')
  return data
}

export async function startTwoStepSetup(): Promise<TwoStepSetup> {
  const { data } = await api.post<TwoStepSetup>('/admin/2fa/setup')
  return data
}

/** Switches 2-step on with a working code; returns the backup codes (shown once). */
export async function enableTwoStep(code: string): Promise<string[]> {
  const { data } = await api.post<{ recoveryCodes: string[] }>('/admin/2fa/enable', { code })
  return data.recoveryCodes
}

/** A code from the app, or a backup code: unlocks this browser for 8 hours. */
export async function verifyTwoStep(code: string): Promise<void> {
  await api.post('/admin/2fa/verify', { code })
}

export async function disableTwoStep(password: string, code: string): Promise<void> {
  await api.post('/admin/2fa/disable', { password, code })
}

export async function renewBackupCodes(code: string): Promise<string[]> {
  const { data } = await api.post<{ recoveryCodes: string[] }>('/admin/2fa/recovery-codes', { code })
  return data.recoveryCodes
}

/** The server's answers when the admin pages need the code (first time / again). */
export const NEEDS_SETUP = 'Set up two-step verification to use the admin pages.'
export const NEEDS_CODE = 'Enter the code from your authenticator app to use the admin pages.'

// ---- users ----

export interface AdminUser {
  id: string
  email: string
  username: string | null
  firstName: string | null
  lastName: string | null
  emailVerified: boolean
  profileComplete: boolean
  admin: boolean
  twoStepEnabled: boolean
  frozen: boolean
  frozenAt: string | null
  frozenReason: string | null
  theme: string | null
  createdAt: string
  lastLoginAt: string | null
  lastActiveAt: string | null
  clothingItems: number
  outfits: number
  plannedOutfits: number
  stylePhotos: number
  aiRequestsToday: number
  aiRequestsTotal: number
}

export interface AuditEntry {
  id: string
  adminEmail: string
  action: string
  targetEmail: string | null
  details: string | null
  createdAt: string
}

export interface AdminUserDetail {
  user: AdminUser
  activeSessions: number
  history: AuditEntry[]
}

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type UserFilter = 'all' | 'frozen' | 'unconfirmed'
export type UserSort = 'newest' | 'oldest' | 'active' | 'email'

export async function listUsers(params: {
  q?: string
  filter: UserFilter
  sort: UserSort
  page: number
  size?: number
}): Promise<Page<AdminUser>> {
  const { data } = await api.get<Page<AdminUser>>('/admin/users', { params: { size: 25, ...params } })
  return data
}

export async function getUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.get<AdminUserDetail>(`/admin/users/${id}`)
  return data
}

export async function freezeUser(id: string, reason: string, password: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/admin/users/${id}/freeze`, { reason, password })
  return data
}

export async function unfreezeUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/admin/users/${id}/unfreeze`)
  return data
}

export async function forcePasswordReset(id: string, password: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/admin/users/${id}/force-password-reset`, { password })
  return data
}

export async function signOutUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/admin/users/${id}/sign-out`)
  return data
}

export async function resendConfirmation(id: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/admin/users/${id}/resend-confirmation`)
  return data
}

// ---- dashboard & audit log (8.5) ----

export interface AiDay {
  /** UTC day, "YYYY-MM-DD". */
  date: string
  suggestions: number
  styleNotes: number
  inputTokens: number
  outputTokens: number
  /** Estimated US dollars. */
  costUsd: number
}

export interface Dashboard {
  users: {
    total: number
    confirmed: number
    unconfirmed: number
    frozen: number
    newLast7Days: number
    newLast30Days: number
    activeLast24Hours: number
    activeLast7Days: number
    activeLast30Days: number
  }
  content: { clothingItems: number; outfits: number; plannedOutfits: number; stylePhotos: number; usersWithStyle: number }
  ai: {
    model: string
    configured: boolean
    requestsToday: number
    costToday: number
    requestsLast30Days: number
    styleNotesLast30Days: number
    costLast30Days: number
    costAllTime: number
  }
  /** The last 30 UTC days, oldest first, zeros included. */
  aiByDay: AiDay[]
  topAiUsers: { userId: string | null; email: string | null; username: string | null; calls: number; costUsd: number }[]
  system: { startedAt: string; databaseSizeBytes: number; javaVersion: string }
}

export async function getDashboard(): Promise<Dashboard> {
  const { data } = await api.get<Dashboard>('/admin/dashboard')
  return data
}

export async function getAuditLog(page: number): Promise<Page<AuditEntry>> {
  const { data } = await api.get<Page<AuditEntry>>('/admin/audit', { params: { page, size: 50 } })
  return data
}

export async function deleteUser(id: string, password: string): Promise<void> {
  await api.delete(`/admin/users/${id}`, { data: { password } })
}
