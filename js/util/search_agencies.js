import federalAgencyDomains from '../data/federal_agency_domains.json';
import { AGENCY_OVERRIDES } from './search_result_details';

/**
 * Agencies for the agency filter, each with the websites it owns.
 *
 * Names match the agency tags on results (see agencyForUrl), so a component
 * with its own tag, like the FBI, is its own agency here too.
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
 * @returns {Array<{id: string, name: string, domains: string[]}>} Sorted by name
 */
export function buildAgencyList(agencies = federalAgencyDomains, overrides = AGENCY_OVERRIDES) {
  const byName = {};
  const domains = Object.keys({ ...agencies, ...overrides });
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
