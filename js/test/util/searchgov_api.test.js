import { expect } from 'chai';
// @ts-ignore
import settings from 'settings';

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
      const url = new URL(clickUrl(CLICK));
      expect(`${url.origin}${url.pathname}`).to.equal(`${settings.api.searchApiBaseURL}/clicks/`);
      expect(Object.fromEntries(url.searchParams)).to.deep.equal({
        affiliate: 'foia.gov',
        api_key: settings.api.apiProxyKey,
        query: 'jfk files',
        url: 'https://www.archives.gov/research/jfk',
        position: '21',
        module_code: 'I14Y',
      });
    });

    it('uses BOOS for best bets', () => {
      const url = new URL(clickUrl({ ...CLICK, module: CLICK_MODULES.bestBet }));
      expect(url.searchParams.get('module_code')).to.equal('BOOS');
    });

    it('uses QRTD for routed queries', () => {
      const url = new URL(clickUrl({ ...CLICK, module: CLICK_MODULES.routed }));
      expect(url.searchParams.get('module_code')).to.equal('QRTD');
    });
  });

  describe('sendClick', () => {
    it('sends nothing when the browser has no sendBeacon', () => {
      expect(sendClick(CLICK)).to.equal(false);
    });
  });
});
