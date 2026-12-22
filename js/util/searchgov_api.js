// @ts-ignore
import settings from 'settings';
import { apiParamsFor } from './search_filters';

const RESULTS_URL = 'https://api.gsa.gov/technology/searchgov/v2/results/i14y';
const CLICKS_URL = 'https://api.gsa.gov/technology/searchgov/v2/clicks/';
const AFFILIATE = 'foia.gov';

// api.gsa.gov refuses longer request URLs (about 2,100 characters).
const MAX_URL_LENGTH = 2048;

/** Error code when the request would be too long, e.g. too many agencies picked. */
export const TOO_LONG = 'too-long';

/** Clicks API module codes. */
export const CLICK_MODULES = { web: 'I14Y', bestBet: 'BOOS', routed: 'QRTD' };

const accessKeyFromSettings = () => process.env.SEARCHGOV_ACCESS_KEY || settings.api.searchgovAccessKey;

/**
 * Fetch results from the SearchGov Results API.
 *
 * The key comes from SEARCHGOV_ACCESS_KEY at build time, or
 * settings.api.searchgovAccessKey for local builds. It is never committed.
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
  const accessKey = accessKeyFromSettings();

  if (!accessKey) {
    return Promise.reject(new Error('SearchGov access key is not set'));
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

/**
 * Clicks API URL. Everything goes in the query string, as the API expects.
 *
 * @param {object} click
 * @param {string} click.query
 * @param {string} click.url Result that was clicked
 * @param {number} click.position 1-based rank
 * @param {string} click.module See CLICK_MODULES
 * @param {string} accessKey
 */
export function clickUrl({
  query, url, position, module,
}, accessKey) {
  const params = new URLSearchParams({
    affiliate: AFFILIATE,
    access_key: accessKey,
    query,
    url,
    position: String(position),
    module_code: module,
  });
  return `${CLICKS_URL}?${params}`;
}

/**
 * Tell SearchGov which result was clicked. Sent as a beacon so it never
 * delays the click and still goes out as the browser leaves the page.
 *
 * @param {object} click See clickUrl
 * @returns {boolean} Whether a beacon was queued
 */
export function sendClick(click) {
  const accessKey = accessKeyFromSettings();
  if (!accessKey || typeof navigator === 'undefined' || !navigator.sendBeacon) return false;
  try {
    return navigator.sendBeacon(clickUrl(click, accessKey), new URLSearchParams());
  } catch (error) {
    return false;
  }
}

export default { fetchSearchResults, sendClick };
