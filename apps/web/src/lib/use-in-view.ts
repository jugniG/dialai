import { useEffect, useRef, useState } from 'react'

/** Flips to true the first time the element scrolls into view, then stops observing. */
export function useInView<T extends Element>(rootMargin = '0px 0px -15% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || seen) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [seen, rootMargin])

  return { ref, seen }
}

export const revealClass = (seen: boolean) =>
  seen
    ? 'translate-y-0 opacity-100'
    : 'motion-safe:translate-y-3 motion-safe:opacity-0'
