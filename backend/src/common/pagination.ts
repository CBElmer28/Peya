/** Normaliza page/pageSize de la query: page >= 1 y pageSize entre 1 y maxPageSize. */
export function parsePagination(
  page: unknown,
  pageSize: unknown,
  defaultPageSize = 20,
  maxPageSize = 100,
): { page: number; pageSize: number; skip: number } {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeSize = Math.min(Math.max(Number(pageSize) || defaultPageSize, 1), maxPageSize);
  return { page: safePage, pageSize: safeSize, skip: (safePage - 1) * safeSize };
}

/** Total de paginas; al menos 1 aunque no haya resultados. */
export function countPages(total: number, pageSize: number): number {
  return Math.max(Math.ceil(total / pageSize), 1);
}
