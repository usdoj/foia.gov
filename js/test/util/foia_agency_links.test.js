import { expect } from 'chai';
import sinon from 'sinon';

import jsonapi from '../../util/json_api';
import {
  agencyUrl, componentUrl, fetchAgencyLinks, foiaName, inQuery, matchPages,
} from '../../util/foia_agency_links';

const reply = (items) => Promise.resolve({ data: { data: items } });

describe('foia_agency_links', () => {
  describe('foiaName', () => {
    it('uses the FOIA.gov spelling when it differs', () => {
      expect(foiaName('U.S. Census Bureau')).to.equal('Census Bureau');
    });

    it('keeps other names', () => {
      expect(foiaName('Federal Trade Commission')).to.equal('Federal Trade Commission');
    });
  });

  describe('inQuery', () => {
    it('sends each value separately so commas survive', () => {
      const query = inQuery({ type: 'agency', field: 'name', values: ['A, B', 'C'] });
      expect(query).to.include('filter[names][condition][operator]=IN');
      expect(query).to.include('filter[names][condition][value][]=A%2C%20B');
      expect(query).to.include('filter[names][condition][value][]=C');
      expect(query).to.include('fields[agency]=name');
    });
  });

  describe('matchPages', () => {
    it('prefers a component, then an agency, else null', () => {
      const agencies = [
        { name: 'U.S. Census Bureau' },
        { name: 'Department of Justice' },
        { name: 'Library of Congress' },
      ];
      const pages = matchPages(agencies, { 'Census Bureau': 'c1' }, { 'Department of Justice': 'a1' });
      expect(pages).to.deep.equal([
        { agency: agencies[0], type: 'component', id: 'c1' },
        { agency: agencies[1], type: 'agency', id: 'a1' },
        null,
      ]);
    });
  });

  describe('fetchAgencyLinks', () => {
    let get;

    beforeEach(() => {
      get = sinon.stub(jsonapi, 'get');
    });

    afterEach(() => {
      get.restore();
    });

    it('returns nothing for no agencies', () => fetchAgencyLinks([], 4).then((links) => {
      expect(links).to.deep.equal([]);
      expect(get).not.to.have.been.called;
    }));

    it('links components, agencies and single-component agencies, skipping the rest', () => {
      get.callsFake((path) => {
        if (path.startsWith('/agency_components?filter[names]')) {
          return reply([{ id: 'census', attributes: { title: 'Census Bureau' } }]);
        }
        if (path.startsWith('/agency?')) {
          return reply([
            { id: 'doj', attributes: { name: 'Department of Justice' } },
            { id: 'epa', attributes: { name: 'Environmental Protection Agency' } },
          ]);
        }
        if (path.includes('filter[agency.id][value]=epa')) return reply([{ id: 'epa-hq', attributes: {} }]);
        return reply([{ id: 'one' }, { id: 'two' }]);
      });

      const agencies = [
        { name: 'Library of Congress' },
        { name: 'U.S. Census Bureau' },
        { name: 'Department of Justice' },
        { name: 'Environmental Protection Agency' },
      ];
      return fetchAgencyLinks(agencies, 4).then((links) => {
        expect(links).to.deep.equal([
          { label: 'U.S. Census Bureau', url: componentUrl('census') },
          { label: 'Department of Justice', url: agencyUrl('doj') },
          { label: 'Environmental Protection Agency', url: componentUrl('epa-hq') },
        ]);
      });
    });

    it('stops at the count', () => {
      get.callsFake((path) => (path.startsWith('/agency_components')
        ? reply([
          { id: 'a', attributes: { title: 'A' } },
          { id: 'b', attributes: { title: 'B' } },
        ])
        : reply([])));
      return fetchAgencyLinks([{ name: 'A' }, { name: 'B' }], 1).then((links) => {
        expect(links).to.deep.equal([{ label: 'A', url: componentUrl('a') }]);
      });
    });
  });
});
