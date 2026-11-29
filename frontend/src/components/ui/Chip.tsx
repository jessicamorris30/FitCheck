import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The selected chip is filled with the brand gradient (white text). */
  selected?: boolean
}

/** A rounded filter pill ("All", "Tops", an outfit category...). Toggle-style for screen readers. */
export default function Chip({ selected = false, className = '', children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`shrink-0 rounded-full px-4 py-1.5 text-base whitespace-nowrap transition ${
        selected
          ? 'bg-brand-strong font-semibold shadow-sm'
          : 'border border-gray-300 text-gray-900 hover:border-gray-400 hover:bg-gray-50'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

/**
 * A row of chips. Wraps on wide screens; on phones (or when there are many) it scrolls sideways
 * instead of growing tall, like the Plan page in the mockups.
 */
export function ChipRow({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`-mx-1 flex items-start gap-2 overflow-x-auto px-1 pt-0.5 pb-2 [scrollbar-width:thin] ${className}`}
    >
      {children}
    </div>
  )
}
