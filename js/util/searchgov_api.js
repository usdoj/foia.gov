// @ts-ignore
import settings from 'settings';
import sampleResponse from '../../samples/searchgov_results_sample.json';

const RESULTS_URL = 'https://api.gsa.gov/technology/searchgov/v2/results/i14y';
const AFFILIATE = 'foia.gov';

/**
 * Fetch results from the SearchGov Results API.
 *
 * Returns sample data when settings.api.searchgovAccessKey is not set.
 *
 * @param {object} options
 * @param {string} options.query
 * @param {number} [options.offset]
 * @param {number} [options.limit] 1 to 50
 * @returns {Promise<object>} SearchGov response
 */
export function fetchSearchResults({ query, offset = 0, limit = 20 }) {
  const accessKey = settings.api.searchgovAccessKey;

  if (!accessKey) {
    return Promise.resolve({ ...sampleResponse, query });
  }

  const params = new URLSearchParams({
    affiliate: AFFILIATE,
    access_key: accessKey,
    query,
    offset: String(offset),
    limit: String(limit),
  });

  return fetch(`${RESULTS_URL}?${params}`).then((response) => {
    if (!response.ok) {
      throw new Error(`SearchGov request failed: ${response.status}`);
    }
    return response.json();
  });
}

export default { fetchSearchResults };
