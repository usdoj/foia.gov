import { sitelimitFor } from './search_agencies';

/**
 * Search filter state, kept in the page URL.
 *
 * agency:    agency ids from search_agencies.js
 * mime_type: a file type, or '' for both
 * date:      a DATE_RANGES key, or '' for any time
 */

export const DATE_RANGES = {
  week: { label: 'Last week' },
  month: { label: 'Last month' },
  year: { label: 'Last year' },
};

/**
 * @param {URLSearchParams} params
 */
export function filtersFromParams(params) {
  const date = params.get('date') || '';
  return {
    agency: params.getAll('agency'),
    mime_type: params.get('mime_type') || '',
    date: DATE_RANGES[date] ? date : '',
  };
}

export function hasFilters(filters) {
  return filters.agency.length > 0 || Boolean(filters.mime_type) || Boolean(filters.date);
}

/**
 * URL params for the results page.
 *
 * @param {string} query
 * @param {object} filters
 * @param {number} [page]
 * @returns {URLSearchParams}
 */
export function pageParamsFor(query, filters, page = 1) {
  const params = new URLSearchParams({ query });
  filters.agency.forEach((value) => params.append('agency', value));
  if (filters.mime_type) params.set('mime_type', filters.mime_type);
  if (filters.date) params.set('date', filters.date);
  if (page > 1) params.set('page', String(page));
  return params;
}

/**
 * First day (YYYY-MM-DD) of a date range, counting back from now.
 *
 * @param {string} range A DATE_RANGES key
 * @param {Date} [now]
 * @returns {string}
 */
export function dateRangeStart(range, now = new Date()) {
  const start = new Date(now.getTime());
  if (range === 'week') start.setUTCDate(start.getUTCDate() - 7);
  if (range === 'month') start.setUTCMonth(start.getUTCMonth() - 1);
  if (range === 'year') start.setUTCFullYear(start.getUTCFullYear() - 1);
  return start.toISOString().slice(0, 10);
}

/**
 * SearchGov API params for the filters.
 *
 * mime_type and updated_since work but aren't in the API docs.
 *
 * @param {object} filters
 * @param {Date} [now]
 * @returns {Object<string, string>}
 */
export function apiParamsFor(filters, now = new Date()) {
  const params = {};

  const sitelimit = sitelimitFor(filters.agency);
  if (sitelimit) {
    params.sitelimit = sitelimit;
  }

  if (filters.mime_type) {
    params.mime_type = filters.mime_type;
  }

  if (filters.date) {
    params.updated_since = dateRangeStart(filters.date, now);
  }

  return params;
}
