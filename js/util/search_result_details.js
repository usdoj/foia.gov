import federalAgencyDomains from '../data/federal_agency_domains.json';

// Well-known components that read better than their parent agency, plus .mil
// sites, which get.gov doesn't cover.
const AGENCY_OVERRIDES = {
  'fbi.gov': 'Federal Bureau of Investigation',
  'dea.gov': 'Drug Enforcement Administration',
  'atf.gov': 'Bureau of Alcohol, Tobacco, Firearms and Explosives',
  'usmarshals.gov': 'U.S. Marshals Service',
  'bop.gov': 'Federal Bureau of Prisons',
  'irs.gov': 'Internal Revenue Service',
  'cdc.gov': 'Centers for Disease Control and Prevention',
  'nih.gov': 'National Institutes of Health',
  'fda.gov': 'Food and Drug Administration',
  'faa.gov': 'Federal Aviation Administration',
  'noaa.gov': 'National Oceanic and Atmospheric Administration',
  'nist.gov': 'National Institute of Standards and Technology',
  'census.gov': 'U.S. Census Bureau',
  'nps.gov': 'National Park Service',
  'usgs.gov': 'U.S. Geological Survey',
  'cbp.gov': 'U.S. Customs and Border Protection',
  'uscis.gov': 'U.S. Citizenship and Immigration Services',
  'ice.gov': 'U.S. Immigration and Customs Enforcement',
  'fema.gov': 'Federal Emergency Management Agency',
  'tsa.gov': 'Transportation Security Administration',
  'secretservice.gov': 'U.S. Secret Service',
  'nsa.gov': 'National Security Agency',
  'dod.mil': 'Department of Defense',
  'whs.mil': 'Department of Defense',
  'army.mil': 'Department of the Army',
  'navy.mil': 'Department of the Navy',
  'af.mil': 'Department of the Air Force',
  'marines.mil': 'U.S. Marine Corps',
};

function agencyForDomain(domain, agencies, overrides) {
  return overrides[domain] || agencies[domain];
}

/**
 * Agency name for a result URL, or its domain when the agency is unknown.
 *
 * Checks the hostname, then each parent domain, so vault.fbi.gov finds fbi.gov.
 *
 * @param {string} url
 * @param {Object<string, string>} [agencies] Domain to agency name
 * @param {Object<string, string>} [overrides] Checked before agencies
 * @returns {string|null}
 */
export function agencyForUrl(url, agencies = federalAgencyDomains, overrides = AGENCY_OVERRIDES) {
  let hostname;
  try {
    ({ hostname } = new URL(url));
  } catch (e) {
    return null;
  }

  const labels = hostname.toLowerCase().split('.');
  for (let i = 0; i < labels.length - 1; i += 1) {
    const agency = agencyForDomain(labels.slice(i).join('.'), agencies, overrides);
    if (agency) return agency;
  }
  return hostname.replace(/^www\./, '');
}

/**
 * @param {{ mime_type?: string, url?: string }} result
 * @returns {string} "PDF" or "Web page"
 */
export function fileTypeLabel({ mime_type: mimeType, url }) {
  if (mimeType === 'application/pdf' || /\.pdf(\?|#|$)/i.test(url || '')) {
    return 'PDF';
  }
  return 'Web page';
}

/**
 * Format a SearchGov date (YYYY-MM-DD) as "March 18, 2025".
 *
 * @param {string} value
 * @returns {string|null}
 */
export function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!match) {
    return null;
  }
  const [, year, month, day] = match.map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
