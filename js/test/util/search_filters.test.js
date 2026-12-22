import { expect } from 'chai';

import {
  apiParamsFor, dateRangeStart, filtersFromParams, pageParamsFor,
} from '../../util/search_filters';

const NO_FILTERS = { agency: [], mime_type: '', date: '' };
const NOW = new Date('2023-01-20T12:00:00Z');

describe('search filters', () => {
  describe('filtersFromParams and pageParamsFor', () => {
    it('round-trips filters through the URL', () => {
      const filters = {
        agency: ['federal-bureau-of-investigation', 'department-of-defense'],
        mime_type: 'application/pdf',
        date: 'month',
      };
      const params = pageParamsFor('jfk', filters);

      expect(params.get('query')).to.equal('jfk');
      expect(filtersFromParams(params)).to.deep.equal(filters);
    });

    it('leaves out empty filters', () => {
      expect(pageParamsFor('jfk', NO_FILTERS).toString()).to.equal('query=jfk');
    });

    it('reads a URL with no filters as empty filters', () => {
      expect(filtersFromParams(new URLSearchParams('query=jfk'))).to.deep.equal(NO_FILTERS);
    });

    it('ignores a date range it does not know', () => {
      expect(filtersFromParams(new URLSearchParams('query=jfk&date=2023')).date).to.equal('');
    });
  });

  describe('apiParamsFor', () => {
    it('sends no params with no filters', () => {
      expect(apiParamsFor(NO_FILTERS)).to.deep.equal({});
    });

    it('sends every website of the picked agencies as one sitelimit', () => {
      const { sitelimit } = apiParamsFor({
        ...NO_FILTERS, agency: ['federal-bureau-of-investigation', 'department-of-defense'],
      });
      const domains = sitelimit.split(' ');
      expect(domains[0]).to.equal('fbi.gov');
      expect(domains).to.include.members(['defense.gov', 'dod.mil', 'whs.mil']);
    });

    it('skips unknown agencies', () => {
      expect(apiParamsFor({ ...NO_FILTERS, agency: ['not-an-agency'] })).to.deep.equal({});
    });

    it('sends the file type', () => {
      expect(apiParamsFor({ ...NO_FILTERS, mime_type: 'application/pdf' }))
        .to.deep.equal({ mime_type: 'application/pdf' });
    });

    it('turns a date range into a start date', () => {
      expect(apiParamsFor({ ...NO_FILTERS, date: 'month' }, NOW))
        .to.deep.equal({ updated_since: '2022-12-20' });
    });
  });

  describe('dateRangeStart', () => {
    it('counts back a week, a month or a year', () => {
      expect(dateRangeStart('week', NOW)).to.equal('2023-01-13');
      expect(dateRangeStart('month', NOW)).to.equal('2022-12-20');
      expect(dateRangeStart('year', NOW)).to.equal('2022-01-20');
    });
  });
});
