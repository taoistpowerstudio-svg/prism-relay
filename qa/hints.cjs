'use strict';

// Run explicitly with node --test qa/hints.cjs. The required suite never calls hint.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { start, turn, hint } = require('../reference/engine.js');
const levels = require('../reference/levels.js');
const { orientations, distances } = require('../tests/oracle.cjs');

test('Hint: a wall makes the receiver unreachable', () => {
  const blocked = start({
    size: 5, sources: [[2, 0, 'E']], targets: [[2, 4]], mirrors: [], walls: [[2, 2]]
  });
  assert.equal(hint(blocked), -1);
});

levels.forEach((level, index) => {
  const name = 'Level ' + (index + 1);
  test(name + ': hint from every position, including solved boards', t => {
    const count = level.mirrors.length;
    const states = [];
    const wins = [];
    for (const { mask, state, expected } of orientations(level, start, turn)) {
      states.push(state);
      if (expected.solved) wins.push(mask);
    }
    const cost = distances(wins, count);
    for (const [mask, state] of states.entries()) {
      const label = name + ', hint at mask ' + mask;
      const before = structuredClone(state);
      const i = hint(state);
      assert.deepEqual(state, before, label);
      if (cost[mask] === 0) {
        assert.equal(i, -1, label);
      } else {
        assert.ok(Number.isInteger(i) && i >= 0 && i < count, label);
        const next = mask ^ (1 << i);
        assert.deepEqual(turn(state, i).faces, states[next].faces, label);
        assert.equal(cost[next], cost[mask] - 1, label);
      }
    }
    t.diagnostic(name + ': positions=' + states.length + ', solved=' + wins.length +
      ', shortest next moves checked=' + (states.length - wins.length));
  });
});
