import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Shows "Please wait…" and disables the button, so a form can't be submitted twice. */
  loading?: boolean
  /**
   * - `primary` (default): the dark button used across the app today.
   * - `brand` (Phase 9): the gradient pill from the mockups (Ask AI, Next): large bold white label.
   * - `outline`: a quiet rounded outline, for second choices next to a brand button.
   */
  variant?: 'primary' | 'brand' | 'outline'
}

const variants = {
  primary: 'rounded-lg bg-gray-900 px-4 py-2 font-medium text-white hover:bg-gray-700',
  brand: 'bg-brand-strong rounded-full px-7 py-2.5 text-lg font-bold shadow-sm hover:brightness-105 hover:shadow-md',
  outline: 'rounded-full border border-gray-300 px-6 py-2.5 text-lg font-medium text-gray-900 hover:bg-gray-50',
}

/** The app's button. */
export default function Button({ loading = false, variant = 'primary', disabled, children, className = '', ...props }: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? 'Please wait…' : children}
    </button>
  )
}
