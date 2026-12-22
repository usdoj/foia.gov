import React from 'react';

function SearchResultsHelp() {
  return (
    <section className="foia-component-search-help" aria-labelledby="search-help-title">
      <h2 className="foia-component-search-help__title" id="search-help-title">
        Information not here?
      </h2>
      <p className="foia-component-search-help__text">
        Records that were never published may still exist. A FOIA request is how you ask for
        them — though a request doesn’t guarantee an agency holds them or can release them.
      </p>
      <div className="foia-component-search-help__actions">
        <a className="foia-component-search-help__action" href="/wizard.html">
          Start a FOIA search
        </a>
        <a className="foia-component-search-help__action" href="/agency-search.html">
          Browse agencies
        </a>
      </div>
    </section>
  );
}

export default SearchResultsHelp;
