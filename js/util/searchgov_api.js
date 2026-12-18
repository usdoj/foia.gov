// @ts-ignore
import settings from 'settings';
import { apiParamsFor } from './search_filters';
import sampleSearch from './searchgov_sample';

const RESULTS_URL = 'https://api.gsa.gov/technology/searchgov/v2/results/i14y';
const AFFILIATE = 'foia.gov';

// api.gsa.gov refuses longer request URLs (about 2,100 characters).
const MAX_URL_LENGTH = 2048;

/** Error code when the request would be too long, e.g. too many agencies picked. */
export const TOO_LONG = 'too-long';

/**
 * Fetch results from the SearchGov Results API.
 *
 * Returns sample data when settings.api.searchgovAccessKey is not set.
 *
 * @param {object} options
 * @param {string} options.query
 * @param {object} options.filters See search_filters.js
 * @param {number} [options.offset]
 * @param {number} [options.limit] 1 to 50
 * @returns {Promise<object>} SearchGov response
 */
export function fetchSearchResults({
  query, filters, offset = 0, limit = 10,
}) {
  const accessKey = settings.api.searchgovAccessKey;

  if (!accessKey) {
    return Promise.resolve(sampleSearch(query, filters));
  }

  const params = new URLSearchParams({
    affiliate: AFFILIATE,
    access_key: accessKey,
    query,
    offset: String(offset),
    limit: String(limit),
    ...apiParamsFor(filters),
  });

  const url = `${RESULTS_URL}?${params}`;
  if (url.length > MAX_URL_LENGTH) {
    const error = new Error('SearchGov request is too long');
    error.code = TOO_LONG;
    return Promise.reject(error);
  }

  return fetch(url).then((response) => {
    if (!response.ok) {
      throw new Error(`SearchGov request failed: ${response.status}`);
    }
    return response.json();
  });
}

export default { fetchSearchResults };
