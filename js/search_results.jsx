import 'babel-polyfill';
import React from 'react';
import { render } from 'react-dom';

import SearchResultsPage from 'pages/search_results';

render(
  <SearchResultsPage />,
  document.getElementById('search-results-react-app'),
);
