import { expect } from 'chai';

import {
  MAX_PAGE, batchOffset, lastPage, offsetFor, pageFromParams, pageWindow,
} from '../../util/search_paging';
import { pageParamsFor } from '../../util/search_filters';

const NO_FILTERS = { agency: [], mime_type: '', date: '' };
const pageOf = (query) => pageFromParams(new URLSearchParams(query));

describe('search paging', () => {
  it('stops at page 100, the last one SearchGov can return', () => {
    expect(MAX_PAGE).to.equal(100);
    expect(offsetFor(MAX_PAGE)).to.equal(990);
  });

  describe('pageFromParams', () => {
    it('reads the page number', () => {
      expect(pageOf('page=3')).to.equal(3);
    });

    it('defaults to page 1 for missing or bad values', () => {
      expect(pageOf('')).to.equal(1);
      expect(pageOf('page=0')).to.equal(1);
      expect(pageOf('page=-2')).to.equal(1);
      expect(pageOf('page=2.5')).to.equal(1);
      expect(pageOf('page=abc')).to.equal(1);
    });

    it('caps the page at MAX_PAGE', () => {
      expect(pageOf('page=999')).to.equal(MAX_PAGE);
    });
  });

  it('turns pages into API offsets', () => {
    expect(offsetFor(1)).to.equal(0);
    expect(offsetFor(2)).to.equal(10);
  });

  describe('batchOffset', () => {
    it('puts pages 1 to 5 in the first batch of 50, 6 to 10 in the next', () => {
      expect([1, 2, 5].map(batchOffset)).to.deep.equal([0, 0, 0]);
      expect([6, 10].map(batchOffset)).to.deep.equal([50, 50]);
      expect(batchOffset(11)).to.equal(100);
    });

    it('keeps the last page within the API offset limit', () => {
      expect(batchOffset(MAX_PAGE)).to.equal(950);
    });
  });

  describe('lastPage', () => {
    it('counts pages of 10', () => {
      expect(lastPage(0)).to.equal(1);
      expect(lastPage(10)).to.equal(1);
      expect(lastPage(11)).to.equal(2);
    });

    it('stops at MAX_PAGE for big result counts', () => {
      expect(lastPage(9229)).to.equal(MAX_PAGE);
    });
  });

  describe('pageWindow', () => {
    it('lists every page when there are few', () => {
      expect(pageWindow(1, 5)).to.deep.equal([1, 2, 3, 4, 5]);
    });

    it('shows the first pages near the start', () => {
      expect(pageWindow(1, 50)).to.deep.equal([1, 2, 3, 4, 'gap', 50]);
    });

    it('shows neighbors in the middle', () => {
      expect(pageWindow(10, 50)).to.deep.equal([1, 'gap', 9, 10, 11, 'gap', 50]);
    });

    it('shows the last pages near the end', () => {
      expect(pageWindow(50, 50)).to.deep.equal([1, 'gap', 47, 48, 49, 50]);
    });

    it('shows a single skipped page instead of a gap', () => {
      expect(pageWindow(4, 50)).to.deep.equal([1, 2, 3, 4, 5, 'gap', 50]);
    });
  });

  describe('page URLs', () => {
    it('leaves page 1 out of the URL', () => {
      expect(pageParamsFor('jfk', NO_FILTERS, 1).toString()).to.equal('query=jfk');
    });

    it('adds later pages after the filters', () => {
      const filters = { ...NO_FILTERS, mime_type: 'application/pdf' };
      expect(pageParamsFor('jfk', filters, 3).toString())
        .to.equal('query=jfk&mime_type=application%2Fpdf&page=3');
    });

    it('starts over at page 1 when filters change', () => {
      expect(pageParamsFor('jfk', { ...NO_FILTERS, date: 'month' }).has('page')).to.equal(false);
    });
  });
});
