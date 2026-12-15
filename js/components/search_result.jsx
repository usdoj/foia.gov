import React from 'react';
import PropTypes from 'prop-types';

import HighlightedText from './highlighted_text';
import { agencyForUrl, fileTypeLabel, formatDate } from '../util/search_result_details';

const SearchResult = React.forwardRef(({ result }, ref) => {
  const {
    title, url, snippet, thumbnail_url: thumbnailUrl, updated_date: updatedDate,
  } = result;
  const fileType = fileTypeLabel(result);
  const updated = formatDate(updatedDate);
  const tags = [agencyForUrl(url)].filter(Boolean);

  return (
    <li className="foia-component-search-result" ref={ref}>
      <div className="foia-component-search-result__image">
        {thumbnailUrl ? (
          <img src={thumbnailUrl} alt="" />
        ) : (
          <span className="foia-component-search-result__file-type" aria-hidden="true">
            {fileType}
          </span>
        )}
      </div>

      <div className="foia-component-search-result__body">
        <h3 className="foia-component-search-result__title">
          {/* Link text comes from HighlightedText. */}
          {/* eslint-disable-next-line jsx-a11y/control-has-associated-label */}
          <a href={url}><HighlightedText text={title} /></a>
        </h3>

        {snippet && (
          <p className="foia-component-search-result__snippet">
            <HighlightedText text={snippet} />
          </p>
        )}

        {updated && (
          <p className="foia-component-search-result__meta">
            {`Updated ${updated}`}
          </p>
        )}

        {tags.length > 0 && (
          <ul className="foia-component-search-result__tags">
            {tags.map((tag) => (
              <li key={tag} className="foia-component-search-result__tag">{tag}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
});

SearchResult.displayName = 'SearchResult';

SearchResult.propTypes = {
  result: PropTypes.shape({
    title: PropTypes.string,
    url: PropTypes.string,
    snippet: PropTypes.string,
    thumbnail_url: PropTypes.string,
    updated_date: PropTypes.string,
    mime_type: PropTypes.string,
  }).isRequired,
};

export default SearchResult;
