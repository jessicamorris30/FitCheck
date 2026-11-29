import type { SVGProps } from 'react'

/*
 * The app's icons (Phase 9), drawn to match the mockups: solid shapes and rounded strokes.
 * They use currentColor, so they take the text colour (charcoal by default; see index.css).
 * Decorative by default (aria-hidden): the button or link around them carries the label.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 24, children, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
      {children}
    </svg>
  )
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" {...stroke} strokeWidth={2} />
    <path d="M15.5 15.5 20.5 20.5" {...stroke} strokeWidth={2} />
  </Svg>
)

export const FilterIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 4h18l-7 8.2V19l-4 2v-8.8L3 4Z" fill="currentColor" strokeLinejoin="round" />
  </Svg>
)

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4.5v15M4.5 12h15" {...stroke} strokeWidth={3} />
  </Svg>
)

export const UserIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="7.5" r="4.5" fill="currentColor" />
    <path d="M3 21c0-4.4 4-7.5 9-7.5s9 3.1 9 7.5v1H3v-1Z" fill="currentColor" />
  </Svg>
)

export const ChevronUpIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 15 7-7 7 7" {...stroke} strokeWidth={3} />
  </Svg>
)

export const ChevronLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m15 5-7 7 7 7" {...stroke} strokeWidth={3} />
  </Svg>
)

export const ChevronRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9 5 7 7-7 7" {...stroke} strokeWidth={3} />
  </Svg>
)

export const CameraIcon = (p: IconProps) => (
  <Svg {...p}>
    <path
      d="M8.5 4.5h7l1.5 2.5h3a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l1.5-2.5Z"
      fill="currentColor"
    />
    <circle cx="12" cy="13.2" r="4.2" fill="var(--color-white)" />
    <circle cx="12" cy="13.2" r="2.2" fill="currentColor" />
  </Svg>
)

export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" {...stroke} strokeWidth={3} />
  </Svg>
)

/** The four-point sparkle on the Ask AI button. */
export const SparkleIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2c.6 5.2 2.8 7.4 8 8-5.2.6-7.4 2.8-8 8-.6-5.2-2.8-7.4-8-8 5.2-.6 7.4-2.8 8-8Z" fill="currentColor" />
  </Svg>
)

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" {...stroke} />
  </Svg>
)
