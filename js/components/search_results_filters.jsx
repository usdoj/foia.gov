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
 * One filter group: radios or checkboxes.
 *
 * A group with `search` gets a box that searches every option. A group with
 * `visibleCount` shows only that many options, plus any that are checked,
 * until "Show more" is clicked.
 */
function FilterGroup({ group, value, onChange }) {
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState(false);
  const isRadio = group.type === 'radio';
  const searching = Boolean(group.search) && text.trim() !== '';
  const isChecked = (option) => (isRadio
    ? (value || '') === option.value
    : (value || []).includes(option.value));

  const allOptions = searching ? group.search.find(text) : group.options;
  const shortList = !searching && group.visibleCount
    ? allOptions.filter((option, index) => index < group.visibleCount || isChecked(option))
    : allOptions;
  const hiddenCount = allOptions.length - shortList.length;
  const options = expanded ? allOptions : shortList;

  const toggle = (optionValue) => {
    const current = value || [];
    onChange(current.includes(optionValue)
      ? current.filter((selectedValue) => selectedValue !== optionValue)
      : [...current, optionValue]);
  };

  const searchId = `filter-${group.name}-search`;

  return (
    <fieldset className="foia-component-search-filters__group">
      <legend className="foia-component-search-filters__legend">{group.label}</legend>

      {group.search && (
        <div className="foia-component-search-filters__search">
          <label className="usa-sr-only" htmlFor={searchId}>{group.search.label}</label>
          <input
            className="foia-component-search-filters__search-input"
            id={searchId}
            type="search"
            placeholder={group.search.label}
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
      )}

      {searching && (
        <p className="usa-sr-only" role="status">
          {`${options.length} ${options.length === 1 ? 'match' : 'matches'}`}
        </p>
      )}

      {searching && options.length === 0 && (
        <p className="foia-component-search-filters__empty">{group.search.noMatches}</p>
      )}

      <ul className="usa-unstyled-list foia-component-search-filters__options">
        {options.map((option) => {
          const id = optionId(group, option);
          const checked = isChecked(option);
          return (
            <li key={option.value} className="foia-component-search-filters__option">
              <input
                type={isRadio ? 'radio' : 'checkbox'}
                id={id}
                name={group.name}
                value={option.value}
                checked={checked}
                onChange={() => (isRadio ? onChange(option.value) : toggle(option.value))}
              />
              <label htmlFor={id}>
                {option.label}
              </label>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 && (
        <button
          type="button"
          className="button-as-link foia-component-search-filters__more"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <span aria-hidden="true">{expanded ? '−' : '+'}</span>
          {expanded ? 'Show fewer' : `Show ${hiddenCount} more`}
        </button>
      )}
    </fieldset>
  );
}

const optionShape = PropTypes.shape({
  value: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
});

const groupShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['checkbox', 'radio']),
  options: PropTypes.arrayOf(optionShape).isRequired,
  visibleCount: PropTypes.number,
  search: PropTypes.shape({
    label: PropTypes.string.isRequired,
    noMatches: PropTypes.string.isRequired,
    // Returns the options matching the typed text.
    find: PropTypes.func.isRequired,
  }),
});

FilterGroup.propTypes = {
  group: groupShape.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  onChange: PropTypes.func.isRequired,
};

FilterGroup.defaultProps = {
  value: undefined,
};

/**
 * Filter sidebar for the search results page.
 *
 * On small screens the filters collapse behind a "Filter results" toggle.
 */
function SearchResultsFilters({
  groups, values, onChange, onClearAll,
}) {
  const [open, setOpen] = useState(false);
  // Bumped by "Clear all" so each group starts over, search text included.
  const [resetCount, setResetCount] = useState(0);
  const collapsible = useMediaQuery(COLLAPSIBLE_QUERY);
  const titleRef = useRef(null);

  const selectedCount = groups.reduce((count, group) => {
    const value = values[group.name];
    if (Array.isArray(value)) return count + value.length;
    return count + (value ? 1 : 0);
  }, 0);
  const hasSelection = selectedCount > 0;

  // The button disappears on click, so move focus somewhere predictable.
  const clearAll = () => {
    onClearAll();
    setResetCount(resetCount + 1);
    titleRef.current.focus();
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
              {hasSelection && (
                <>
                  <span aria-hidden="true">{` (${selectedCount})`}</span>
                  <span className="usa-sr-only">{`, ${selectedCount} selected`}</span>
                </>
              )}
            </button>
          ) : 'Filter results'}
        </h2>
        {hasSelection && (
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
          <FilterGroup
            key={`${group.name}-${resetCount}`}
            group={group}
            value={values[group.name]}
            onChange={(value) => onChange(group.name, value)}
          />
        ))}
      </div>
    </div>
  );
}

SearchResultsFilters.propTypes = {
  groups: PropTypes.arrayOf(groupShape).isRequired,
  // Checkbox groups hold an array of values; radio groups hold one value.
  values: PropTypes.objectOf(PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.arrayOf(PropTypes.string),
  ])).isRequired,
  onChange: PropTypes.func.isRequired,
  onClearAll: PropTypes.func.isRequired,
};

export default SearchResultsFilters;
