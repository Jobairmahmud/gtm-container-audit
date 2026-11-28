// Run: node test.js
const assert = require('node:assert');
const fs = require('node:fs');
const { audit } = require('./audit.js');

const r = audit(fs.readFileSync(__dirname + '/sample-container.json', 'utf8'));
const has = (name, text) => r.findings.some((f) => f.name.includes(name) && f.msg.includes(text));

assert.strictEqual(r.container, 'GTM-DEMO123');
assert.deepStrictEqual(r.counts, { tags: 7, triggers: 2, variables: 2 });
assert.ok(has('Google Ads - lead', 'no firing trigger'));
assert.ok(has('UA - Pageview', 'Universal Analytics'));
assert.ok(has('Hotjar - test', 'Paused'));
assert.ok(has('Meta Pixel - base', 'vendor pixel'));
assert.ok(has('GA4 - Google tag', 'double-count'));
assert.ok(has('Click - old button', 'Not used'));
assert.ok(!has('CE - purchase', 'Not used'));
assert.ok(has('DLV - unused', 'Not referenced'));
assert.ok(!has('DLV - ecommerce.value', 'Not referenced'));
assert.strictEqual(r.findings[0].level, 'bad', 'errors sort first');
assert.throws(() => audit('{}'), /not a GTM container export/);
console.log('all tests passed');
