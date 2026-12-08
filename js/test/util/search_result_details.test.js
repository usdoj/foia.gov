import { expect } from 'chai';

import { agencyForUrl, fileTypeLabel, formatDate } from '../../util/search_result_details';

describe('search result details', () => {
  describe('agencyForUrl', () => {
    it('matches a known domain and its subdomains', () => {
      expect(agencyForUrl('https://www.archives.gov/research/jfk')).to.equal('National Archives and Records Administration');
      expect(agencyForUrl('https://vault.fbi.gov/jfk')).to.equal('Federal Bureau of Investigation');
    });

    it('does not match a domain that only ends the same way', () => {
      expect(agencyForUrl('https://notfbi.gov/')).to.equal('notfbi.gov');
    });

    it('falls back to the domain without www', () => {
      expect(agencyForUrl('https://www.example.gov/page')).to.equal('example.gov');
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
