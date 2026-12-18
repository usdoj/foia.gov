#!/usr/bin/env node
/**
 * Refresh the agency data for search results:
 *
 * - js/data/federal_agency_domains.json: get.gov's list of federal .gov
 *   domains and the agency that owns each (https://get.gov/about/data/).
 * - js/data/searchgov_crawled_domains.json: the domains Search.gov crawls,
 *   from its crawl schedule. Only these have pages in search results.
 *
 * Usage: node bin/update-agency-domains.js
 */
/* eslint-disable no-console */
const fs = require('fs');
const https = require('https');
const path = require('path');

const SOURCE = 'https://raw.githubusercontent.com/cisagov/dotgov-data/main/current-federal.csv';
const CRAWL_SOURCE = 'https://raw.githubusercontent.com/GSA-TTS/searchgov-spider/refs/heads/production/search_gov_crawler/domains/crawl-sites-production.md';
const DATA_DIR = path.join(__dirname, '..', 'js', 'data');
const OUTPUT = path.join(DATA_DIR, 'federal_agency_domains.json');
const CRAWL_OUTPUT = path.join(DATA_DIR, 'searchgov_crawled_domains.json');

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`${url} returned ${response.statusCode}`));
        return;
      }
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve(body));
    }).on('error', reject);
  });
}

// Splits one CSV line, allowing quoted fields with commas in them.
function parseLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted && char === '"' && line[i + 1] === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      fields.push(field);
      field = '';
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
}

// The crawl schedule is a Markdown table; the third column is the site.
// Keeps the last two labels, e.g. www.usarpac.army.mil -> army.mil.
function crawledDomains(markdown) {
  const domains = new Set();
  markdown.split(/\r?\n/).forEach((line) => {
    const cells = line.split('|');
    if (cells.length < 5) return;
    const host = cells[3].trim().toLowerCase().split('/')[0];
    if (!/^[a-z0-9.-]+\.[a-z]+$/.test(host)) return;
    domains.add(host.split('.').slice(-2).join('.'));
  });
  return [...domains].sort();
}

function write(file, data) {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  const count = Array.isArray(data) ? data.length : Object.keys(data).length;
  console.log(`Wrote ${count} domains to ${path.relative(process.cwd(), file)}`);
}

async function main() {
  const lines = (await download(SOURCE)).split(/\r?\n/).filter(Boolean);
  const header = parseLine(lines[0]);
  const domainColumn = header.indexOf('Domain name');
  const agencyColumn = header.indexOf('Organization name');
  if (domainColumn === -1 || agencyColumn === -1) {
    throw new Error(`Unexpected columns: ${header.join(', ')}`);
  }

  const agencies = {};
  lines.slice(1).map(parseLine).forEach((fields) => {
    const domain = fields[domainColumn].trim().toLowerCase();
    const agency = fields[agencyColumn].trim();
    if (domain && agency) agencies[domain] = agency;
  });

  const sorted = {};
  Object.keys(agencies).sort().forEach((domain) => { sorted[domain] = agencies[domain]; });

  const crawled = crawledDomains(await download(CRAWL_SOURCE));
  if (crawled.length < 100) {
    throw new Error(`Only found ${crawled.length} crawled domains; the crawl schedule format may have changed`);
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  write(OUTPUT, sorted);
  write(CRAWL_OUTPUT, crawled);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
