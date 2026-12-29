'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { start, turn, undo, reset, trace } = require('../reference/engine.js');
const levels = require('../reference/levels.js');
const routes = require('./routes.json');

function fixture(overrides) {
  return start({
    size: 5, sources: [[2, 0, 'E']], targets: [[2, 4]], mirrors: [], walls: [],
    ...overrides
  });
}

test('Level 1: turn up to light the receiver, undo to close the gate', () => {
  const initial = start(levels[0]);
  const before = {
    paths: [{ points: [[2, 0], [2, 1], [2, 2], [3, 2], [4, 2], [4.5, 2]], end: 'edge' }],
    lit: [], solved: false
  };
  assert.equal(initial.level.size, 5);
  assert.deepEqual(initial.faces, ['\\']);
  assert.deepEqual(trace(initial), before);
  const won = turn(initial, 0);
  assert.deepEqual(won.faces, ['/']);
  assert.deepEqual(trace(won), {
    paths: [{ points: [[2, 0], [2, 1], [2, 2], [1, 2], [0, 2]], end: 'target' }],
    lit: [0], solved: true
  });
  assert.deepEqual(undo(won), initial);
  assert.deepEqual(trace(undo(won)), before);
  assert.deepEqual(trace(turn(won, 0)), before);
  assert.deepEqual(undo(turn(won, 0)), won);
});

test('All eight mirror interactions reflect toward the expected edge', () => {
  const ends = { N: [0, 2], E: [2, 4], S: [4, 2], W: [2, 0] };
  for (const [incoming, origin, slash, backslash] of [
    ['E', 'W', 'N', 'S'], ['W', 'E', 'S', 'N'],
    ['S', 'N', 'W', 'E'], ['N', 'S', 'E', 'W']
  ]) {
    const state = fixture({
      sources: [[...ends[origin], incoming]], mirrors: [[2, 2, '/']],
      targets: [ends[slash], ends[backslash]]
    });
    for (const [i, s] of [state, turn(state, 0)].entries()) {
      const result = trace(s);
      assert.deepEqual(result.paths[0].points.at(-1), state.level.targets[i], incoming + s.faces[0]);
      assert.deepEqual(result.lit, [i]);
      assert.equal(result.solved, false);
    }
  }
});

test('Walls, targets and other emitters absorb incoming beams at cell centers', () => {
  const blocked = fixture({ walls: [[2, 2]] });
  assert.deepEqual(trace(blocked), {
    paths: [{ points: [[2, 0], [2, 1], [2, 2]], end: 'wall' }], lit: [], solved: false
  });
  const two = fixture({ targets: [[2, 2], [2, 4]] });
  assert.deepEqual(trace(two), {
    paths: [{ points: [[2, 0], [2, 1], [2, 2]], end: 'target' }], lit: [0], solved: false
  });
  const intercepted = fixture({ sources: [[2, 0, 'E'], [2, 2, 'N']] });
  assert.deepEqual(trace(intercepted), {
    paths: [
      { points: [[2, 0], [2, 1], [2, 2]], end: 'source' },
      { points: [[2, 2], [1, 2], [0, 2], [-0.5, 2]], end: 'edge' }
    ],
    lit: [], solved: false
  });
});

test('Two hits on one receiver leave the other receiver dark', () => {
  const result = trace(fixture({
    sources: [[2, 0, 'E'], [0, 2, 'S']], targets: [[2, 2], [3, 4]]
  }));
  assert.deepEqual(result.paths.map(p => p.end), ['target', 'target']);
  assert.deepEqual(result.lit, [0]);
  assert.equal(result.solved, false);
});

test('A repeated cell and heading stops this beam only, including the closing point', () => {
  const state = fixture({
    sources: [[1, 2, 'E'], [4, 0, 'E']], targets: [[0, 2], [4, 4]],
    mirrors: [[1, 1, '/'], [1, 3, '\\'], [3, 1, '\\'], [3, 3, '/']]
  });
  assert.deepEqual(trace(state), {
    paths: [
      { points: [[1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [1, 1], [1, 2]], end: 'loop' },
      { points: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4]], end: 'target' }
    ],
    lit: [1], solved: false
  });
});

test('Returning to the emitter in a different direction can reach a target', () => {
  const state = fixture({
    sources: [[2, 2, 'E']], targets: [[0, 2]],
    mirrors: [[2, 4, '\\'], [4, 4, '/'], [4, 2, '\\']]
  });
  assert.deepEqual(trace(state), {
    paths: [{
      points: [[2, 2], [2, 3], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [3, 2], [2, 2], [1, 2], [0, 2]],
      end: 'target'
    }],
    lit: [0], solved: true
  });
});

test('Invalid and empty actions are harmless, and two turns still count as two actions', () => {
  const state = start(levels[0]);
  for (const bad of [-1, 1, 0.25, null, undefined, NaN, Infinity, '0', true]) {
    assert.deepEqual(turn(state, bad), state);
  }
  assert.deepEqual(undo(state), state);
  assert.deepEqual(reset(state), state);
  const twice = turn(turn(state, 0), 0);
  assert.deepEqual(twice.faces, state.faces);
  assert.deepEqual(twice.history, [0, 0]);
  assert.deepEqual(reset(twice), state);
});

// Each row starts at step 0. Receivers are indexed in level.targets order.
const lights = [
  [[], [0]],
  [[], [], [0]],
  [[], [], [], [0]],
  [[], [], [], [0], [0, 1]],
  [[0], [], [], [0], [0], [0, 1]],
  [[0, 2], [0], [0], [0], [0], [0, 1], [0, 1, 2]]
];

test('There are six boards, six replays and six sets of expected checkpoints', () => {
  for (const list of [levels, routes, lights]) assert.equal(list.length, 6);
});

levels.forEach((level, index) => {
  test('Level ' + (index + 1) + ': every replay step, undo and restart', () => {
    const route = routes[index];
    const initial = start(level);
    const expected = level.mirrors.map(m => m[2]);
    const snapshots = [initial];
    assert.equal(lights[index].length, route.length + 1);
    for (let step = 0; step <= route.length; step++) {
      const label = 'level ' + (index + 1) + ', step ' + step;
      if (step > 0) {
        const i = route[step - 1];
        assert.ok(Number.isInteger(i) && i >= 0 && i < expected.length, label);
        expected[i] = expected[i] === '/' ? '\\' : '/';
        snapshots.push(turn(snapshots.at(-1), i));
      }
      const state = snapshots.at(-1);
      const result = trace(state);
      assert.deepEqual(state.faces, expected, label);
      assert.deepEqual(state.history, route.slice(0, step), label);
      assert.deepEqual(result.lit, lights[index][step], label);
      assert.equal(result.solved, step === route.length, label);
      assert.deepEqual(reset(state), initial, label);
    }
    let current = snapshots.pop();
    while (snapshots.length) {
      current = undo(current);
      assert.deepEqual(current, snapshots.pop());
    }
    assert.equal(trace(current).solved, false);
  });
});

test('1,000 deterministic turns: undo restores the full input and leaves it unchanged', () => {
  let seed = 281375;
  function random(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  }
  function digest(state) {
    return createHash('sha256').update(JSON.stringify(state)).digest('hex');
  }
  let state;
  for (let i = 0; i < 1000; i++) {
    if (i % 25 === 0) state = start(levels[random(levels.length)]);
    const original = digest(state);
    const next = turn(state, random(state.faces.length));
    assert.equal(digest(state), original, 'input mutated at trial ' + i);
    assert.equal(digest(undo(next)), original, 'undo failed at trial ' + i);
    state = next;
  }
});
