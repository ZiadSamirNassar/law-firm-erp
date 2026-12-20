import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../api/axios'

/**
 * Loads data whenever `key` changes (or `reload()` is called).
 * `loading` is derived (result key !== current key), so no synchronous setState in effects.
 */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [tick, setTick] = useState(0)
  const fullKey = `${key}#${tick}`
  const [res, setRes] = useState<{ key: string; data?: T; error?: string } | null>(null)
  const loadRef = useRef(load)

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let active = true
    loadRef
      .current()
      .then((data) => {
        if (active) setRes({ key: fullKey, data })
      })
      .catch((err: unknown) => {
        if (active) setRes({ key: fullKey, error: getErrorMessage(err) })
      })
    return () => {
      active = false
    }
  }, [fullKey])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const current = res?.key === fullKey ? res : null
  return { data: current?.data, error: current?.error ?? '', loading: current === null, reload }
}