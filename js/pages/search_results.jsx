import React, { useEffect, useRef, useState } from 'react';

import { useUrlParams } from '../util/use_url';
import { fetchSearchResults } from '../util/searchgov_api';
import { DATE_RANGES, filtersFromParams, pageParamsFor } from '../util/search_filters';
import SearchResult from '../components/search_result';
import SearchResultsFilters from '../components/search_results_filters';
import SearchResultsAgencies from '../components/search_results_agencies';
import SearchResultsHelp from '../components/search_results_help';
import SearchResultsPager from '../components/search_results_pager';
import { agencyById } from '../util/search_agencies';
import {
  RESULTS_PER_PAGE, lastPage, offsetFor, pageFromParams,
} from '../util/search_paging';

// Placeholder until design picks which agencies to list.
const AGENCY_OPTIONS = [
  'national-archives-and-records-administration',
  'federal-bureau-of-investigation',
  'central-intelligence-agency',
  'department-of-defense',
].map(agencyById).map((agency) => ({ value: agency.id, label: agency.name }));

// Placeholder until we know how to pick agencies for a search.
const LIKELY_AGENCIES = AGENCY_OPTIONS.map((agency) => ({
  label: agency.label,
  url: '/agency-search.html',
}));

const FILE_TYPES = [
  { value: 'text/html', label: 'Web pages' },
  { value: 'application/pdf', label: 'PDFs' },
];

const INITIAL_RESULT_COUNT = 4;

const FILTER_GROUPS = [
  { name: 'agency', label: 'Agency', options: AGENCY_OPTIONS },
  {
    name: 'mime_type',
    label: 'File type',
    type: 'radio',
    options: [{ value: '', label: 'Both' }, ...FILE_TYPES],
  },
  {
    name: 'date',
    label: 'Last updated',
    type: 'radio',
    options: [
      { value: '', label: 'Any time' },
      ...Object.keys(DATE_RANGES).map((range) => ({ value: range, label: DATE_RANGES[range].label })),
    ],
  },
];

/**
 * Search results page.
 *
 * Shows SearchGov results for the ?query= URL parameter.
 */
function SearchResultsPage() {
  const params = useUrlParams();
  const query = (params.get('query') || '').trim();
  const filters = filtersFromParams(params);
  const page = pageFromParams(params);
  const filterKey = pageParamsFor(query, filters).toString();
  const searchKey = pageParamsFor(query, filters, page).toString();

  const [status, setStatus] = useState('idle');
  const [response, setResponse] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const firstHiddenRef = useRef(null);
  const headingRef = useRef(null);
  const focusResultsRef = useRef(false);

  // A new search or filter starts collapsed again; changing pages doesn't.
  useEffect(() => {
    setShowAll(false);
  }, [filterKey]);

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

    const currentPage = pageFromParams(searchParams);
    fetchSearchResults({
      query: currentQuery,
      filters: filtersFromParams(searchParams),
      offset: offsetFor(currentPage),
      limit: RESULTS_PER_PAGE,
    })
      .then((data) => {
        if (!current) return;
        // Routed queries send the user straight to a page.
        if (data.route_to) {
          window.location.assign(data.route_to);
          return;
        }
        // Past the last page, e.g. an old link: go to the last page instead.
        const last = lastPage((data.web && data.web.total) || 0);
        if (currentPage > last) {
          searchParams.set('page', String(last));
          if (last === 1) searchParams.delete('page');
          window.history.replaceState(null, '', `/search-results.html?${searchParams}`);
          window.dispatchEvent(new Event('useUrl'));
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

  // After a page link, move focus to the top of the new results.
  useEffect(() => {
    if (status === 'done' && focusResultsRef.current && headingRef.current) {
      focusResultsRef.current = false;
      headingRef.current.focus();
    }
  }, [status, searchKey]);

  // Push without scrolling so the filter the user just clicked stays in view.
  const updateFilters = (nextFilters) => {
    window.history.pushState(null, '', `/search-results.html?${pageParamsFor(query, nextFilters)}`);
    window.dispatchEvent(new Event('useUrl'));
  };

  const pageHref = (nextPage) => `/search-results.html?${pageParamsFor(query, filters, nextPage)}`;

  const goToPage = (nextPage) => {
    focusResultsRef.current = true;
    window.history.pushState(null, '', pageHref(nextPage));
    window.dispatchEvent(new Event('useUrl'));
  };

  const bestBets = (page === 1 && response && response.text_best_bets) || [];
  const bestBetUrls = bestBets.map((bet) => bet.url);
  const results = ((response && response.web && response.web.results) || [])
    .filter((result) => !bestBetUrls.includes(result.url));
  const total = (response && response.web && response.web.total) || 0;
  const expanded = showAll || page > 1;
  const visibleResults = expanded ? results : results.slice(0, INITIAL_RESULT_COUNT);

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
              groups={FILTER_GROUPS}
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
            <h2
              className="foia-component-search-results__main-title"
              id="search-results-main-title"
              ref={headingRef}
              tabIndex="-1"
            >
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

            {!expanded && results.length > INITIAL_RESULT_COUNT && (
              <button
                type="button"
                className="usa-button foia-component-search-results__see-all"
                onClick={() => setShowAll(true)}
              >
                {`See all ${total.toLocaleString()} results`}
                <span aria-hidden="true">→</span>
              </button>
            )}

            {expanded && (
              <SearchResultsPager
                current={page}
                last={lastPage(total)}
                hrefFor={pageHref}
                onNavigate={goToPage}
              />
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
