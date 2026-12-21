import React, { useEffect, useRef, useState } from 'react';

import { useUrlParams } from '../util/use_url';
import {
  CLICK_MODULES, TOO_LONG, fetchSearchResults, sendClick,
} from '../util/searchgov_api';
import { DATE_RANGES, filtersFromParams, pageParamsFor } from '../util/search_filters';
import SearchResult from '../components/search_result';
import SearchResultsFilters from '../components/search_results_filters';
import SearchResultsAgencies from '../components/search_results_agencies';
import SearchResultsHelp from '../components/search_results_help';
import SearchResultsPager from '../components/search_results_pager';
import SearchResultsSkeleton from '../components/search_results_skeleton';
import { agenciesInResults, agencyById, searchAgencies } from '../util/search_agencies';
import { fetchAgencyLinks } from '../util/foia_agency_links';
import {
  BATCH_SIZE, RESULTS_PER_PAGE, batchOffset, lastPage, offsetFor, pageFromParams,
} from '../util/search_paging';

const AGENCY_VISIBLE_COUNT = 5;

const LIKELY_AGENCY_COUNT = 4;

// Agencies to look up, since some have no FOIA.gov page.
const LIKELY_AGENCY_CANDIDATES = 10;

const toOption = (agency) => ({ value: agency.id, label: agency.name });

const FILE_TYPES = [
  { value: 'text/html', label: 'Web pages' },
  { value: 'application/pdf', label: 'PDFs' },
];

/**
 * Agency options: the agencies in the results, after any picked agencies
 * that aren't among them.
 *
 * @param {object[]} found Agencies from agenciesInResults
 * @param {string[]} picked Agency ids in the URL
 */
function agencyGroup(found, picked) {
  const foundIds = found.map((agency) => agency.id);
  const pickedElsewhere = picked
    .filter((id) => !foundIds.includes(id))
    .map(agencyById)
    .filter(Boolean);
  return {
    name: 'agency',
    label: 'Agency',
    options: [...pickedElsewhere, ...found].map(toOption),
    visibleCount: AGENCY_VISIBLE_COUNT,
    search: {
      label: 'Search agencies',
      noMatches: 'No agencies match.',
      find: (text) => searchAgencies(text).map(toOption),
    },
  };
}

const OTHER_FILTER_GROUPS = [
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
  // Pages in the same batch share one request, so paging within it doesn't refetch.
  const batch = batchOffset(page);
  const fetchKey = `${filterKey}&batch=${batch}`;

  const [status, setStatus] = useState('idle');
  const [response, setResponse] = useState(null);
  const [responseOffset, setResponseOffset] = useState(0);
  // Agencies in the results, kept while agencies are picked so the list doesn't shrink.
  const [foundAgencies, setFoundAgencies] = useState({ key: null, agencies: [] });
  const [agencyLinks, setAgencyLinks] = useState({ key: null, links: [] });
  const [showAll, setShowAll] = useState(false);
  const pagerRef = useRef(null);
  const headingRef = useRef(null);
  const focusResultsRef = useRef(false);

  // A new search or filter starts collapsed again; changing pages doesn't.
  useEffect(() => {
    setShowAll(false);
  }, [filterKey]);

  useEffect(() => {
    const searchParams = new URLSearchParams(fetchKey);
    const currentOffset = Number(searchParams.get('batch'));
    searchParams.delete('batch');
    const currentQuery = searchParams.get('query');
    if (!currentQuery) {
      setStatus('idle');
      return undefined;
    }

    // Ignore responses for an older query if the user searches again.
    let current = true;
    setStatus('loading');

    const currentFilters = filtersFromParams(searchParams);
    fetchSearchResults({
      query: currentQuery,
      filters: currentFilters,
      offset: currentOffset,
      limit: BATCH_SIZE,
    })
      .then((data) => {
        if (!current) return;
        // Routed queries send the user straight to a page.
        if (data.route_to) {
          sendClick({
            query: currentQuery, url: data.route_to, position: 1, module: CLICK_MODULES.routed,
          });
          window.location.assign(data.route_to);
          return;
        }
        if (currentFilters.agency.length === 0) {
          const key = pageParamsFor(currentQuery, currentFilters).toString();
          setFoundAgencies((found) => (currentOffset === 0 || found.key !== key
            ? { key, agencies: agenciesInResults((data.web && data.web.results) || []) }
            : found));
        }
        setResponse(data);
        setResponseOffset(currentOffset);
        setStatus('done');
      })
      .catch((error) => {
        if (!current) return;
        // Keep the filters on screen so agencies can be unpicked.
        if (error.code === TOO_LONG) {
          setResponse({ web: { results: [], total: 0 } });
          setResponseOffset(currentOffset);
          setStatus('too-long');
          return;
        }
        setStatus('error');
      });

    return () => {
      current = false;
    };
  }, [fetchKey]);

  // Past the last page, e.g. an old link: go to the last page instead.
  useEffect(() => {
    if (status !== 'done' || !response) return;
    const last = lastPage((response.web && response.web.total) || 0);
    if (page <= last) return;
    window.history.replaceState(null, '', `/search-results.html?${pageParamsFor(query, filters, last)}`);
    window.dispatchEvent(new Event('useUrl'));
  }, [status, response, page]);

  useEffect(() => {
    const { key, agencies: found } = foundAgencies;
    if (!key) return undefined;

    let current = true;
    const candidates = found.slice(0, LIKELY_AGENCY_CANDIDATES);
    // Without the FOIA API there are no pages to link to, so the section is hidden.
    fetchAgencyLinks(candidates, LIKELY_AGENCY_COUNT)
      .catch(() => [])
      .then((links) => {
        if (current) setAgencyLinks({ key, links });
      });

    return () => {
      current = false;
    };
  }, [foundAgencies]);

  // "See all" disappears on click, so move focus to the page links that replace it.
  useEffect(() => {
    const link = showAll && pagerRef.current && pagerRef.current.querySelector('a[rel=next], a');
    if (link) link.focus();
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
  const pageStart = offsetFor(page) - responseOffset;
  const results = ((response && response.web && response.web.results) || [])
    .slice(pageStart, pageStart + RESULTS_PER_PAGE)
    // Position is the result's rank in SearchGov's results, for the Clicks API.
    .map((result, index) => ({ result, position: offsetFor(page) + index + 1 }))
    .filter(({ result }) => !bestBetUrls.includes(result.url));
  const agencyKey = pageParamsFor(query, { ...filters, agency: [] }).toString();
  const agencies = foundAgencies.key === agencyKey ? foundAgencies.agencies : [];
  const likelyAgencies = agencyLinks.key === agencyKey ? agencyLinks.links : [];
  const total = (response && response.web && response.web.total) || 0;
  const expanded = showAll || page > 1;
  const loading = status === 'loading';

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

      {loading && !response && (
        <>
          <p className="usa-sr-only" role="status">Loading results</p>
          <SearchResultsSkeleton count={RESULTS_PER_PAGE} />
        </>
      )}

      {status === 'error' && (
        <p role="alert">Search is not available right now. Please try again later.</p>
      )}

      {response && status !== 'idle' && status !== 'error' && (
        <div className="foia-component-search-results__layout">
          <aside className="foia-component-search-results__sidebar" aria-label="Filter results">
            <SearchResultsFilters
              groups={[agencyGroup(agencies, filters.agency), ...OTHER_FILTER_GROUPS]}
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

            {status !== 'too-long' && (
              <p className="usa-sr-only" role="status">
                {loading ? 'Loading results' : `${total.toLocaleString()} ${total === 1 ? 'result' : 'results'} for ${query}`}
              </p>
            )}

            {status === 'too-long' && (
              <p role="alert">Too many agencies are selected. Pick fewer agencies to see results.</p>
            )}

            {loading && <SearchResultsSkeleton count={RESULTS_PER_PAGE} />}

            {!loading && status !== 'too-long' && (bestBets.length > 0 || results.length > 0 ? (
              <ul className="foia-component-search-results__list">
                {bestBets.map((bet, index) => (
                  <SearchResult
                    key={`best-bet-${bet.id}`}
                    result={{ title: bet.title, url: bet.url, snippet: bet.description }}
                    onClick={() => sendClick({
                      query, url: bet.url, position: index + 1, module: CLICK_MODULES.bestBet,
                    })}
                  />
                ))}
                {results.map(({ result, position }) => (
                  <SearchResult
                    key={result.url}
                    result={result}
                    onClick={() => sendClick({
                      query, url: result.url, position, module: CLICK_MODULES.web,
                    })}
                  />
                ))}
              </ul>
            ) : (
              <p>
                {filters.agency.length > 0
                  ? 'No results from the selected agencies. Try removing an agency filter.'
                  : 'No results found. Try fewer or broader search terms.'}
              </p>
            ))}

            {!expanded && lastPage(total) > 1 && (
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
              <div ref={pagerRef}>
                <SearchResultsPager
                  current={page}
                  last={lastPage(total)}
                  hrefFor={pageHref}
                  onNavigate={goToPage}
                />
              </div>
            )}

            <SearchResultsAgencies agencies={likelyAgencies} />

            <SearchResultsHelp />

            <p className="foia-component-search-results__powered-by">Powered by SearchGov</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default SearchResultsPage;
