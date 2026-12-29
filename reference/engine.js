// The renderer and the offline checks both consume this module.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Optics = factory();
})(globalThis, function () {
  'use strict';

  const step = { N: [-1, 0], E: [0, 1], S: [1, 0], W: [0, -1] };
  const reflect = {
    '/':  { N: 'E', E: 'N', S: 'W', W: 'S' },
    '\\': { N: 'W', E: 'S', S: 'E', W: 'N' }
  };

  function start(level) {
    return { level, faces: level.mirrors.map(m => m[2]), history: [] };
  }

  function flip(faces, index) {
    const next = faces.slice();
    next[index] = next[index] === '/' ? '\\' : '/';
    return next;
  }

  function turn(state, index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.faces.length) return state;
    return {
      level: state.level,
      faces: flip(state.faces, index),
      history: state.history.concat(index)
    };
  }

  function undo(state) {
    const { level, faces, history } = state;
    if (!history.length) return state;
    return { level, faces: flip(faces, history[history.length - 1]), history: history.slice(0, -1) };
  }

  function reset(state) {
    return state.history.length ? start(state.level) : state;
  }

  // Index the occupied cells once per trace, shared by all beams.
  function board(level) {
    const cells = new Array(level.size * level.size);
    for (const kind of ['sources', 'walls', 'targets', 'mirrors']) {
      level[kind].forEach(([r, c], index) => {
        cells[r * level.size + c] = { kind, index };
      });
    }
    return cells;
  }

  function trace(state) {
    return resolve(state, board(state.level));
  }

  function resolve({ level, faces }, cells) {
    const n = level.size;
    const lit = new Set();
    const paths = level.sources.map(([r, c, dir], source) => {
      const points = [[r, c]];
      const visited = new Set();
      while (true) {
        // Track the outgoing direction. A crossing in another direction is legal.
        const key = (r * n + c) + dir;
        if (visited.has(key)) return { points, end: 'loop' };
        visited.add(key);

        const [dr, dc] = step[dir];
        r += dr;
        c += dc;
        if (r < 0 || r >= n || c < 0 || c >= n) {
          points.push([r - dr / 2, c - dc / 2]);
          return { points, end: 'edge' };
        }
        points.push([r, c]);
        const cell = cells[r * n + c];
        if (!cell) continue;
        if (cell.kind === 'walls') return { points, end: 'wall' };
        if (cell.kind === 'targets') {
          lit.add(cell.index);
          return { points, end: 'target' };
        }
        // Only the emitting source is transparent on a return visit.
        if (cell.kind === 'sources' && cell.index !== source) return { points, end: 'source' };
        if (cell.kind === 'mirrors') dir = reflect[faces[cell.index]][dir];
      }
    });
    return {
      paths,
      lit: Array.from(lit).sort((a, b) => a - b),
      solved: level.targets.length > 0 && lit.size === level.targets.length
    };
  }

  // At most 12 binary mirrors. Cache winning orientations derived from the
  // current board, independent of the player's route or the test fixtures.
  const solutions = new WeakMap();
  function winningFaces(level) {
    const signature = JSON.stringify(level);
    const saved = solutions.get(level);
    if (saved && saved.signature === signature) return saved.wins;

    const wins = [];
    const cells = board(level);
    for (let bits = 0; bits < 2 ** level.mirrors.length; bits++) {
      const faces = level.mirrors.map((_, i) => (bits & (1 << i)) ? '/' : '\\');
      if (resolve({ level, faces }, cells).solved) wins.push(faces);
    }
    solutions.set(level, { signature, wins });
    return wins;
  }

  function hint(state) {
    const result = trace(state);
    if (result.solved) return -1;
    const { level, faces } = state;
    let best = null;
    let distance = Infinity;
    for (const candidate of winningFaces(level)) {
      // Turns commute and a second turn cancels the first. Every differing
      // mirror needs exactly one turn, so Hamming distance is the true cost.
      let cost = 0;
      for (let i = 0; i < faces.length; i++) if (candidate[i] !== faces[i]) cost++;
      if (cost < distance) {
        best = candidate;
        distance = cost;
      }
    }
    if (!best) return -1;

    // Prefer the first useful reflection on a currently visible beam.
    for (const path of result.paths) {
      for (const [r, c] of path.points) {
        const i = level.mirrors.findIndex(m => m[0] === r && m[1] === c);
        if (i >= 0 && faces[i] !== best[i]) return i;
      }
    }
    return faces.findIndex((face, i) => face !== best[i]);
  }

  return { start, turn, undo, reset, trace, hint };
});
