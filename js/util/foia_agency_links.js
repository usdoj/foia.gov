import jsonapi from './json_api';

// Agency names spelled differently on FOIA.gov.
export const FOIA_NAMES = {
  'Access Board': 'U.S. Access Board',
  'Bureau of Alcohol, Tobacco, Firearms and Explosives': 'Bureau of Alcohol, Tobacco, Firearms, and Explosives',
  'Election Assistance Commission': 'U.S. Election Assistance Commission',
  'Export-Import Bank of the United States': 'Export-Import Bank of the U.S.',
  'International Trade Commission': 'United States International Trade Commission',
  'U.S. Census Bureau': 'Census Bureau',
  'U.S. Citizenship and Immigration Services': 'U.S. Citizenship & Immigration Services',
  'U.S. Commission of Fine Arts': 'Commission of Fine Arts',
  'U.S. Customs and Border Protection': 'U.S. Customs & Border Protection',
  'U.S. Immigration and Customs Enforcement': 'U.S. Immigration & Customs Enforcement',
  'U.S. Marshals Service': 'United States Marshals Service',
};

export const foiaName = (name) => FOIA_NAMES[name] || name;

export const componentUrl = (id) => `/agency-search.html?${new URLSearchParams({ type: 'component', id })}`;

export const agencyUrl = (id) => `/agency-search.html?${new URLSearchParams({ type: 'agency', id })}`;

/**
 * JSON:API query string. The shared serializer joins arrays with commas,
 * which breaks names that contain commas, so IN values are sent as value[].
 *
 * @param {object} options
 * @param {string} options.type Resource type, for the sparse fieldset
 * @param {string} options.field Field to match and return
 * @param {string[]} options.values Values to match
 * @param {string[]} options.extra Other query parts
 */
export function inQuery({
  type, field, values, extra = [],
}) {
  return [
    `filter[names][condition][path]=${field}`,
    'filter[names][condition][operator]=IN',
    ...values.map((value) => `filter[names][condition][value][]=${encodeURIComponent(value)}`),
    ...extra,
    `fields[${type}]=${field}`,
    'page[limit]=50',
  ].join('&');
}

const STATUS = 'filter[status][value]=1';

function idsByField(path, query, field) {
  return jsonapi.get(`${path}?${query}`).then((response) => {
    const ids = {};
    response.data.data.forEach((item) => {
      const value = item.attributes[field];
      if (!ids[value]) ids[value] = item.id;
    });
    return ids;
  });
}

// An agency with one component is linked to that component, as the agency finder does.
function singleComponent(agencyId) {
  const query = `filter[agency.id][value]=${encodeURIComponent(agencyId)}&${STATUS}&fields[agency_component]=title&page[limit]=2`;
  return jsonapi.get(`/agency_components?${query}`)
    .then((response) => (response.data.data.length === 1 ? response.data.data[0].id : null))
    .catch(() => null);
}

/**
 * Pairs each agency with its FOIA.gov page, or null if it has none.
 *
 * @param {object[]} agencies Agencies with a name
 * @param {object} components Component ids by title
 * @param {object} departments Agency ids by name
 */
export function matchPages(agencies, components, departments) {
  return agencies.map((agency) => {
    const name = foiaName(agency.name);
    if (components[name]) return { agency, type: 'component', id: components[name] };
    if (departments[name]) return { agency, type: 'agency', id: departments[name] };
    return null;
  });
}

/**
 * Links to the FOIA.gov pages for agencies, in order, leaving out agencies
 * without one.
 *
 * @param {object[]} agencies Agencies with a name
 * @param {number} count Most links to return
 * @returns {Promise<object[]>} { label, url } items
 */
export function fetchAgencyLinks(agencies, count) {
  if (agencies.length === 0) return Promise.resolve([]);
  const names = agencies.map((agency) => foiaName(agency.name));

  return Promise.all([
    idsByField('/agency_components', inQuery({
      type: 'agency_component', field: 'title', values: names, extra: [STATUS],
    }), 'title'),
    idsByField('/agency', inQuery({ type: 'agency', field: 'name', values: names }), 'name'),
  ])
    .then(([components, departments]) => {
      const pages = matchPages(agencies, components, departments).filter(Boolean).slice(0, count);
      return Promise.all(pages.map((page) => (page.type === 'agency'
        ? singleComponent(page.id).then((componentId) => (componentId
          ? { ...page, type: 'component', id: componentId }
          : page))
        : page)));
    })
    .then((pages) => pages.map((page) => ({
      label: page.agency.name,
      url: page.type === 'component' ? componentUrl(page.id) : agencyUrl(page.id),
    })));
}
