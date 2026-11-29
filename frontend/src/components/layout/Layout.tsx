import { Outlet, useLocation } from 'react-router-dom'
import { AddItemProvider } from '../../context/AddItemContext'
import BottomNav from './BottomNav'
import TopBar from './TopBar'
import VerifyEmailBanner from './VerifyEmailBanner'

/**
 * App shell for signed-in pages (Phase 9): top bar, the page, and the bottom bar (always shown on
 * Home, folded behind a ^ tab everywhere else). The Add Item popup is available on every page.
 * --bar-h is the bottom bar's height, shared with BottomNav so the page leaves room for it.
 */
export default function Layout() {
  const home = useLocation().pathname === '/'
  return (
    <AddItemProvider>
      <div className="flex min-h-dvh flex-col bg-white text-gray-900 [--bar-h:4.5rem] sm:[--bar-h:5.5rem] lg:[--bar-h:7.5rem]">
        {/* Invisible until focused: keyboard users press Tab once and can jump past the top bar. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-gray-900 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <TopBar home={home} />
        <VerifyEmailBanner />
        {/* Bottom padding: room for the bar (Home) or its ^ tab (other pages), so nothing hides under them. */}
        <main
          id="main"
          tabIndex={-1}
          className={`mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 outline-none ${
            home ? 'pb-[calc(var(--bar-h)+1.5rem)]' : 'pb-20'
          }`}
        >
          <Outlet />
        </main>
        <BottomNav folded={!home} />
      </div>
    </AddItemProvider>
  )
}
