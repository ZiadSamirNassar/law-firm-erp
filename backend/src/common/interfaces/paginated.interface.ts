/** Pagination block returned with every paginated list. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  /** True when another page exists after the current one. */
  has_more: boolean;
}

/** Generic paginated list. */
export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}