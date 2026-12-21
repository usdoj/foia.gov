/**
 * Paging for the search results page.
 *
 * SearchGov stops returning results after about result 1,000, so
 * pages past MAX_PAGE can't be shown.
 */

export const RESULTS_PER_PAGE = 10;

// Largest offset the Results API accepts.
const MAX_OFFSET = 999;

export const MAX_PAGE = Math.floor(MAX_OFFSET / RESULTS_PER_PAGE) + 1;

// Results are fetched 50 at a time and cut into pages. SearchGov orders results
// differently for different limits, so mixing limits repeats or skips results.
export const BATCH_SIZE = 50;

/**
 * Page number from the URL; 1 when missing or invalid, at most MAX_PAGE.
 *
 * @param {URLSearchParams} params
 * @returns {number}
 */
export function pageFromParams(params) {
  const page = Number(params.get('page'));
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, MAX_PAGE);
}

/**
 * @param {number} page
 * @returns {number} API offset for the page
 */
export function offsetFor(page) {
  return (page - 1) * RESULTS_PER_PAGE;
}

/**
 * @param {number} page
 * @returns {number} API offset of the batch that holds the page
 */
export function batchOffset(page) {
  return Math.floor(offsetFor(page) / BATCH_SIZE) * BATCH_SIZE;
}

/**
 * Last page that can be shown for a result count.
 *
 * @param {number} total
 * @returns {number}
 */
export function lastPage(total) {
  return Math.max(1, Math.min(Math.ceil(total / RESULTS_PER_PAGE), MAX_PAGE));
}

/**
 * Page links to show, e.g. [1, 'gap', 4, 5, 6, 'gap', 50].
 *
 * @param {number} current
 * @param {number} last
 * @returns {Array<number|string>}
 */
export function pageWindow(current, last) {
  const pages = new Set([1, last, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= last - 2) [last - 3, last - 2, last - 1].forEach((page) => pages.add(page));

  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= last)
    .sort((a, b) => a - b);

  return sorted.reduce((items, page, index) => {
    const previous = sorted[index - 1];
    // Show a single skipped page instead of a gap.
    if (previous === page - 2) items.push(page - 1);
    else if (previous < page - 2) items.push('gap');
    items.push(page);
    return items;
  }, []);
}
