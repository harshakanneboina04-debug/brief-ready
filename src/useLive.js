import { useEffect, useRef } from 'react'

export default function useLive(load, ms = 4000) {
  const ref = useRef(load)
  ref.current = load
  useEffect(() => {
    let busy = false
    const id = setInterval(async () => {
      if (busy || document.hidden) return
      busy = true
      try { await ref.current() } catch {}
      busy = false
    }, ms)
    return () => clearInterval(id)
  }, [ms])
}
