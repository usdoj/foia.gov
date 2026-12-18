import { expect } from 'chai';

import splitHighlights from '../../util/searchgov_highlight';

describe('splitHighlights', () => {
  it('returns an empty list for empty text', () => {
    expect(splitHighlights('')).to.deep.equal([]);
    expect(splitHighlights(null)).to.deep.equal([]);
  });

  it('returns plain text as one part', () => {
    expect(splitHighlights('Warren Commission')).to.deep.equal([
      { text: 'Warren Commission', highlighted: false },
    ]);
  });

  it('splits out highlighted words', () => {
    expect(splitHighlights('President Kennedy in Dallas')).to.deep.equal([
      { text: 'President ', highlighted: false },
      { text: 'Kennedy', highlighted: true },
      { text: ' in Dallas', highlighted: false },
    ]);
  });

  it('handles several highlights', () => {
    expect(splitHighlights('JFK and Kennedy')).to.deep.equal([
      { text: 'JFK', highlighted: true },
      { text: ' and ', highlighted: false },
      { text: 'Kennedy', highlighted: true },
    ]);
  });

  it('drops unmatched markers', () => {
    expect(splitHighlights('JFK records')).to.deep.equal([
      { text: 'JFK records', highlighted: false },
    ]);
  });

  it('keeps markup as plain text', () => {
    expect(splitHighlights('<script>x')).to.deep.equal([
      { text: '<script>', highlighted: false },
      { text: 'x', highlighted: true },
    ]);
  });
});
