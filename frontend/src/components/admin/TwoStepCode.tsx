import { useState, type FormEvent } from 'react'
import { verifyTwoStep } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import Button from '../ui/Button'

/** "Enter the code from your authenticator app" (or a backup code). Unlocks admin for 8 hours. */
export default function TwoStepCode({ onUnlocked }: { onUnlocked: () => Promise<void> | void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setChecking(true)
    try {
      await verifyTwoStep(code)
      await onUnlocked()
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed.fieldErrors.code ?? parsed.message)
      setCode('')
      setChecking(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-sm flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6">
      <div>
        <h1 className="text-xl font-semibold">🔐 Admin</h1>
        <p className="mt-1 text-sm text-gray-500">
          Enter the 6-digit code from your authenticator app. You'll stay unlocked here for 8 hours.
        </p>
      </div>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <label htmlFor="two-step-code" className="text-sm font-medium text-gray-700">
          Code
        </label>
        <input
          id="two-step-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={12}
          placeholder="123 456"
          aria-invalid={error ? true : undefined}
          className="rounded-lg border border-gray-300 px-3 py-2 text-center font-mono text-2xl tracking-[0.3em] text-gray-900 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/20"
        />
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" loading={checking} disabled={code.trim().length < 6}>
          Unlock
        </Button>
        <p className="text-xs text-gray-500">Lost your phone? Type one of your backup codes (like ABCDE-FGHJK) instead.</p>
      </form>
    </section>
  )
}
