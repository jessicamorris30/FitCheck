import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/** Home (/): the welcome from the mockups, in the middle of the page. Everything else is in the bottom bar. */
export default function HomePage() {
  useDocumentTitle('')
  const { user } = useAuth()
  const name = user?.firstName || user?.username || ''

  return (
    <div className="flex flex-1 items-center justify-center py-10">
      <h1 className="text-brand text-center text-5xl leading-tight font-bold sm:text-6xl lg:text-7xl">
        Welcome back{name && `, ${name}`}!
      </h1>
    </div>
  )
}
