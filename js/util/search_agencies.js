import federalAgencyDomains from '../data/federal_agency_domains.json';
import searchgovCrawledDomains from '../data/searchgov_crawled_domains.json';
import { AGENCY_OVERRIDES, agencyForUrl } from './search_result_details';

/**
 * Agencies for the agency filter, each with the websites it owns.
 *
 * Names match the agency tags on results (see agencyForUrl), so a component
 * with its own tag, like the FBI, is its own agency here too.
 *
 * Only websites Search.gov crawls are kept, and agencies with none are left
 * out: they'd never have results, and every website makes the request
 * longer (see sitelimitFor).
 */

/**
 * @param {string} name
 * @returns {string} URL-friendly id, e.g. department-of-justice
 */
export function agencyId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * @param {Object<string, string>} [agencies] Domain to agency name
 * @param {Object<string, string>} [overrides] Checked before agencies
 * @param {string[]} [crawled] Domains Search.gov crawls
 * @returns {Array<{id: string, name: string, domains: string[]}>} Sorted by name
 */
export function buildAgencyList(
  agencies = federalAgencyDomains,
  overrides = AGENCY_OVERRIDES,
  crawled = searchgovCrawledDomains,
) {
  const crawledSet = new Set(crawled);
  const byName = {};
  const domains = Object.keys({ ...agencies, ...overrides })
    .filter((domain) => crawledSet.has(domain));
  domains.forEach((domain) => {
    const name = overrides[domain] || agencies[domain];
    byName[name] = byName[name] || [];
    byName[name].push(domain);
  });

  return Object.keys(byName)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ id: agencyId(name), name, domains: byName[name].sort() }));
}

export const AGENCIES = buildAgencyList();

const AGENCIES_BY_ID = AGENCIES.reduce((byId, agency) => ({ ...byId, [agency.id]: agency }), {});

/**
 * @param {string} id
 * @returns {object|undefined}
 */
export function agencyById(id) {
  return AGENCIES_BY_ID[id];
}

/**
 * SearchGov sitelimit value for agency ids: every website they own,
 * space-separated. Unknown ids are skipped.
 *
 * @param {string[]} ids
 * @returns {string}
 */
export function sitelimitFor(ids) {
  return ids
    .map(agencyById)
    .filter(Boolean)
    .flatMap((agency) => agency.domains)
    .join(' ');
}

/**
 * Agencies that own the given results, most results first.
 *
 * @param {Array<{url: string}>} results
 * @returns {object[]} Agencies from AGENCIES
 */
export function agenciesInResults(results) {
  const counts = {};
  const order = [];
  results.forEach(({ url }) => {
    const name = agencyForUrl(url);
    const agency = name && agencyById(agencyId(name));
    if (!agency) return;
    if (!counts[agency.id]) order.push(agency);
    counts[agency.id] = (counts[agency.id] || 0) + 1;
  });
  // Array sort is stable, so ties keep the order they first appeared in.
  return order.sort((a, b) => counts[b.id] - counts[a.id]);
}

/**
 * Agencies whose name contains every typed word, e.g. "just dep".
 *
 * @param {string} text
 * @returns {object[]}
 */
export function searchAgencies(text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return AGENCIES.filter((agency) => {
    const name = agency.name.toLowerCase();
    return words.every((word) => name.includes(word));
  });
}
