import { Link, useLocation } from 'react-router-dom'
import Logo from '../ui/Logo'
import ProfileMenu from './ProfileMenu'

/** The section a path belongs to, shown in the middle of the top bar. */
const SECTIONS: [prefix: string, title: string][] = [
  ['/wardrobe', 'Wardrobe'],
  ['/outfits', 'Outfits'],
  ['/plan', 'Plan'],
  ['/calendar', 'Calendar'],
  ['/account', 'Account'],
  ['/admin', 'Admin'],
  ['/dev', 'Style guide'],
]

function sectionTitle(pathname: string): string {
  return SECTIONS.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix + '/'))?.[1] ?? ''
}

/**
 * The top bar from the mockups. Home: the logo in the middle. Every other page: the logo on the
 * left (a link Home), the section's name in the middle. The profile icon is always on the right.
 * (The section name is a label, not the page's heading: each page keeps its own <h1>.)
 */
export default function TopBar({ home }: { home: boolean }) {
  const { pathname } = useLocation()
  return (
    <header className="sticky top-0 z-30 border-b border-gray-300 bg-white">
      <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-20 sm:px-5 lg:h-24">
        <div className="justify-self-start">
          {!home && (
            <Link to="/" aria-label="FitCheck home" className="block rounded-lg">
              <Logo className="h-10 sm:h-12 lg:h-14" />
            </Link>
          )}
        </div>
        <div className="justify-self-center">
          {home ? (
            <Logo className="h-12 sm:h-14 lg:h-16" />
          ) : (
            <p className="truncate text-2xl font-bold sm:text-3xl lg:text-4xl" aria-hidden="true">
              {sectionTitle(pathname)}
            </p>
          )}
        </div>
        <div className="justify-self-end">
          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}
