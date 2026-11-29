// Auto-check: node --experimental-default-type=module src/lib/ideaCatalog.check.js
import assert from 'node:assert/strict';
import { IDEAS, pickIdea } from './ideaCatalog.js';

assert.ok(IDEAS.length >= 55);
for (const i of IDEAS) {
  assert.ok(i.title && i.label && i.icon && i.why && typeof i.indoor === 'boolean');
  assert.ok(['zero', 'baixo', 'medio'].includes(i.budget), i.title);
}
assert.equal(new Set(IDEAS.map((i) => i.title)).size, IDEAS.length, 'títulos únicos');

const d = new Date(Date.UTC(2026, 0, 1));
for (let n = 0; n < 800; n += 1) {
  const iso = d.toISOString().slice(0, 10);
  const next = new Date(d.getTime() + 86400000).toISOString().slice(0, 10);
  for (const indoorOnly of [false, true]) {
    const a = pickIdea(iso, { indoorOnly });
    assert.equal(a, pickIdea(iso, { indoorOnly }), 'determinístico');
    assert.notEqual(a, pickIdea(next, { indoorOnly }), `repetiu em ${iso}`);
    if (indoorOnly) assert.equal(a.indoor, true, 'chuva → indoor');
  }
  d.setUTCDate(d.getUTCDate() + 1);
}
console.log('ideaCatalog ok');
