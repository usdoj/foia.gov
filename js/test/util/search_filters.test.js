import { expect } from 'chai';

import {
  apiParamsFor, dateRangeStart, filtersFromParams, hasFilters, pageParamsFor,
} from '../../util/search_filters';
import sampleSearch from '../../util/searchgov_sample';

const NO_FILTERS = { agency: [], mime_type: '', date: '' };
const NOW = new Date('2023-01-20T12:00:00Z');

const RESPONSE = {
  web: {
    total: 248,
    results: [
      {
        title: 'Warren \ue000JFK\ue001 report', url: 'https://www.archives.gov/a', mime_type: 'text/html', updated_date: '2023-01-10',
      },
      {
        title: 'JFK review board', url: 'https://www.archives.gov/b.pdf', mime_type: 'application/pdf', updated_date: '2018-11-05',
      },
      {
        title: 'Vault', snippet: 'JFK files', url: 'https://vault.fbi.gov/jfk', mime_type: 'text/html', publication_date: '2022-12-15',
      },
      {
        title: 'Medical support', snippet: 'Kennedy 1963', url: 'https://www.esd.whs.mil/c.pdf', mime_type: 'application/pdf',
      },
    ],
  },
  text_best_bets: [{
    id: 1, title: 'JFK collection', url: 'https://www.archives.gov/jfk', description: '',
  }],
};

describe('search filters', () => {
  describe('filtersFromParams and pageParamsFor', () => {
    it('round-trips filters through the URL', () => {
      const filters = {
        agency: ['fbi.gov', 'defense.gov whs.mil'],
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

  describe('hasFilters', () => {
    it('is false with nothing picked and true with anything picked', () => {
      expect(hasFilters(NO_FILTERS)).to.equal(false);
      expect(hasFilters({ ...NO_FILTERS, date: 'week' })).to.equal(true);
      expect(hasFilters({ ...NO_FILTERS, mime_type: 'application/pdf' })).to.equal(true);
      expect(hasFilters({ ...NO_FILTERS, agency: ['fbi.gov'] })).to.equal(true);
    });
  });

  describe('apiParamsFor', () => {
    it('sends no params with no filters', () => {
      expect(apiParamsFor(NO_FILTERS)).to.deep.equal({});
    });

    it('joins agencies into one sitelimit', () => {
      expect(apiParamsFor({ ...NO_FILTERS, agency: ['fbi.gov', 'defense.gov whs.mil'] }))
        .to.deep.equal({ sitelimit: 'fbi.gov defense.gov whs.mil' });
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

describe('sample search', () => {
  const urls = (response) => response.web.results.map((result) => result.url);

  it('returns everything, with the original total, when every result matches', () => {
    const response = sampleSearch('jfk kennedy', NO_FILTERS, RESPONSE);
    expect(response.web.results).to.have.length(4);
    expect(response.web.total).to.equal(248);
    expect(response.query).to.equal('jfk kennedy');
  });

  it('only returns results that mention a search word', () => {
    const response = sampleSearch('Kennedy', NO_FILTERS, RESPONSE);
    expect(urls(response)).to.deep.equal(['https://www.esd.whs.mil/c.pdf']);
    expect(response.web.total).to.equal(1);
  });

  it('returns nothing, including best bets, for a term that matches nothing', () => {
    const response = sampleSearch('foo', NO_FILTERS, RESPONSE);
    expect(response.web.results).to.have.length(0);
    expect(response.web.total).to.equal(0);
    expect(response.text_best_bets).to.have.length(0);
  });

  it('filters by agency domain, including subdomains', () => {
    const response = sampleSearch('jfk', { ...NO_FILTERS, agency: ['fbi.gov'] }, RESPONSE);
    expect(urls(response)).to.deep.equal(['https://vault.fbi.gov/jfk']);
    expect(response.web.total).to.equal(1);
  });

  it('matches any domain in a multi-domain agency value', () => {
    const response = sampleSearch('jfk kennedy', { ...NO_FILTERS, agency: ['defense.gov whs.mil'] }, RESPONSE);
    expect(urls(response)).to.deep.equal(['https://www.esd.whs.mil/c.pdf']);
  });

  it('filters by file type', () => {
    const response = sampleSearch('jfk kennedy', { ...NO_FILTERS, mime_type: 'application/pdf' }, RESPONSE);
    expect(urls(response)).to.deep.equal([
      'https://www.archives.gov/b.pdf',
      'https://www.esd.whs.mil/c.pdf',
    ]);
  });

  it('filters by date range, falling back to the publication date', () => {
    expect(urls(sampleSearch('jfk', { ...NO_FILTERS, date: 'month' }, RESPONSE, NOW)))
      .to.deep.equal(['https://www.archives.gov/a']);
    expect(urls(sampleSearch('jfk', { ...NO_FILTERS, date: 'year' }, RESPONSE, NOW)))
      .to.deep.equal(['https://www.archives.gov/a', 'https://vault.fbi.gov/jfk']);
  });

  it('combines filters', () => {
    const response = sampleSearch('jfk', {
      agency: ['archives.gov'], mime_type: 'text/html', date: 'year',
    }, RESPONSE, NOW);
    expect(urls(response)).to.deep.equal(['https://www.archives.gov/a']);
  });

  it('counts file types and date ranges across all matching results', () => {
    const { aggregations } = sampleSearch('jfk kennedy', { ...NO_FILTERS, date: 'week' }, RESPONSE, NOW).web;
    expect(aggregations).to.deep.equal([
      {
        mime_type: [
          { agg_key: 'application/pdf', doc_count: 2 },
          { agg_key: 'text/html', doc_count: 2 },
        ],
      },
      {
        changed: [
          { agg_key: 'Last Week', doc_count: 0 },
          { agg_key: 'Last Month', doc_count: 1 },
          { agg_key: 'Last Year', doc_count: 2 },
        ],
      },
    ]);
  });
});
