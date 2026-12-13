import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const require = createRequire(import.meta.url);
const { fontSize } = require('../tailwind.config.js').theme.extend;

// Android scales a large `sp` value less than a small one, so at font scale 2.0
// a fixed line height ends up shorter than its text and cuts off descenders.
describe('display type scale (D-58)', () => {
  for (const [name, value] of Object.entries(fontSize)) {
    it(`text-${name} leaves the line height to the font`, () => {
      assert.equal(typeof value, 'string');
    });
  }
});
