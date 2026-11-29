import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { disableTwoStep, renewBackupCodes } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import { needsTwoStep, useAdminGate } from '../../components/admin/AdminGate'
import BackupCodes from '../../components/admin/BackupCodes'

/** /admin/security: your 2-step login: backup codes left, new backup codes, turn it off. */
export default function AdminSecurityPage() {
  const { status, relock, refresh } = useAdminGate()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'idle' | 'renew' | 'disable'>('idle')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newCodes, setNewCodes] = useState<string[] | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'renew') {
        setNewCodes(await renewBackupCodes(code))
      } else {
        await disableTwoStep(password, code)
        await refresh() // 2-step is off: the gate shows the setup screen
        navigate('/admin')
      }
      setMode('idle')
      setCode('')
      setPassword('')
    } catch (err) {
      if (needsTwoStep(err)) relock()
      const parsed = parseApiError(err)
      setError(parsed.fieldErrors.code ?? parsed.fieldErrors.password ?? parsed.message)
    } finally {
      setBusy(false)
    }
  }

  if (newCodes) {
    return (
      <section className="max-w-lg rounded-2xl border border-gray-200 p-6">
        <BackupCodes
          codes={newCodes}
          onDone={() => {
            setNewCodes(null)
            refresh()
          }}
        />
      </section>
    )
  }

  return (
    <section className="flex max-w-lg flex-col gap-4 rounded-2xl border border-gray-200 p-6">
      <div>
        <h2 className="text-lg font-semibold">2-step login</h2>
        <p className="text-sm text-gray-500">
          On. You have <strong>{status.recoveryCodesLeft}</strong> unused backup code
          {status.recoveryCodesLeft === 1 ? '' : 's'} left.
          {status.recoveryCodesLeft <= 3 && ' Make new ones soon.'}
        </p>
      </div>

      {mode === 'idle' ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('renew')}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
          >
            Make new backup codes
          </button>
          <button
            type="button"
            onClick={() => setMode('disable')}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Turn off 2-step login
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <p className="text-sm text-gray-600">
            {mode === 'renew'
              ? 'Your old backup codes will stop working. Enter a current code from your app to continue.'
              : "For a new phone: turn it off here, then set it up again on the new phone. You'll need your password and a current code."}
          </p>
          {mode === 'disable' && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-gray-700">Your password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
              />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-gray-700">Code from your app (or a backup code)</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="w-48 rounded-lg border border-gray-300 px-3 py-2 font-mono tracking-widest text-gray-900 outline-none focus:border-gray-900"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || code.trim().length < 6 || (mode === 'disable' && !password)}
              className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-40 ${
                mode === 'disable' ? 'bg-red-600 text-snow hover:bg-red-700' : 'bg-gray-900 text-white hover:bg-gray-700'
              }`}
            >
              {busy ? 'Working…' : mode === 'renew' ? 'Make new codes' : 'Turn off'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('idle')
                setError(null)
              }}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
