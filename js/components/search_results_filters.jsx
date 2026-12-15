import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

// Matches $medium-large-screen, where the sidebar stacks above the results.
const COLLAPSIBLE_QUERY = '(max-width: 799px)';

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addListener(update);
    return () => list.removeListener(update);
  }, [query]);

  return matches;
}

function optionId(group, option) {
  return `filter-${group.name}-${option.value || 'any'}`.replace(/[^a-z0-9-]/gi, '-');
}

/**
 * Filter sidebar for the search results page.
 *
 * On small screens the filters collapse behind a "Filter results" toggle.
 */
function SearchResultsFilters({ groups }) {
  const [selected, setSelected] = useState([]);
  const [open, setOpen] = useState(false);
  const collapsible = useMediaQuery(COLLAPSIBLE_QUERY);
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

  // Radio groups hold one value. Picking the empty value clears the group.
  const choose = (groupIds, id, value) => {
    setSelected((current) => [
      ...current.filter((selectedId) => !groupIds.includes(selectedId)),
      ...(value ? [id] : []),
    ]);
  };

  return (
    <div
      className={`foia-component-search-filters${
        collapsible ? ' foia-component-search-filters--collapsible' : ''}`}
    >
      <div className="foia-component-search-filters__header">
        <h2 className="foia-component-search-filters__title" ref={titleRef} tabIndex="-1">
          {collapsible ? (
            <button
              type="button"
              className="foia-component-search-filters__toggle"
              aria-expanded={open}
              aria-controls="search-filters-panel"
              onClick={() => setOpen(!open)}
            >
              Filter results
            </button>
          ) : 'Filter results'}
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
        {collapsible && (
          <span className="foia-component-search-filters__toggle-icon" aria-hidden="true">
            {open ? '−' : '+'}
          </span>
        )}
      </div>

      <div
        id="search-filters-panel"
        className="foia-component-search-filters__panel"
        hidden={collapsible && !open}
      >
        {groups.map((group) => (
          <fieldset key={group.name} className="foia-component-search-filters__group">
            <legend className="foia-component-search-filters__legend">{group.label}</legend>
            <ul className="usa-unstyled-list foia-component-search-filters__options">
              {group.options.map((option) => {
                const id = optionId(group, option);
                const isRadio = group.type === 'radio';
                const groupIds = group.options.map((groupOption) => optionId(group, groupOption));
                const checked = isRadio && !option.value
                  ? !groupIds.some((groupId) => selected.includes(groupId))
                  : selected.includes(id);
                return (
                  <li key={option.value} className="foia-component-search-filters__option">
                    <input
                      type={isRadio ? 'radio' : 'checkbox'}
                      id={id}
                      name={group.name}
                      value={option.value}
                      checked={checked}
                      onChange={() => (
                        isRadio ? choose(groupIds, id, option.value) : toggle(id)
                      )}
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
    </div>
  );
}

SearchResultsFilters.propTypes = {
  groups: PropTypes.arrayOf(PropTypes.shape({
    name: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    type: PropTypes.oneOf(['checkbox', 'radio']),
    options: PropTypes.arrayOf(PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      count: PropTypes.number,
    })).isRequired,
  })).isRequired,
};

export default SearchResultsFilters;
