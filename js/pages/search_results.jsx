import React, { useEffect, useState } from 'react';

import { useUrlParams } from '../util/use_url';
import { fetchSearchResults } from '../util/searchgov_api';
import HighlightedText from '../components/highlighted_text';
import SearchResult from '../components/search_result';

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

  useEffect(() => {
    if (!query) {
      setStatus('idle');
      return undefined;
    }

    // Ignore responses for an older query if the user searches again.
    let current = true;
    setStatus('loading');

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

  const results = (response && response.web && response.web.results) || [];
  const total = (response && response.web && response.web.total) || 0;
  const bestBets = (response && response.text_best_bets) || [];

  return (
    <div className="foia-component-search-results">
      <h1>Search results</h1>

      <form className="usa-search" action="/search-results.html" method="get">
        <div role="search">
          <label htmlFor="search-results-query">Search public records</label>
          <input
            className="usa-input"
            id="search-results-query"
            type="search"
            name="query"
            defaultValue={query}
            maxLength="128"
          />
          <button className="usa-button usa-button-primary" type="submit">
            <span className="usa-search-submit-text">Search</span>
          </button>
        </div>
      </form>

      {status === 'idle' && <p>Enter a search term to find public records.</p>}

      {status === 'loading' && <p>Loading results…</p>}

      {status === 'error' && (
        <p>Search is not available right now. Please try again later.</p>
      )}

      {status === 'done' && (
        <>
          <p>
            {total.toLocaleString()}
            {' '}
            {total === 1 ? 'result' : 'results'}
            {' for '}
            <strong>{query}</strong>
          </p>

          {bestBets.length > 0 && (
            <ul className="usa-unstyled-list foia-component-search-results__best-bets">
              {bestBets.map((bet) => (
                <li key={bet.id}>
                  <h3>
                    {/* Link text comes from HighlightedText. */}
                    {/* eslint-disable-next-line jsx-a11y/control-has-associated-label */}
                    <a href={bet.url}><HighlightedText text={bet.title} /></a>
                  </h3>
                  <p><HighlightedText text={bet.description} /></p>
                </li>
              ))}
            </ul>
          )}

          {results.length > 0 ? (
            <ul className="usa-unstyled-list foia-component-search-results__list">
              {results.map((result) => (
                <SearchResult key={result.url} result={result} />
              ))}
            </ul>
          ) : (
            <p>
              No results found. Try fewer or broader search terms.
            </p>
          )}

          <p className="foia-component-search-results__powered-by">Powered by SearchGov</p>
        </>
      )}
    </div>
  );
}

export default SearchResultsPage;
