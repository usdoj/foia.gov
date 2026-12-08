import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

/**
 * Filter sidebar for the search results page.
 */
function SearchResultsFilters({ groups }) {
  const [selected, setSelected] = useState([]);
  const titleRef = useRef(null);

  // The button disappears on click, so move focus somewhere predictable.
  const clearAll = () => {
    setSelected([]);
    titleRef.current.focus();
  };

  const toggle = (id) => {
    setSelected((current) => (
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    ));
  };

  return (
    <div className="foia-component-search-filters">
      <div className="foia-component-search-filters__header">
        <h2 className="foia-component-search-filters__title" ref={titleRef} tabIndex="-1">
          Filter results
        </h2>
        {selected.length > 0 && (
          <button
            type="button"
            className="button-as-link foia-component-search-filters__clear"
            onClick={clearAll}
          >
            Clear all
          </button>
        )}
      </div>

      {groups.map((group) => (
        <fieldset key={group.name} className="foia-component-search-filters__group">
          <legend className="foia-component-search-filters__legend">{group.label}</legend>
          <ul className="usa-unstyled-list foia-component-search-filters__options">
            {group.options.map((option) => {
              const id = `filter-${group.name}-${option.value}`.replace(/[^a-z0-9-]/gi, '-');
              return (
                <li key={option.value} className="foia-component-search-filters__option">
                  <input
                    type="checkbox"
                    id={id}
                    name={group.name}
                    value={option.value}
                    checked={selected.includes(id)}
                    onChange={() => toggle(id)}
                  />
                  <label htmlFor={id}>
                    {option.label}
                    {typeof option.count === 'number' && ` (${option.count.toLocaleString()})`}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}
    </div>
  );
}

SearchResultsFilters.propTypes = {
  groups: PropTypes.arrayOf(PropTypes.shape({
    name: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    options: PropTypes.arrayOf(PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      count: PropTypes.number,
    })).isRequired,
  })).isRequired,
};

export default SearchResultsFilters;
