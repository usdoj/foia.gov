import React from 'react';
import PropTypes from 'prop-types';

import splitHighlights from '../util/searchgov_highlight';

/**
 * Render SearchGov text with matched words in <strong>.
 */
function HighlightedText({ text }) {
  return splitHighlights(text).map((part, index) => (
    part.highlighted
      // Parts never reorder, so the index is a stable key.
      // eslint-disable-next-line react/no-array-index-key
      ? <strong key={index}>{part.text}</strong>
      : part.text
  ));
}

HighlightedText.propTypes = {
  text: PropTypes.string,
};

export default HighlightedText;
