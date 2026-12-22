import { expect } from 'chai';

import { CLICK_MODULES, clickUrl, sendClick } from '../../util/searchgov_api';

const CLICK = {
  query: 'jfk files',
  url: 'https://www.archives.gov/research/jfk',
  position: 21,
  module: CLICK_MODULES.web,
};

describe('searchgov_api', () => {
  describe('clickUrl', () => {
    it('puts every Clicks API parameter in the query string', () => {
      const url = new URL(clickUrl(CLICK, 'KEY'));
      expect(`${url.origin}${url.pathname}`).to.equal('https://api.gsa.gov/technology/searchgov/v2/clicks/');
      expect(Object.fromEntries(url.searchParams)).to.deep.equal({
        affiliate: 'foia.gov',
        access_key: 'KEY',
        query: 'jfk files',
        url: 'https://www.archives.gov/research/jfk',
        position: '21',
        module_code: 'I14Y',
      });
    });

    it('uses BOOS for best bets', () => {
      const url = new URL(clickUrl({ ...CLICK, module: CLICK_MODULES.bestBet }, 'KEY'));
      expect(url.searchParams.get('module_code')).to.equal('BOOS');
    });

    it('uses QRTD for routed queries', () => {
      const url = new URL(clickUrl({ ...CLICK, module: CLICK_MODULES.routed }, 'KEY'));
      expect(url.searchParams.get('module_code')).to.equal('QRTD');
    });
  });

  describe('sendClick', () => {
    it('sends nothing without an access key', () => {
      expect(sendClick(CLICK)).to.equal(false);
    });
  });
});
