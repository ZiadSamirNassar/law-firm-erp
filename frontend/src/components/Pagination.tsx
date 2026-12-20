import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '../types'
import { Button } from './Button'

/** Prev/next pager (RTL: "previous" sits on the right). Hidden when there is a single page. */
export function Pagination({ pagination, onPage }: { pagination: PaginationMeta; onPage: (page: number) => void }) {
  if (pagination.total_pages <= 1) return null
  return (
    <div className="flex items-center justify-between gap-2">
      <Button
        variant="secondary"
        disabled={pagination.page <= 1}
        icon={<ChevronRight className="size-4" />}
        onClick={() => onPage(pagination.page - 1)}
      >
        السابق
      </Button>
      <span className="text-sm text-slate-600">
        صفحة {pagination.page} من {pagination.total_pages}
      </span>
      <Button variant="secondary" disabled={!pagination.has_more} onClick={() => onPage(pagination.page + 1)}>
        التالي
        <ChevronLeft className="size-4" />
      </Button>
    </div>
  )
}