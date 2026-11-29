import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { parseApiError } from '../../api/errors'

export interface ConfirmAction {
  title: string
  /** What will happen, in plain words. */
  description: string
  confirmLabel: string
  danger?: boolean
  /** Ask for the admin's own password (freeze, force reset, delete). */
  needsPassword?: boolean
  /** Ask for a reason (freeze); kept in the admin log, never emailed. */
  needsReason?: boolean
  run: (input: { password: string; reason: string }) => Promise<void>
}

/** "Are you sure?" for an admin action, with the password / reason fields it needs. */
export default function ConfirmActionDialog({ action, onClose }: { action: ConfirmAction; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [password, setPassword] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setBusy(true)
    try {
      await action.run({ password, reason })
      onClose()
    } catch (err) {
      const parsed = parseApiError(err)
      setFieldErrors(parsed.fieldErrors)
      if (Object.keys(parsed.fieldErrors).length === 0) setError(parsed.message)
      setBusy(false)
    }
  }

  function handleBackdrop(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === dialogRef.current && !busy) onClose()
  }

  const ready = (!action.needsPassword || password.length > 0) && (!action.needsReason || reason.trim().length > 0)

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={handleBackdrop}
      aria-labelledby="confirm-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 p-6">
        <h2 id="confirm-title" className={`text-lg font-semibold ${action.danger ? 'text-red-700' : ''}`}>
          {action.title}
        </h2>
        <p className="text-sm text-gray-600">{action.description}</p>

        {action.needsReason && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-gray-700">Reason (kept in the admin log, not sent to them)</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={2}
              autoFocus
              className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
            />
            {fieldErrors.reason && <span className="text-red-700">{fieldErrors.reason}</span>}
          </label>
        )}
        {action.needsPassword && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-gray-700">Your password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus={!action.needsReason}
              className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
            />
            {fieldErrors.password && <span className="text-red-700">{fieldErrors.password}</span>}
          </label>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready || busy}
            className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-40 ${
              action.danger ? 'bg-red-600 text-snow hover:bg-red-700 dark:hover:bg-red-400' : 'bg-gray-900 text-white hover:bg-gray-700'
            }`}
          >
            {busy ? 'Working…' : action.confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
