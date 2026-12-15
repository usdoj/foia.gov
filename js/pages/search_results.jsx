import React, { useEffect, useState } from 'react';

import { useUrlParams } from '../util/use_url';
import { fetchSearchResults } from '../util/searchgov_api';
import SearchResult from '../components/search_result';
import SearchResultsFilters from '../components/search_results_filters';
import SearchResultsAgencies from '../components/search_results_agencies';
import SearchResultsHelp from '../components/search_results_help';

// Placeholder list. Values are sitelimit domains.
const AGENCY_OPTIONS = [
  { value: 'archives.gov', label: 'National Archives and Records Administration' },
  { value: 'fbi.gov', label: 'Federal Bureau of Investigation' },
  { value: 'cia.gov', label: 'Central Intelligence Agency' },
  { value: 'defense.gov', label: 'Department of Defense' },
];

// Placeholder until we see what the API returns for dates.
const DATE_OPTIONS = [
  { value: '', label: 'Any time' },
  { value: '2017', label: '2017', count: 123 },
  { value: '2018', label: '2018', count: 134 },
  { value: '2019', label: '2019', count: 4 },
  { value: '2022', label: '2022', count: 1 },
  { value: '2025', label: '2025', count: 1 },
  { value: '2026', label: '2026', count: 27 },
];

// Placeholder until we know how to pick agencies for a search.
const LIKELY_AGENCIES = AGENCY_OPTIONS.map((agency) => ({
  label: agency.label,
  url: '/agency-search.html',
}));

const INITIAL_RESULT_COUNT = 4;

const FILE_TYPE_LABELS = {
  'text/html': 'Web page',
  'application/pdf': 'PDF',
};

/**
 * Build filter groups from a SearchGov response.
 *
 * @param {object} response
 */
function buildFilterGroups(response) {
  const aggregations = (response && response.web && response.web.aggregations) || [];
  const mimeTypes = (aggregations.find((agg) => agg.mime_type) || {}).mime_type || [];

  return [
    { name: 'agency', label: 'Agency', options: AGENCY_OPTIONS },
    {
      name: 'mime_type',
      label: 'File type',
      options: mimeTypes.map((bucket) => ({
        value: bucket.agg_key,
        label: FILE_TYPE_LABELS[bucket.agg_key] || bucket.agg_key,
        count: bucket.doc_count,
      })),
    },
    {
      name: 'date',
      label: 'Web Publication Date',
      type: 'radio',
      options: DATE_OPTIONS,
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

  const [status, setStatus] = useState('idle');
  const [response, setResponse] = useState(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!query) {
      setStatus('idle');
      return undefined;
    }

    // Ignore responses for an older query if the user searches again.
    let current = true;
    setStatus('loading');
    setShowAll(false);

    fetchSearchResults({ query })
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
  }, [query]);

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

      {status === 'loading' && <p>Loading results…</p>}

      {status === 'error' && (
        <p>Search is not available right now. Please try again later.</p>
      )}

      {status === 'done' && (
        <div className="foia-component-search-results__layout">
          <aside className="foia-component-search-results__sidebar" aria-label="Filter results">
            <SearchResultsFilters groups={buildFilterGroups(response)} />
          </aside>

          <section
            className="foia-component-search-results__main"
            aria-labelledby="search-results-main-title"
          >
            <h2 className="foia-component-search-results__main-title" id="search-results-main-title">
              Most helpful publicly available options for this topic
            </h2>

            <p className="usa-sr-only">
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
                {visibleResults.map((result) => (
                  <SearchResult key={result.url} result={result} />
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
