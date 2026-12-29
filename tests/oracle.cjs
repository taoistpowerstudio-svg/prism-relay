'use strict';

const assert = require('node:assert/strict');

// Independent geometry check. Compute motion using vectors and find cells by
// coordinate, without the engine's lookup tables, index or stopping logic.
function expectedTrace(level, faces) {
  const { size, sources, mirrors, targets, walls } = level;
  const received = new Set();
  const paths = sources.map(([row, col, heading], source) => {
    let dr = Number(heading === 'S') - Number(heading === 'N');
    let dc = Number(heading === 'E') - Number(heading === 'W');
    const points = [[row, col]];
    const seen = new Set();
    while (seen.size <= 4 * size * size) {
      const key = [row, col, dr, dc].join(',');
      if (seen.has(key)) return { points, end: 'loop' };
      seen.add(key);
      const inside = n => n >= 0 && n < size;
      if (!inside(row + dr) || !inside(col + dc)) {
        points.push([row + dr / 2, col + dc / 2]);
        return { points, end: 'edge' };
      }
      row += dr;
      col += dc;
      points.push([row, col]);
      const here = ([r, c]) => row === r && col === c;
      const receiver = targets.findIndex(here);
      if (receiver !== -1) {
        received.add(receiver);
        return { points, end: 'target' };
      }
      if (walls.some(here)) return { points, end: 'wall' };
      if (sources.some((s, i) => i !== source && here(s))) return { points, end: 'source' };
      const mirror = mirrors.findIndex(here);
      if (mirror !== -1) {
        [dr, dc] = faces[mirror] === '/' ? [-dc, -dr] : [dc, dr];
      }
    }
    assert.fail('Exceeded the finite number of cell and heading pairs');
  });
  const lit = targets.map((_, i) => i).filter(i => received.has(i));
  return { paths, lit, solved: targets.every((_, i) => received.has(i)) };
}

// Start from ALL wins and walk legal one-turn edges in reverse. This proves
// minimum costs even in the presence of decoys or multiple goal assignments.
function distances(wins, mirrorCount) {
  const queue = wins.slice();
  const distance = new Array(2 ** mirrorCount).fill(Infinity);
  for (const mask of wins) distance[mask] = 0;
  for (let i = 0; i < queue.length; i++) {
    const mask = queue[i];
    for (let j = 0; j < mirrorCount; j++) {
      const next = mask ^ (1 << j);
      if (distance[next] === Infinity) {
        distance[next] = distance[mask] + 1;
        queue.push(next);
      }
    }
  }
  assert.equal(queue.length, distance.length, 'unreachable win from at least one state');
  return distance;
}

// Each yielded state is reached by legal turns. Expected paths use independently derived faces.
function* orientations(level, start, turn) {
  const count = level.mirrors.length;
  // Bits select mirrors turned away from their supplied initial faces.
  for (let mask = 0; mask < 2 ** count; mask++) {
    let state = start(level);
    const faces = level.mirrors.map(m => m[2]);
    for (let i = 0; i < count; i++) {
      if (mask & (1 << i)) {
        state = turn(state, i);
        faces[i] = faces[i] === '/' ? '\\' : '/';
      }
    }
    yield { mask, state, faces, expected: expectedTrace(level, faces) };
  }
}

module.exports = { orientations, distances };
