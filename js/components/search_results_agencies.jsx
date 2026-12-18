import React from 'react';
import PropTypes from 'prop-types';

function SearchResultsAgencies({ agencies }) {
  if (agencies.length === 0) return null;

  return (
    <section
      className="foia-component-search-agencies"
      aria-labelledby="search-agencies-title"
    >
      <h2 className="foia-component-search-agencies__title" id="search-agencies-title">
        Agencies most likely to hold these records
      </h2>
      <ul className="foia-component-search-agencies__list">
        {agencies.map((agency) => (
          <li key={agency.label} className="foia-component-search-agencies__item">
            <a className="foia-component-search-agencies__link" href={agency.url}>
              {agency.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

SearchResultsAgencies.propTypes = {
  agencies: PropTypes.arrayOf(PropTypes.shape({
    label: PropTypes.string.isRequired,
    url: PropTypes.string.isRequired,
  })).isRequired,
};

export default SearchResultsAgencies;
