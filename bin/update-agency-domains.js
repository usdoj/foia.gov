#!/usr/bin/env node
/**
 * Refresh js/data/federal_agency_domains.json from get.gov's list of federal
 * .gov domains (https://get.gov/about/data/).
 *
 * Usage: node bin/update-agency-domains.js
 */
/* eslint-disable no-console */
const fs = require('fs');
const https = require('https');
const path = require('path');

const SOURCE = 'https://raw.githubusercontent.com/cisagov/dotgov-data/main/current-federal.csv';
const OUTPUT = path.join(__dirname, '..', 'js', 'data', 'federal_agency_domains.json');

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

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(sorted).length} domains to ${path.relative(process.cwd(), OUTPUT)}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
