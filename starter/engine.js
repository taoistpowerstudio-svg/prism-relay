// Keep the rules independent of the UI. Use this module in the browser and Node.js.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Optics = factory();
})(globalThis, function () {
  'use strict';

  // Copy the initial orientations. Treat the level as read-only.
  function start(level) {
    return { level, faces: level.mirrors.map(mirror => mirror[2]), history: [] };
  }

  function turn(state, index) {
    throw new Error('TODO: Rotate the specified mirror and record the move');
  }

  function undo(state) {
    throw new Error('TODO: Undo the last move');
  }

  function reset(state) {
    throw new Error('TODO: Restore this level and clear its history');
  }

  // Return { paths: [{ points, end }, ...], lit: [...], solved: boolean }.
  function trace(state) {
    throw new Error('TODO: Trace each beam and collect the receivers lit now');
  }

  function hint(state) {
    throw new Error('TODO (optional): Return a shortest next move or -1');
  }

  return { start, turn, undo, reset, trace, hint };
});
