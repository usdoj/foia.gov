const AGENCY_DOMAINS = [
  ['archives.gov', 'National Archives and Records Administration'],
  ['fbi.gov', 'Federal Bureau of Investigation'],
  ['cia.gov', 'Central Intelligence Agency'],
  ['state.gov', 'Department of State'],
  ['justice.gov', 'Department of Justice'],
  ['secretservice.gov', 'U.S. Secret Service'],
  ['defense.gov', 'Department of Defense'],
  ['whs.mil', 'Department of Defense'],
];

/**
 * Agency name for a result URL, or its domain when the agency is unknown.
 *
 * @param {string} url
 * @returns {string|null}
 */
export function agencyForUrl(url) {
  let hostname;
  try {
    ({ hostname } = new URL(url));
  } catch (e) {
    return null;
  }

  const match = AGENCY_DOMAINS.find(([domain]) => (
    hostname === domain || hostname.endsWith(`.${domain}`)
  ));
  return match ? match[1] : hostname.replace(/^www\./, '');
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
