/**
 * Search filter state, kept in the page URL.
 *
 * agency:    sitelimit values; one value can hold several space-separated domains
 * mime_type: file types
 * date:      a year, or '' for any time
 */

/**
 * @param {URLSearchParams} params
 */
export function filtersFromParams(params) {
  return {
    agency: params.getAll('agency'),
    mime_type: params.getAll('mime_type'),
    date: params.get('date') || '',
  };
}

export function hasFilters(filters) {
  return filters.agency.length > 0 || filters.mime_type.length > 0 || Boolean(filters.date);
}

/**
 * URL params for the results page.
 *
 * @param {string} query
 * @param {object} filters
 * @returns {URLSearchParams}
 */
export function pageParamsFor(query, filters) {
  const params = new URLSearchParams({ query });
  filters.agency.forEach((value) => params.append('agency', value));
  filters.mime_type.forEach((value) => params.append('mime_type', value));
  if (filters.date) params.set('date', filters.date);
  return params;
}

/**
 * SearchGov API params for the filters.
 *
 * The file type and date params aren't in the API docs. Confirm them against
 * the real API.
 *
 * @param {object} filters
 * @returns {Object<string, string>}
 */
export function apiParamsFor(filters) {
  const params = {};

  if (filters.agency.length > 0) {
    params.sitelimit = filters.agency.join(' ');
  }

  // Only two file types are indexed, so picking both is the same as picking neither.
  if (filters.mime_type.length === 1) {
    [params.mime_type] = filters.mime_type;
  }

  if (filters.date) {
    params.updated_since = `${filters.date}-01-01`;
    params.updated_until = `${filters.date}-12-31`;
  }

  return params;
}
