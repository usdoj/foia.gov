import React from 'react';

import { useUrlParams } from '../util/use_url';

/**
 * Search results page.
 *
 * Shows SearchGov results for the ?query= URL parameter.
 */
function SearchResultsPage() {
  const params = useUrlParams();
  const query = (params.get('query') || '').trim();

  return (
    <div className="foia-component-search-results">
      <h1>Search results</h1>
      {query ? (
        <p>
          You searched for:
          {' '}
          <strong>{query}</strong>
        </p>
      ) : (
        <p>Enter a search term to find public records.</p>
      )}
    </div>
  );
}

export default SearchResultsPage;
