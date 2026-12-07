/**
 * Paginated reader for Supabase Data API queries, which return at most 1000
 * rows per request. `buildPage(from, to)` must apply a STABLE order (ending in
 * a unique column such as id) and `.range(from, to)`, and should select with
 * `{ count: "exact" }`. Stops on a short page, after `count` rows, or after
 * MAX_PAGES as a safety net. Any page error aborts and is returned.
 */
export const PAGE_SIZE = 1000;
const MAX_PAGES = 50;

type PageResult<T> = {
  data: T[] | null;
  error: { message: string } | null;
  count?: number | null;
};

export async function fetchAllRows<T>(
  buildPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
): Promise<{ data: T[]; error: { message: string } | null }> {
  const all: T[] = [];
  let total: number | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const { data, error, count } = await buildPage(from, from + PAGE_SIZE - 1);
    if (error) return { data: [], error };
    const rows = data ?? [];
    all.push(...rows);
    if (typeof count === "number") total = count;
    if (rows.length < PAGE_SIZE) break;
    if (total !== null && all.length >= total) break;
  }
  return { data: all, error: null };
}
