import { useEffect, useRef, useState } from 'react'

/**
 * Display-only countdown. The server owns the real clock; every snapshot resets
 * `seconds` (pass a new `syncKey` with each snapshot). `running` is false while a
 * request is in flight, because inference pauses play.
 */
export function useCountdown(seconds: number, syncKey: unknown, running: boolean, onZero: () => void) {
  const [left, setLeft] = useState(seconds)
  const leftRef = useRef(seconds)
  const onZeroRef = useRef(onZero)
  useEffect(() => {
    onZeroRef.current = onZero
  })

  // Runs before the ticking effect below, so a fresh snapshot wins.
  useEffect(() => {
    leftRef.current = seconds
    setLeft(seconds)
  }, [seconds, syncKey])

  useEffect(() => {
    if (!running) return
    const start = performance.now()
    const from = leftRef.current
    let fired = from === 0
    const id = setInterval(() => {
      const next = Math.max(0, from - Math.floor((performance.now() - start) / 1000))
      leftRef.current = next
      setLeft(next)
      if (next === 0 && !fired) {
        fired = true
        onZeroRef.current()
      }
    }, 200)
    return () => clearInterval(id)
  }, [running, seconds, syncKey])

  return left
}
