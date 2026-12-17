import React, { useEffect, useRef, useState } from 'react';

import { useUrlParams } from '../util/use_url';
import { fetchSearchResults } from '../util/searchgov_api';
import { DATE_RANGES, filtersFromParams, pageParamsFor } from '../util/search_filters';
import SearchResult from '../components/search_result';
import SearchResultsFilters from '../components/search_results_filters';
import SearchResultsAgencies from '../components/search_results_agencies';
import SearchResultsHelp from '../components/search_results_help';

// Placeholder list. Values are sitelimit domains.
const AGENCY_OPTIONS = [
  { value: 'archives.gov', label: 'National Archives and Records Administration' },
  { value: 'fbi.gov', label: 'Federal Bureau of Investigation' },
  { value: 'cia.gov', label: 'Central Intelligence Agency' },
  { value: 'defense.gov whs.mil', label: 'Department of Defense' },
];

// Placeholder until we know how to pick agencies for a search.
const LIKELY_AGENCIES = AGENCY_OPTIONS.map((agency) => ({
  label: agency.label,
  url: '/agency-search.html',
}));

const INITIAL_RESULT_COUNT = 4;

const FILE_TYPES = [
  { value: 'text/html', label: 'Web pages' },
  { value: 'application/pdf', label: 'PDFs' },
];

/**
 * Build filter groups from a SearchGov response.
 *
 * @param {object} response
 */
function buildFilterGroups(response) {
  const aggregations = (response && response.web && response.web.aggregations) || [];
  const countFor = (field, key) => {
    const buckets = (aggregations.find((agg) => agg[field]) || {})[field] || [];
    const bucket = buckets.find((item) => item.agg_key === key);
    return bucket ? bucket.doc_count : undefined;
  };

  return [
    { name: 'agency', label: 'Agency', options: AGENCY_OPTIONS },
    {
      name: 'mime_type',
      label: 'File type',
      type: 'radio',
      options: [
        { value: '', label: 'Both' },
        ...FILE_TYPES.map((type) => ({
          ...type,
          count: countFor('mime_type', type.value),
        })),
      ],
    },
    {
      name: 'date',
      label: 'Last updated',
      type: 'radio',
      options: [
        { value: '', label: 'Any time' },
        ...Object.keys(DATE_RANGES).map((range) => ({
          value: range,
          label: DATE_RANGES[range].label,
          count: countFor('changed', DATE_RANGES[range].aggKey),
        })),
      ],
    },
  ];
}

/**
 * Search results page.
 *
 * Shows SearchGov results for the ?query= URL parameter.
 */
function SearchResultsPage() {
  const params = useUrlParams();
  const query = (params.get('query') || '').trim();
  const filters = filtersFromParams(params);
  const searchKey = pageParamsFor(query, filters).toString();

  const [status, setStatus] = useState('idle');
  const [response, setResponse] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const firstHiddenRef = useRef(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(searchKey);
    const currentQuery = searchParams.get('query');
    if (!currentQuery) {
      setStatus('idle');
      return undefined;
    }

    // Ignore responses for an older query if the user searches again.
    let current = true;
    setStatus('loading');
    setShowAll(false);

    fetchSearchResults({ query: currentQuery, filters: filtersFromParams(searchParams) })
      .then((data) => {
        if (!current) return;
        // Routed queries send the user straight to a page.
        if (data.route_to) {
          window.location.assign(data.route_to);
          return;
        }
        setResponse(data);
        setStatus('done');
      })
      .catch(() => {
        if (current) setStatus('error');
      });

    return () => {
      current = false;
    };
  }, [searchKey]);

  // "See all" disappears on click, so move focus to the first result it revealed.
  useEffect(() => {
    if (showAll && firstHiddenRef.current) {
      firstHiddenRef.current.querySelector('a').focus();
    }
  }, [showAll]);

  // Push without scrolling so the filter the user just clicked stays in view.
  const updateFilters = (nextFilters) => {
    window.history.pushState(null, '', `/search-results.html?${pageParamsFor(query, nextFilters)}`);
    window.dispatchEvent(new Event('useUrl'));
  };

  const bestBets = (response && response.text_best_bets) || [];
  const bestBetUrls = bestBets.map((bet) => bet.url);
  const results = ((response && response.web && response.web.results) || [])
    .filter((result) => !bestBetUrls.includes(result.url));
  const total = (response && response.web && response.web.total) || 0;
  const visibleResults = showAll ? results : results.slice(0, INITIAL_RESULT_COUNT);

  return (
    <div className="foia-component-search-results">
      <form
        className="foia-component-search-results__form"
        action="/search-results.html"
        method="get"
        role="search"
      >
        <label className="foia-component-search-results__label" htmlFor="search-results-query">
          Search public records
        </label>
        <div className="foia-component-search-results__field">
          <input
            className="foia-component-search-results__input"
            id="search-results-query"
            type="search"
            name="query"
            defaultValue={query}
            maxLength="128"
          />
          <button className="usa-button foia-component-search-results__button" type="submit">
            Search
          </button>
        </div>
      </form>

      {status === 'idle' && <p>Enter a search term to find public records.</p>}

      {status === 'loading' && !response && <p>Loading results…</p>}

      {status === 'error' && (
        <p role="alert">Search is not available right now. Please try again later.</p>
      )}

      {response && status !== 'idle' && status !== 'error' && (
        <div className="foia-component-search-results__layout">
          <aside className="foia-component-search-results__sidebar" aria-label="Filter results">
            <SearchResultsFilters
              groups={buildFilterGroups(response)}
              values={filters}
              onChange={(name, value) => updateFilters({ ...filters, [name]: value })}
              onClearAll={() => updateFilters({ agency: [], mime_type: '', date: '' })}
            />
          </aside>

          <section
            className="foia-component-search-results__main"
            aria-labelledby="search-results-main-title"
            aria-busy={status === 'loading'}
          >
            <h2 className="foia-component-search-results__main-title" id="search-results-main-title">
              Most helpful publicly available options for this topic
            </h2>

            <p className="usa-sr-only" role="status">
              {total.toLocaleString()}
              {' '}
              {total === 1 ? 'result' : 'results'}
              {' for '}
              {query}
            </p>

            {bestBets.length > 0 || results.length > 0 ? (
              <ul className="foia-component-search-results__list">
                {bestBets.map((bet) => (
                  <SearchResult
                    key={`best-bet-${bet.id}`}
                    result={{ title: bet.title, url: bet.url, snippet: bet.description }}
                  />
                ))}
                {visibleResults.map((result, index) => (
                  <SearchResult
                    key={result.url}
                    result={result}
                    ref={index === INITIAL_RESULT_COUNT ? firstHiddenRef : null}
                  />
                ))}
              </ul>
            ) : (
              <p>
                No results found. Try fewer or broader search terms.
              </p>
            )}

            {!showAll && results.length > INITIAL_RESULT_COUNT && (
              <button
                type="button"
                className="usa-button foia-component-search-results__see-all"
                onClick={() => setShowAll(true)}
              >
                {`See all ${total.toLocaleString()} results`}
                <span aria-hidden="true">→</span>
              </button>
            )}

            <SearchResultsAgencies agencies={LIKELY_AGENCIES} />

            <SearchResultsHelp />

            <p className="foia-component-search-results__powered-by">Powered by SearchGov</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default SearchResultsPage;
