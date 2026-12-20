import type { PaginationMeta } from '../common/index.js';

/** Builds the pagination block (`total_pages` is 0 when there are no records). */
export function buildPagination(page: number, limit: number, total: number): PaginationMeta {
  const total_pages = Math.ceil(total / limit);
  return { page, limit, total, total_pages, has_more: page < total_pages };
}

/** Escapes `%`, `_` and `\` so user input is matched literally inside a LIKE pattern. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}