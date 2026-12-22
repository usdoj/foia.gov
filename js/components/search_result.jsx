import React, { useState } from 'react';
import PropTypes from 'prop-types';

import HighlightedText from './highlighted_text';
import { agencyForUrl, fileTypeLabel } from '../util/search_result_details';

function SearchResult({ result, onClick }) {
  const {
    title, url, snippet, thumbnail_url: thumbnailUrl,
  } = result;
  const fileType = fileTypeLabel(result);
  // Fall back to the file type when the image fails to load.
  const [imageFailed, setImageFailed] = useState(false);
  const tags = [agencyForUrl(url)].filter(Boolean);

  return (
    <li className="foia-component-search-result">
      <div className="foia-component-search-result__image">
        {thumbnailUrl && !imageFailed ? (
          <img src={thumbnailUrl} alt="" onError={() => setImageFailed(true)} />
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
          <a
            href={url}
            onClick={onClick}
            onAuxClick={(event) => event.button === 1 && onClick && onClick()}
          >
            <HighlightedText text={title} />
            {fileType === 'PDF' && <span className="usa-sr-only"> (PDF)</span>}
          </a>
        </h3>

        {snippet && (
          <p className="foia-component-search-result__snippet">
            <HighlightedText text={snippet} />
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
}

SearchResult.propTypes = {
  result: PropTypes.shape({
    title: PropTypes.string,
    url: PropTypes.string,
    snippet: PropTypes.string,
    thumbnail_url: PropTypes.string,
    mime_type: PropTypes.string,
  }).isRequired,
  onClick: PropTypes.func,
};

SearchResult.defaultProps = {
  onClick: undefined,
};

export default SearchResult;
