import { expect } from 'chai';

import {
  AGENCIES, agencyById, agencyId, buildAgencyList, sitelimitFor,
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
    const list = buildAgencyList(agencies, overrides);

    it('groups websites by agency, sorted by name', () => {
      expect(list).to.deep.equal([
        { id: 'department-of-justice', name: 'Department of Justice', domains: ['justice.gov', 'usdoj.gov'] },
        { id: 'department-of-the-army', name: 'Department of the Army', domains: ['army.mil'] },
        { id: 'department-of-veterans-affairs', name: 'Department of Veterans Affairs', domains: ['va.gov'] },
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
});
