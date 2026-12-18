import sampleResponse from '../../samples/searchgov_results_sample.json';
import { dateRangeStart } from './search_filters';
import { sitelimitFor } from './search_agencies';

/**
 * Fake SearchGov search over the sample results, used when there's no API key.
 *
 * Filters the sample results in the browser roughly the way the API would.
 * Counts and totals are only as realistic as the sample file.
 */

function matchesSite(url, sitelimit) {
  let hostname;
  try {
    ({ hostname } = new URL(url));
  } catch (e) {
    return false;
  }
  return sitelimit.split(' ').some((domain) => (
    hostname === domain || hostname.endsWith(`.${domain}`)
  ));
}

// A result matches if any search word appears in its title, summary or link.
function matchesQuery(result, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = [result.title, result.snippet, result.url]
    .join(' ')
    .replace(/[\ue000\ue001]/g, '')
    .toLowerCase();
  return words.some((word) => text.includes(word));
}

function changedSince(result, range, now) {
  const date = result.updated_date || result.publication_date;
  return Boolean(date) && date >= dateRangeStart(range, now);
}

/**
 * @param {string} query
 * @param {object} filters See search_filters.js
 * @param {object} [response] Defaults to the sample file
 * @param {Date} [now]
 */
export default function sampleSearch(query, filters, response = sampleResponse, now = new Date()) {
  const all = response.web.results.filter((result) => matchesQuery(result, query));
  const results = all.filter((result) => (
    (filters.agency.length === 0
      || matchesSite(result.url, sitelimitFor(filters.agency)))
    && (!filters.mime_type || result.mime_type === filters.mime_type)
    && (!filters.date || changedSince(result, filters.date, now))
  ));

  const bestBets = (response.text_best_bets || []).filter((bet) => matchesQuery(
    { title: bet.title, snippet: bet.description, url: bet.url },
    query,
  ));

  return {
    ...response,
    query,
    text_best_bets: bestBets,
    web: {
      ...response.web,
      results,
      // Keep the sample's larger total until something narrows the results.
      total: results.length === response.web.results.length ? response.web.total : results.length,
    },
  };
}
