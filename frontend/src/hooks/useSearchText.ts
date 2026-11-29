import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * The text of a page's search box, kept in the address as ?q= (Wardrobe, Outfits).
 *
 * The box keeps its own text, so the page can filter on every key press; the address is updated
 * once typing pauses (updating it on every letter lets a late, older address overwrite newer
 * typing). Only ?q= is touched, on the address as it is at that moment (read from the browser:
 * React Router's copy inside a timer is from when it started), so a chip tapped meanwhile is kept.
 * If the address changes some other way (Back, "Show everything"), the box follows it.
 */
export function useSearchText(): [text: string, setText: (text: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQ = searchParams.get('q') ?? ''
  const [text, setTextState] = useState(urlQ)
  const [seenQ, setSeenQ] = useState(urlQ)
  if (urlQ !== seenQ) {
    setSeenQ(urlQ)
    setTextState(urlQ)
  }

  const typing = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(typing.current), [])

  const setText = (q: string) => {
    setTextState(q)
    clearTimeout(typing.current)
    typing.current = setTimeout(() => {
      setSeenQ(q)
      const next = new URLSearchParams(window.location.search)
      if (q) next.set('q', q)
      else next.delete('q')
      setSearchParams(next, { replace: true })
    }, 250)
  }

  return [text, setText]
}
