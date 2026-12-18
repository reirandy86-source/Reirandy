#!/usr/bin/env node
// Load leads (JSON array) into the deals DB through the API as bot "muse" or similar. Never contacts anyone.
// Input fields per lead: address, city, state, lane, price, source, source_links[], contact{name,phone,email}, inputs{}, expected_fee
// Phones/emails are hashed + masked server-side; full values are never stored.
// Usage: node tools/import-leads.js leads.json
const fs = require('fs'); const { call } = require('./bot-client');
(async () => {
  const leads = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  for (let i = 0; i < leads.length; i += 50) {
    const r = await call('POST', '/api/deals', { deals: leads.slice(i, i + 50) });
    console.log(i, r.status, r.body.results ? r.body.results.filter(x => x.merged).length + ' merged' : r.body);
  }
})();
