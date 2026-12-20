import { useEffect, useState } from 'react'
import type { Paginated } from '../types'
import { useLoad } from './useLoad'

type Fetcher<T> = (p: { q?: string; page: number; limit: number }) => Promise<Paginated<T>>

/** Debounced search box + page number driving a paginated list request. */
export function usePagedSearch<T>(fetcher: Fetcher<T>, limit = 15) {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 400)
    return () => window.clearTimeout(t)
  }, [q])

  const state = useLoad(() => fetcher({ q: debounced || undefined, page, limit }), `${debounced}|${page}`)

  return {
    ...state,
    q,
    setQ: (v: string) => {
      setQ(v)
      setPage(1)
    },
    page,
    setPage,
  }
}