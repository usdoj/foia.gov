import React from 'react';
import PropTypes from 'prop-types';

import { pageWindow } from '../util/search_paging';

const ITEM = 'foia-component-pager__page-number';
const LINK = 'foia-component-pager__page-number-link';

/**
 * Page links for search results. Uses the site's pager styles.
 *
 * Links are real URLs so they work without JavaScript and in new tabs;
 * plain clicks go to onNavigate instead.
 */
function SearchResultsPager({
  current, last, hrefFor, onNavigate,
}) {
  if (last <= 1) return null;

  const linkProps = (page) => ({
    href: hrefFor(page),
    onClick: (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      onNavigate(page);
    },
  });

  return (
    <nav className="foia-component-pager" aria-label="Search results pages">
      <ul className="foia-component-pager__list">
        {current > 1 && (
          <li className={`${ITEM} ${ITEM}--previous`}>
            <a className={LINK} rel="prev" {...linkProps(current - 1)}>
              <span className="foia-component-search-results__pager-label">Previous</span>
              <span className="usa-sr-only"> page</span>
            </a>
          </li>
        )}

        {pageWindow(current, last).map((page, index) => (page === 'gap' ? (
          // eslint-disable-next-line react/no-array-index-key
          <li key={`gap-${index}`} className="foia-component-pager__elipses" aria-hidden="true">
            …
          </li>
        ) : (
          <li key={page} className={`${ITEM}${page === current ? ` ${ITEM}--current` : ''}`}>
            <a
              className={LINK}
              aria-current={page === current ? 'page' : undefined}
              {...linkProps(page)}
            >
              <span className="usa-sr-only">Page </span>
              {page}
            </a>
          </li>
        )))}

        {current < last && (
          <li className={`${ITEM} ${ITEM}--next`}>
            <a className={LINK} rel="next" {...linkProps(current + 1)}>
              <span className="foia-component-search-results__pager-label">Next</span>
              <span className="usa-sr-only"> page</span>
            </a>
          </li>
        )}
      </ul>
    </nav>
  );
}

SearchResultsPager.propTypes = {
  current: PropTypes.number.isRequired,
  last: PropTypes.number.isRequired,
  hrefFor: PropTypes.func.isRequired,
  onNavigate: PropTypes.func.isRequired,
};

export default SearchResultsPager;
