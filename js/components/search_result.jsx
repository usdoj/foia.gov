import React from 'react';
import PropTypes from 'prop-types';

import HighlightedText from './highlighted_text';

function SearchResult({ result }) {
  const {
    title, url, snippet, thumbnail_url: thumbnailUrl,
  } = result;

  return (
    <li className="foia-component-search-results__result">
      {thumbnailUrl && (
        <img className="foia-component-search-results__thumbnail" src={thumbnailUrl} alt="" />
      )}
      <h3 className="foia-component-search-results__title">
        {/* Link text comes from HighlightedText. */}
        {/* eslint-disable-next-line jsx-a11y/control-has-associated-label */}
        <a href={url}><HighlightedText text={title} /></a>
      </h3>
      <p className="foia-component-search-results__snippet">
        <HighlightedText text={snippet} />
      </p>
      <p className="foia-component-search-results__url">{url}</p>
    </li>
  );
}

SearchResult.propTypes = {
  result: PropTypes.shape({
    title: PropTypes.string,
    url: PropTypes.string,
    snippet: PropTypes.string,
    thumbnail_url: PropTypes.string,
  }).isRequired,
};

export default SearchResult;
