import { expect } from 'chai';

import { agencyForUrl, fileTypeLabel, formatDate } from '../../util/search_result_details';

describe('search result details', () => {
  describe('agencyForUrl', () => {
    const agencies = {
      'energy.gov': 'Department of Energy',
      'fbi.gov': 'Department of Justice',
      'justice.gov': 'Department of Justice',
    };
    const overrides = { 'fbi.gov': 'Federal Bureau of Investigation' };
    const lookup = (url) => agencyForUrl(url, agencies, overrides);

    it('uses the agency that owns the domain', () => {
      expect(lookup('https://www.energy.gov/foia')).to.equal('Department of Energy');
    });

    it('matches subdomains through their parent domain', () => {
      expect(lookup('https://www.justice.gov/oip')).to.equal('Department of Justice');
      expect(lookup('https://vault.fbi.gov/jfk')).to.equal('Federal Bureau of Investigation');
    });

    it('prefers an override to the owning agency', () => {
      expect(lookup('https://www.fbi.gov/')).to.equal('Federal Bureau of Investigation');
    });

    it('does not match a domain that only ends the same way', () => {
      expect(lookup('https://notfbi.gov/')).to.equal('notfbi.gov');
    });

    it('falls back to the domain without www', () => {
      expect(lookup('https://www.example.gov/page')).to.equal('example.gov');
    });

    it('uses the get.gov list and overrides by default', () => {
      expect(agencyForUrl('https://www.va.gov/')).to.equal('Department of Veterans Affairs');
      expect(agencyForUrl('https://www.nps.gov/')).to.equal('National Park Service');
      expect(agencyForUrl('https://www.army.mil/')).to.equal('Department of the Army');
    });

    it('returns null for an invalid URL', () => {
      expect(agencyForUrl('not a url')).to.equal(null);
    });
  });

  describe('fileTypeLabel', () => {
    it('uses mime_type', () => {
      expect(fileTypeLabel({ mime_type: 'application/pdf', url: 'https://a.gov/x' })).to.equal('PDF');
    });

    it('falls back to the URL extension', () => {
      expect(fileTypeLabel({ url: 'https://a.gov/report.PDF?page=2' })).to.equal('PDF');
    });

    it('defaults to web page', () => {
      expect(fileTypeLabel({ url: 'https://a.gov/pdf-guide' })).to.equal('Web page');
    });
  });

  describe('formatDate', () => {
    it('formats YYYY-MM-DD without shifting the day', () => {
      expect(formatDate('2025-03-01')).to.equal('March 1, 2025');
    });

    it('returns null for missing or bad dates', () => {
      expect(formatDate(null)).to.equal(null);
      expect(formatDate('March 2025')).to.equal(null);
    });
  });
});
