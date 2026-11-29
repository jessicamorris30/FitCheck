import QRCode from 'qrcode'
import { useEffect, useState, type FormEvent } from 'react'
import { enableTwoStep, startTwoStepSetup, type TwoStepSetup as Setup } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import Button from '../ui/Button'
import BackupCodes from './BackupCodes'

/**
 * One setup request at a time, shared: React (in development) starts this screen twice in quick
 * succession, and two parallel requests could each get a different secret.
 */
let setupInFlight: Promise<Setup> | null = null
function startSetupOnce(): Promise<Setup> {
  setupInFlight ??= startTwoStepSetup().finally(() => {
    setupInFlight = null
  })
  return setupInFlight
}

/**
 * First-time 2-step setup for admin: scan the QR code with an authenticator app, type the code it
 * shows (that switches 2-step on), then save the backup codes. The QR code is drawn here in the
 * browser, so the secret isn't sent to any other website.
 */
export default function TwoStepSetup({ onDone }: { onDone: () => Promise<void> | void }) {
  const [setup, setSetup] = useState<Setup | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enabling, setEnabling] = useState(false)
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null)

  useEffect(() => {
    let cancelled = false
    startSetupOnce()
      .then(async (s) => {
        if (cancelled) return
        setSetup(s)
        // White background and dark squares in both themes: scanners need the contrast.
        setQr(await QRCode.toDataURL(s.otpauthUri, { width: 220, margin: 2, color: { dark: '#000000', light: '#ffffff' } }))
      })
      .catch((err) => !cancelled && setError(parseApiError(err).message))
    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setEnabling(true)
    try {
      setBackupCodes(await enableTwoStep(code))
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed.fieldErrors.code ?? parsed.message)
      setCode('')
    } finally {
      setEnabling(false)
    }
  }

  return (
    <section className="mx-auto flex max-w-lg flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-6">
      {backupCodes ? (
        <BackupCodes codes={backupCodes} onDone={() => onDone()} />
      ) : (
        <>
          <div>
            <h1 className="text-xl font-semibold">🔐 Set up 2-step login</h1>
            <p className="mt-1 text-sm text-gray-500">
              The admin pages need a code from an authenticator app on your phone (Google Authenticator, Microsoft
              Authenticator, 1Password...), so your password alone can't open them.
            </p>
          </div>

          <ol className="flex flex-col gap-4 text-sm">
            <li>
              <p className="font-medium">1. Scan this QR code with your authenticator app</p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {qr ? (
                  <img src={qr} alt="QR code for your authenticator app" width={220} height={220} className="rounded-lg" />
                ) : (
                  <div className="h-[220px] w-[220px] animate-pulse rounded-lg bg-gray-100" />
                )}
                {setup && (
                  <div className="text-xs text-gray-500">
                    Can't scan it? Add a key by hand:
                    <code className="mt-1 block font-mono text-sm break-all text-gray-900 select-all">
                      {setup.secret.match(/.{1,4}/g)?.join(' ')}
                    </code>
                  </div>
                )}
              </div>
            </li>
            <li>
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2">
                <label htmlFor="setup-code" className="font-medium">
                  2. Type the 6-digit code the app shows
                </label>
                <div className="flex gap-2">
                  <input
                    id="setup-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={7}
                    placeholder="123456"
                    className="w-40 rounded-lg border border-gray-300 px-3 py-2 text-center font-mono text-xl tracking-[0.25em] text-gray-900 outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/20"
                  />
                  <Button type="submit" loading={enabling} disabled={!setup || code.trim().length < 6}>
                    Turn on
                  </Button>
                </div>
              </form>
            </li>
          </ol>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  )
}
