import React from 'react';
import PropTypes from 'prop-types';

/**
 * Placeholder result cards shown while results load. Hidden from screen
 * readers, which hear "Loading results" from the page's status message.
 */
function SearchResultsSkeleton({ count }) {
  return (
    <ul className="foia-component-search-results__list foia-component-search-skeleton" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="foia-component-search-result">
          <div className="foia-component-search-result__image">
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__image" />
          </div>
          <div className="foia-component-search-result__body">
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__title" />
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__line" />
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__line" />
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__line foia-component-search-skeleton__line--short" />
            <span className="foia-component-search-skeleton__block foia-component-search-skeleton__tag" />
          </div>
        </li>
      ))}
    </ul>
  );
}

SearchResultsSkeleton.propTypes = {
  count: PropTypes.number.isRequired,
};

export default SearchResultsSkeleton;
