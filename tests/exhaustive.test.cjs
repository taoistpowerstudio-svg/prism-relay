'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { start, turn, trace } = require('../reference/engine.js');
const levels = require('../reference/levels.js');
const { orientations, distances } = require('./oracle.cjs');
const routes = require('./routes.json');

function checkLayout(level) {
  const { size, mirrors, sources, targets, walls } = level;
  assert.ok(Number.isInteger(size) && size >= 5 && size <= 8);
  assert.ok(mirrors.length > 0 && mirrors.length <= 12);
  assert.ok(sources.length >= targets.length && targets.length > 0);
  for (const [, , dir] of sources) assert.ok(['N', 'S', 'E', 'W'].includes(dir));
  for (const [, , face] of mirrors) assert.ok(['/', '\\'].includes(face));
  const occupied = new Set();
  for (const [r, c] of [...mirrors, ...sources, ...targets, ...walls]) {
    for (const n of [r, c]) assert.ok(Number.isInteger(n) && n >= 0 && n < size);
    const key = r * size + c;
    assert.ok(!occupied.has(key), 'overlap at ' + [r, c]);
    occupied.add(key);
  }
}

levels.forEach((level, index) => {
  const name = 'Level ' + (index + 1);
  test(name + ': every beam, shortest solution and shared mirrors from every position', t => {
    checkLayout(level);
    const count = level.mirrors.length;
    const states = [];
    const wins = [];
    const reached = new Set();
    const requiredShared = [[], [], [], [], [4], [1, 4, 9]][index];

    for (const { mask, state, faces, expected } of orientations(level, start, turn)) {
      const label = name + ', mask ' + mask;
      states.push(state);
      assert.deepEqual(state.faces, faces, label);
      assert.deepEqual(trace(state), expected, label);
      const shared = [];
      level.mirrors.forEach(([row, col], i) => {
        const hits = expected.paths.filter(path =>
          path.points.some(([r, c]) => r === row && c === col)
        ).length;
        if (hits) reached.add(i);
        if (hits >= 2) shared.push(i);
      });
      if (expected.solved) {
        wins.push(mask);
        assert.deepEqual(shared, requiredShared, label);
        for (const i of requiredShared) {
          // Flipping just the shared mirror must change multiple beams.
          const changed = trace(turn(state, i));
          assert.equal(changed.solved, false, label);
          assert.ok(changed.paths.filter((path, j) => path.end !== 'target').length >= 2, label);
        }
      }
    }

    assert.equal(reached.size, count, 'a mirror can never affect any beam');
    assert.equal(wins.length,[1,1,8,8,1,1][index],'winning orientation count');
    assert.ok(wins.length > 0 && !wins.includes(0));
    if (index > 0) assert.ok(!wins.includes(states.length - 1), 'turning every mirror wins');
    const cost = distances(wins, count);
    assert.equal(cost[0], index + 1, 'minimum should rise by one per level');
    assert.equal(routes[index].length, cost[0], 'supplied replay is not shortest');
    assert.equal(wins.filter(mask => states[mask].history.length === cost[0]).length, 1);
    // Every legal transition is required even when the implementation has no hints.
    for (const [mask, state] of states.entries()) {
      for (let i = 0; i < count; i++) {
        const label = name + ', mask ' + mask + ', flip ' + i;
        const next = turn(state, i);
        assert.deepEqual(next.faces, states[mask ^ (1 << i)].faces, label);
        assert.deepEqual(next.history, state.history.concat(i), label);
      }
    }
    t.diagnostic(name + ': states=' + states.length + ', legal turns=' + states.length * count +
      ', winning orientations=' + wins.length +
      ', minimum turns=' + cost[0] + ', shared mirrors per win=' + requiredShared.length);
  });
});
