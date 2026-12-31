const test = require('node:test');
const assert = require('node:assert/strict');

test('chips: stacks plus remainder always add up to the amount', async () => {
  const { chipColor, chipValues, toChips } = await import('../client/src/format.js');
  for (const [startChips, sb] of [[1000, 5], [200, 1], [10000, 50], [1_000_000, 5000], [1, 1], [1000, 5000]]) {
    const values = chipValues({ startChips, sb });
    assert.ok(values.length >= 4 && values.length <= 5);
    for (const amount of [0, 1, 7, 99, 990, 1000, 1337, 54321, 1_000_000_000]) {
      for (const keep of [undefined, []]) {
        const { counts, rest } = toChips(amount, values, keep);
        assert.equal(counts.reduce((tot, n, i) => tot + n * values[i], rest), amount);
        assert.ok(rest >= 0 && rest < values[0] && counts.every((n) => n >= 0));
      }
    }
  }
  assert.deepEqual(chipValues({ startChips: 200, sb: 1 }), [1, 5, 25, 100, 500]);
  assert.deepEqual(chipValues({ startChips: 1000, sb: 5 }), [5, 25, 100, 500, 1000]);
  assert.equal(chipColor(1, { startChips: 200 }), 'white');
  assert.equal(chipColor(100000, { startChips: 1_000_000 }), 'yellow');
  assert.deepEqual(toChips(1000, chipValues({ startChips: 1000, sb: 5 })).counts, [10, 6, 3, 1, 0]);
});
