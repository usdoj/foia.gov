import { expect } from 'chai';

import {
  AGENCIES, agenciesInResults, agencyById, agencyId, buildAgencyList, searchAgencies, sitelimitFor,
} from '../../util/search_agencies';
import { agencyForUrl } from '../../util/search_result_details';

const agencies = {
  'justice.gov': 'Department of Justice',
  'fbi.gov': 'Department of Justice',
  'usdoj.gov': 'Department of Justice',
  'va.gov': 'Department of Veterans Affairs',
};
const overrides = {
  'fbi.gov': 'Federal Bureau of Investigation',
  'army.mil': 'Department of the Army',
};

describe('search agencies', () => {
  it('makes URL-friendly ids', () => {
    expect(agencyId('Bureau of Alcohol, Tobacco, Firearms and Explosives'))
      .to.equal('bureau-of-alcohol-tobacco-firearms-and-explosives');
  });

  describe('buildAgencyList', () => {
    const crawled = ['justice.gov', 'usdoj.gov', 'fbi.gov', 'va.gov', 'army.mil'];
    const list = buildAgencyList(agencies, overrides, crawled);

    it('groups websites by agency, sorted by name', () => {
      expect(list).to.deep.equal([
        { id: 'department-of-justice', name: 'Department of Justice', domains: ['justice.gov', 'usdoj.gov'] },
        { id: 'department-of-the-army', name: 'Department of the Army', domains: ['army.mil'] },
        { id: 'department-of-veterans-affairs', name: 'Department of Veterans Affairs', domains: ['va.gov'] },
        { id: 'federal-bureau-of-investigation', name: 'Federal Bureau of Investigation', domains: ['fbi.gov'] },
      ]);
    });

    it('keeps only crawled websites, and drops agencies with none', () => {
      expect(buildAgencyList(agencies, overrides, ['justice.gov', 'fbi.gov'])).to.deep.equal([
        { id: 'department-of-justice', name: 'Department of Justice', domains: ['justice.gov'] },
        { id: 'federal-bureau-of-investigation', name: 'Federal Bureau of Investigation', domains: ['fbi.gov'] },
      ]);
    });
  });

  describe('default list', () => {
    it('has an entry for every agency a result tag can show', () => {
      const names = AGENCIES.map((agency) => agency.name);
      ['https://www.justice.gov/oip', 'https://vault.fbi.gov/jfk', 'https://www.army.mil/']
        .forEach((url) => expect(names).to.include(agencyForUrl(url)));
    });

    it('has unique ids', () => {
      const ids = AGENCIES.map((agency) => agency.id);
      expect(new Set(ids).size).to.equal(ids.length);
    });

    it('keeps components out of their parent agency', () => {
      expect(agencyById('department-of-justice').domains).to.include('justice.gov').and.not.include('fbi.gov');
    });
  });

  describe('sitelimitFor', () => {
    it('joins the websites of every picked agency', () => {
      expect(sitelimitFor(['federal-bureau-of-investigation', 'department-of-the-army']))
        .to.equal('fbi.gov army.mil');
    });

    it('skips unknown ids', () => {
      expect(sitelimitFor(['nope'])).to.equal('');
    });
  });

  describe('agenciesInResults', () => {
    const names = (results) => agenciesInResults(results).map((agency) => agency.name);

    it('lists agencies with the most results first', () => {
      expect(names([
        { url: 'https://www.archives.gov/a' },
        { url: 'https://www.justice.gov/b' },
        { url: 'https://www.justice.gov/c' },
        { url: 'https://vault.fbi.gov/d' },
      ])).to.deep.equal([
        'Department of Justice',
        'National Archives and Records Administration',
        'Federal Bureau of Investigation',
      ]);
    });

    it('skips results from unknown sites', () => {
      expect(names([{ url: 'https://example.com/' }, { url: 'not a url' }])).to.deep.equal([]);
    });
  });

  describe('searchAgencies', () => {
    const names = (text) => searchAgencies(text).map((agency) => agency.name);

    it('matches every typed word, in any order, ignoring case', () => {
      expect(names('JUSTICE dep')).to.deep.equal(['Department of Justice']);
    });

    it('matches part of a word', () => {
      expect(names('bureau of inv')).to.include('Federal Bureau of Investigation');
    });

    it('returns nothing for empty text', () => {
      expect(searchAgencies('  ')).to.deep.equal([]);
    });
  });
});
