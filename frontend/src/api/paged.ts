import type { Paginated } from '../types'

/** Normalizes a list response: accepts `{ items, pagination }` or a bare array. */
export function toPage<T>(data: Paginated<T> | T[]): Paginated<T> {
  if (!Array.isArray(data)) return data
  return {
    items: data,
    pagination: { page: 1, limit: data.length, total: data.length, total_pages: 1, has_more: false },
  }
}

/** Normalizes a list response: accepts `{ items }` or a bare array. */
export function toList<T>(data: T[] | { items: T[] }): T[] {
  return Array.isArray(data) ? data : data.items
}